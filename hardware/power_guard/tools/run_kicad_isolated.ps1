#requires -Version 7.2
<#
.SYNOPSIS
Runs a whitelisted, read-only KiCad 10 CLI operation with an isolated profile.
.DESCRIPTION
RuntimeRoot must be a dedicated writable directory, not the normal KiCad profile.
Only Version, schematic Netlist export, ERC JSON, and SVG export are available.
No arbitrary CLI flags, CAD editing, board saving, installation, registry changes,
automatic elevation, or user-configuration reset are performed. Prefer a project
copy for first diagnosis. The selected source schematic is SHA-256 checked before
and after; this check is not a filesystem write barrier or a full project audit.

For Netlist use a NEW .xml path, for ERC a NEW .json path, and for SVG a NEW
directory. Existing output targets are rejected. Partial failed outputs are kept
for diagnosis, never silently deleted or reused. Each run records JSON in stdout
and, when initialization succeeds, RuntimeRoot/runs/<unique-id>/result.json.

Any nonempty native stderr fails closed, even with native exit 0. ERC uses the
native --exit-code-violations flag; a violations exit is not a software crash.
The record preserves the actual native exit code separately from wrapper status.
If sandbox HKCU/shell-folder access fails, this wrapper does not request admin or
hide the error. Have the caller request permission to run the SAME command outside
the restrictive sandbox under the same ordinary Windows user, if appropriate.
.EXAMPLE
pwsh -NoProfile -File .\run_kicad_isolated.ps1 -Action Version -RuntimeRoot C:\Temp\kicad-check
.EXAMPLE
pwsh -NoProfile -File .\run_kicad_isolated.ps1 -Action ERC -RuntimeRoot C:\Temp\kicad-check -Schematic D:\review\power_guard.kicad_sch -Output C:\Temp\erc-unique.json
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory=$true)][string]$RuntimeRoot,
    [Parameter(Mandatory=$true)][string]$Action,
    [string]$Schematic,
    [string]$Output,
    [Alias('Exe')][string]$Executable='D:\Program Files\KiCad\10.0\bin\kicad-cli.exe',
    [string]$TimeoutSeconds='30'
)
$ErrorActionPreference='Stop'
$taskWatch=[Diagnostics.Stopwatch]::StartNew()
$taskReasons=[Collections.Generic.List[string]]::new()
$taskSourcePath=$null
$taskRunDirectory=$null
$taskWorker=$null
$taskResult=[ordered]@{
    schemaVersion=1; action=$Action; success=$false; wrapperExitCode=1
    actualExitCode=$null; timedOut=$false; stdout=''; stderr=''
    source=$null; sourceSha256Before=$null; sourceSha256After=$null; sourceUnchanged=$null
    output=$null; outputPresent=$false; exe=$null; fileVersion=$null; productVersion=$null
    arguments=@(); isolatedConfig=$null; isolatedDocuments=$null
    recordPath=$null; elapsedMilliseconds=0; failureReasons=@()
    hardwareQualified=$false
}

function Get-TaskAbsolutePath([string]$Value,[string]$Name) {
    if([string]::IsNullOrWhiteSpace($Value) -or -not [IO.Path]::IsPathFullyQualified($Value)) {
        throw "$Name must be an absolute path."
    }
    return [IO.Path]::GetFullPath($Value)
}
function Test-TaskWithin([string]$Candidate,[string]$Base) {
    $taskBasePath=[IO.Path]::GetFullPath($Base).TrimEnd('\','/')
    return $Candidate.Equals($taskBasePath,[StringComparison]::OrdinalIgnoreCase) -or
        $Candidate.StartsWith($taskBasePath+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)
}

try {
    if(-not $IsWindows) { throw 'This wrapper requires Windows and PowerShell 7.2 or later.' }
    $taskActions=@('Version','Netlist','ERC','SVG')
    if($Action -cnotin $taskActions) { throw 'Action must be Version, Netlist, ERC, or SVG.' }
    if($TimeoutSeconds -notmatch '^[0-9]{1,2}$') { throw 'TimeoutSeconds must be an integer from 1 through 60.' }
    $taskTimeout=[int]$TimeoutSeconds
    if($taskTimeout -lt 1 -or $taskTimeout -gt 60) { throw 'TimeoutSeconds must be an integer from 1 through 60.' }

    $taskRuntime=Get-TaskAbsolutePath $RuntimeRoot 'RuntimeRoot'
    if($taskRuntime.TrimEnd('\','/') -eq [IO.Path]::GetPathRoot($taskRuntime).TrimEnd('\','/')) {
        throw 'RuntimeRoot must be a dedicated subdirectory, not a drive root.'
    }
    foreach($taskProfileBase in @($env:APPDATA,$env:LOCALAPPDATA)) {
        if($taskProfileBase -and (Test-TaskWithin $taskRuntime (Join-Path $taskProfileBase 'kicad'))) {
            throw 'RuntimeRoot must not be inside the normal KiCad user profile.'
        }
    }
    $taskExePath=Get-TaskAbsolutePath $Executable 'Executable'
    $taskExeItem=Get-Item -LiteralPath $taskExePath
    if($taskExeItem.PSIsContainer -or $taskExeItem.Name -ine 'kicad-cli.exe') { throw 'Exe must name kicad-cli.exe.' }
    if($taskExeItem.VersionInfo.ProductVersion -notmatch '^10\.') { throw 'Only a KiCad 10 executable is supported.' }
    $taskBin=$taskExeItem.Directory.FullName
    $taskInstall=$taskExeItem.Directory.Parent.FullName
    $taskShare=Join-Path $taskInstall 'share\kicad'
    if(Test-TaskWithin $taskRuntime $taskInstall) { throw 'RuntimeRoot must not be inside the KiCad installation.' }
    $taskResult.exe=$taskExeItem.FullName
    $taskResult.fileVersion=$taskExeItem.VersionInfo.FileVersion
    $taskResult.productVersion=$taskExeItem.VersionInfo.ProductVersion

    if($Action -eq 'Version') {
        if($Schematic -or $Output) { throw 'Version does not accept Schematic or Output.' }
        $taskArguments=@('--version')
    } else {
        $taskSourcePath=Get-TaskAbsolutePath $Schematic 'Schematic'
        $taskSource=Get-Item -LiteralPath $taskSourcePath
        if($taskSource.PSIsContainer -or $taskSource.Extension -ine '.kicad_sch') { throw 'Schematic must be an existing .kicad_sch file.' }
        $taskSourcePath=$taskSource.FullName
        $taskOutputPath=Get-TaskAbsolutePath $Output 'Output'
        if($taskOutputPath.Equals($taskSourcePath,[StringComparison]::OrdinalIgnoreCase)) { throw 'Output must not equal the source schematic.' }
        if(Test-Path -LiteralPath $taskOutputPath) { throw 'Output already exists; choose a new output target.' }
        if($Action -eq 'Netlist' -and [IO.Path]::GetExtension($taskOutputPath) -ine '.xml') { throw 'Netlist Output must end in .xml.' }
        if($Action -eq 'ERC' -and [IO.Path]::GetExtension($taskOutputPath) -ine '.json') { throw 'ERC Output must end in .json.' }
        if($Action -eq 'SVG' -and [IO.Path]::GetExtension($taskOutputPath) -match '^\.(kicad_.*|sch|pcb|pro|net|json)$') {
            throw 'SVG Output must be a new directory, not a CAD or report filename.'
        }
        $taskResult.source=$taskSourcePath
        $taskResult.sourceSha256Before=(Get-FileHash -LiteralPath $taskSourcePath -Algorithm SHA256).Hash
        $taskResult.output=$taskOutputPath
        switch($Action) {
            'Netlist' { $taskArguments=@('sch','export','netlist','--format','kicadxml','--output',$taskOutputPath,$taskSourcePath) }
            'ERC' { $taskArguments=@('sch','erc','--format','json','--severity-all','--exit-code-violations','--output',$taskOutputPath,$taskSourcePath) }
            'SVG' { $taskArguments=@('sch','export','svg','--output',$taskOutputPath,$taskSourcePath) }
        }
    }
    $taskResult.arguments=$taskArguments

    # Only the caller-selected isolated root and new output directories are written.
    [IO.Directory]::CreateDirectory($taskRuntime) | Out-Null
    $taskConfig=Join-Path $taskRuntime 'config'
    $taskConfigVersion=Join-Path $taskConfig '10.0'
    $taskDocuments=Join-Path $taskRuntime 'documents'
    $taskTemp=Join-Path $taskRuntime 'temp'
    $taskRoaming=Join-Path $taskRuntime 'appdata\Roaming'
    $taskLocal=Join-Path $taskRuntime 'appdata\Local'
    $taskRunDirectory=Join-Path $taskRuntime ('runs\'+[Guid]::NewGuid().ToString('N'))
    foreach($taskDirectory in @($taskConfigVersion,$taskDocuments,$taskTemp,$taskRoaming,$taskLocal,$taskRunDirectory)) {
        [IO.Directory]::CreateDirectory($taskDirectory) | Out-Null
    }
    $taskResult.isolatedConfig=$taskConfig
    $taskResult.isolatedDocuments=$taskDocuments
    $taskResult.recordPath=Join-Path $taskRunDirectory 'result.json'
    $taskConfigFile=Join-Path $taskConfigVersion 'kicad_common.json'
    if(-not (Test-Path -LiteralPath $taskConfigFile)) {
        $taskMinimalConfig=@{
            meta=@{version=6}; api=@{enable_server=$false}
            environment=@{vars=$null}; system=@{language='en'}
            do_not_show_again=@{data_collection_prompt=$true;update_check_prompt=$true}
            auto_backup=@{enabled=$false}; git=@{enableGit=$false}
            session=@{remember_open_files=$false}
        } | ConvertTo-Json -Depth 5
        $taskStream=[IO.File]::Open($taskConfigFile,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write)
        try { $taskBytes=[Text.UTF8Encoding]::new($false).GetBytes($taskMinimalConfig); $taskStream.Write($taskBytes,0,$taskBytes.Length) }
        finally { $taskStream.Dispose() }
    }
    foreach($taskLibraryTable in @('sym-lib-table','fp-lib-table')) {
        $taskDestination=Join-Path $taskConfigVersion $taskLibraryTable
        if(-not (Test-Path -LiteralPath $taskDestination)) {
            [IO.File]::Copy((Join-Path $taskShare ('template\'+$taskLibraryTable)),$taskDestination,$false)
        }
    }
    if($Action -ne 'Version') {
        if($Action -eq 'SVG') { [IO.Directory]::CreateDirectory($taskOutputPath) | Out-Null }
        else { [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($taskOutputPath)) | Out-Null }
    }

    # SetErrorMode runs in a short-lived worker child, NOT in this caller process.
    # Its native KiCad child inherits the error mode. No WER/registry policy changes.
$taskWorkerScript=@'
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
$taskNative=$null
$taskNativeRecord=[ordered]@{actualExitCode=$null;timedOut=$false;stdout='';stderr='';workerError=$null}
try {
    $taskSpec=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($env:KICAD_ISOLATED_LAUNCH_SPEC)) | ConvertFrom-Json
    [Environment]::SetEnvironmentVariable('KICAD_ISOLATED_LAUNCH_SPEC',$null,'Process')
    Add-Type -TypeDefinition 'using System.Runtime.InteropServices; public static class KiCadWorkerErrorMode { [DllImport("kernel32.dll")] public static extern uint SetErrorMode(uint mode); }'
    [KiCadWorkerErrorMode]::SetErrorMode(0x8003) | Out-Null
    $taskNativeInfo=[Diagnostics.ProcessStartInfo]::new()
    $taskNativeInfo.FileName=$taskSpec.exe
    $taskNativeInfo.WorkingDirectory=$taskSpec.cwd
    $taskNativeInfo.UseShellExecute=$false
    $taskNativeInfo.CreateNoWindow=$true
    $taskNativeInfo.RedirectStandardOutput=$true
    $taskNativeInfo.RedirectStandardError=$true
    foreach($taskArg in $taskSpec.arguments) { $taskNativeInfo.ArgumentList.Add([string]$taskArg) }
    $taskNative=[Diagnostics.Process]::Start($taskNativeInfo)
    $taskOut=$taskNative.StandardOutput.ReadToEndAsync()
    $taskErr=$taskNative.StandardError.ReadToEndAsync()
    if(-not $taskNative.WaitForExit([int]$taskSpec.timeoutSeconds*1000)) {
        $taskNativeRecord.timedOut=$true
        $taskNative.Kill($true)
        if(-not $taskNative.WaitForExit(2000)) { throw 'Own native process did not exit after timeout termination.' }
    }
    $taskNativeRecord.actualExitCode=$taskNative.ExitCode
    $taskNativeRecord.stdout=$taskOut.GetAwaiter().GetResult()
    $taskNativeRecord.stderr=$taskErr.GetAwaiter().GetResult()
} catch { $taskNativeRecord.workerError=$_.Exception.Message }
finally {
    if($taskNative) {
        if(-not $taskNative.HasExited) { try { $taskNative.Kill($true) } catch {} }
        $taskNative.Dispose()
    }
}
$taskNativeRecord | ConvertTo-Json -Depth 5 -Compress
'@
    $taskWorkerInfo=[Diagnostics.ProcessStartInfo]::new()
    $taskWorkerInfo.FileName=Join-Path $PSHOME 'pwsh.exe'
    $taskWorkerInfo.WorkingDirectory=$taskRunDirectory
    $taskWorkerInfo.UseShellExecute=$false
    $taskWorkerInfo.CreateNoWindow=$true
    $taskWorkerInfo.RedirectStandardOutput=$true
    $taskWorkerInfo.RedirectStandardError=$true
    $taskWorkerInfo.StandardOutputEncoding=[Text.UTF8Encoding]::new($false)
    $taskWorkerInfo.StandardErrorEncoding=[Text.UTF8Encoding]::new($false)
    foreach($taskArg in @('-NoLogo','-NoProfile','-NonInteractive','-EncodedCommand',[Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($taskWorkerScript)))) {
        $taskWorkerInfo.ArgumentList.Add($taskArg)
    }
    # Do not inherit Python/Conda/MinGW/Qt/plugin search paths or unrelated secrets.
    $taskWorkerInfo.Environment.Clear()
    foreach($taskName in @('SystemRoot','WINDIR','SystemDrive','COMSPEC','USERPROFILE','USERNAME','USERDOMAIN','ProgramData','ProgramFiles','ProgramFiles(x86)','PROCESSOR_ARCHITECTURE','OS')) {
        $taskValue=[Environment]::GetEnvironmentVariable($taskName,'Process')
        if($taskValue) { $taskWorkerInfo.Environment[$taskName]=$taskValue }
    }
    $taskWindows=[Environment]::GetFolderPath([Environment+SpecialFolder]::Windows)
    $taskWorkerInfo.Environment['PATH']=$taskBin+';'+(Join-Path $taskWindows 'System32')+';'+$taskWindows
    $taskWorkerInfo.Environment['APPDATA']=$taskRoaming
    $taskWorkerInfo.Environment['LOCALAPPDATA']=$taskLocal
    $taskWorkerInfo.Environment['TEMP']=$taskTemp
    $taskWorkerInfo.Environment['TMP']=$taskTemp
    $taskWorkerInfo.Environment['KICAD_CONFIG_HOME']=$taskConfig
    $taskWorkerInfo.Environment['KICAD_DOCUMENTS_HOME']=$taskDocuments
    foreach($taskEntry in @{KICAD10_SYMBOL_DIR='symbols';KICAD10_FOOTPRINT_DIR='footprints';KICAD10_3DMODEL_DIR='3dmodels';KICAD10_TEMPLATE_DIR='template'}.GetEnumerator()) {
        $taskWorkerInfo.Environment[$taskEntry.Key]=Join-Path $taskShare $taskEntry.Value
    }
    $taskSpecJson=@{exe=$taskExeItem.FullName;cwd=$taskRunDirectory;arguments=$taskArguments;timeoutSeconds=$taskTimeout} | ConvertTo-Json -Depth 4 -Compress
    $taskWorkerInfo.Environment['KICAD_ISOLATED_LAUNCH_SPEC']=[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($taskSpecJson))
    if($Action -in @('Netlist','ERC') -and (Test-Path -LiteralPath $taskOutputPath)) {
        throw 'Output appeared during preparation; refusing to overwrite it.'
    }
    $taskWorker=[Diagnostics.Process]::Start($taskWorkerInfo)
    $taskWorkerOut=$taskWorker.StandardOutput.ReadToEndAsync()
    $taskWorkerErr=$taskWorker.StandardError.ReadToEndAsync()
    if(-not $taskWorker.WaitForExit(($taskTimeout+8)*1000)) {
        $taskResult.timedOut=$true
        $taskWorker.Kill($true) # Only this invocation's worker and its descendants.
        $taskWorker.WaitForExit(2000) | Out-Null
        if($taskWorkerErr.IsCompletedSuccessfully) { $taskResult.stderr=$taskWorkerErr.GetAwaiter().GetResult() }
        if($taskWorkerOut.IsCompletedSuccessfully) { $taskResult.stdout=$taskWorkerOut.GetAwaiter().GetResult() }
        throw 'Isolated worker timed out; native exit code is unavailable.'
    }
    $taskWorkerStderr=$taskWorkerErr.GetAwaiter().GetResult()
    $taskWorkerStdout=$taskWorkerOut.GetAwaiter().GetResult()
    # Preserve worker diagnostics even if a startup failure prevents valid JSON.
    $taskResult.stderr=$taskWorkerStderr
    $taskResult.stdout=$taskWorkerStdout
    $taskNativeResult=$taskWorkerStdout | ConvertFrom-Json
    $taskResult.actualExitCode=$taskNativeResult.actualExitCode
    $taskResult.timedOut=[bool]$taskNativeResult.timedOut
    $taskResult.stdout=[string]$taskNativeResult.stdout
    $taskResult.stderr=[string]$taskNativeResult.stderr
    if(-not [string]::IsNullOrWhiteSpace($taskWorkerStderr)) {
        $taskResult.stderr+="`nWORKER_STDERR: "+$taskWorkerStderr
        $taskReasons.Add('Worker emitted stderr.')
    }
    if($taskNativeResult.workerError) { $taskReasons.Add('Worker error: '+$taskNativeResult.workerError) }
    if($taskWorker.ExitCode -ne 0) { $taskReasons.Add('Worker exited with code '+$taskWorker.ExitCode) }
    if($taskResult.timedOut) { $taskReasons.Add('Native CLI timed out.') }
    if($null -eq $taskResult.actualExitCode) { $taskReasons.Add('Native exit code unavailable.') }
    elseif($taskResult.actualExitCode -ne 0) { $taskReasons.Add('Native CLI exited with code '+$taskResult.actualExitCode) }
    if(-not [string]::IsNullOrWhiteSpace($taskResult.stderr)) { $taskReasons.Add('Native/worker stderr is nonempty; failing closed.') }
    if($Action -ne 'Version') {
        if($Action -eq 'SVG') { $taskResult.outputPresent=@(Get-ChildItem -LiteralPath $taskOutputPath -Filter '*.svg' -File -Recurse).Count -gt 0 }
        else { $taskResult.outputPresent=(Test-Path -LiteralPath $taskOutputPath -PathType Leaf) -and (Get-Item -LiteralPath $taskOutputPath).Length -gt 0 }
        if(-not $taskResult.outputPresent) { $taskReasons.Add('Requested output was not produced or is empty.') }
    }
} catch { $taskReasons.Add($_.Exception.Message) }
finally {
    if($taskWorker) {
        if(-not $taskWorker.HasExited) { try { $taskWorker.Kill($true) } catch { $taskReasons.Add('Own worker cleanup failed: '+$_.Exception.Message) } }
        $taskWorker.Dispose()
    }
    if($taskResult.sourceSha256Before) {
        try {
            $taskResult.sourceSha256After=(Get-FileHash -LiteralPath $taskSourcePath -Algorithm SHA256).Hash
            $taskResult.sourceUnchanged=$taskResult.sourceSha256Before -eq $taskResult.sourceSha256After
            if(-not $taskResult.sourceUnchanged) { $taskReasons.Add('SOURCE MODIFIED: do not trust this run; inspect the source and backup.') }
        } catch { $taskReasons.Add('Source after-hash failed: '+$_.Exception.Message) }
    }
    $taskResult.success=$taskReasons.Count -eq 0
    if($taskResult.success) { $taskResult.wrapperExitCode=0 }
    elseif($taskResult.timedOut) { $taskResult.wrapperExitCode=124 }
    elseif($null -ne $taskResult.actualExitCode -and $taskResult.actualExitCode -gt 0 -and $taskResult.actualExitCode -le 255) {
        $taskResult.wrapperExitCode=[int]$taskResult.actualExitCode
    } else { $taskResult.wrapperExitCode=1 }
    $taskResult.elapsedMilliseconds=$taskWatch.ElapsedMilliseconds
    $taskResult.failureReasons=@($taskReasons.ToArray())
    $taskJson=$taskResult | ConvertTo-Json -Depth 7
    if($taskResult.recordPath) {
        try { [IO.File]::WriteAllText($taskResult.recordPath,$taskJson,[Text.UTF8Encoding]::new($false)) }
        catch {
            $taskResult.success=$false; $taskResult.wrapperExitCode=1
            $taskResult.failureReasons+=('Could not persist isolated JSON record: '+$_.Exception.Message)
            $taskJson=$taskResult | ConvertTo-Json -Depth 7
        }
    }
    [Console]::Out.WriteLine($taskJson)
}
exit $taskResult.wrapperExitCode
