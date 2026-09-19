#requires -Version 7.2
[CmdletBinding()]
param(
    [string]$KiCadRoot,
    [string]$Python,
    [int]$Port=8765,
    [switch]$NoBrowser,
    [switch]$Stop
)
$ErrorActionPreference='Stop'
$taskRepo=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../../..'))
$taskLive=Join-Path $taskRepo '_review/live'
$taskConfigPath=Join-Path $taskLive 'config.json'
$taskPidPath=Join-Path $taskLive 'server.pid'
$taskServer=Join-Path $PSScriptRoot 'server.py'
if($Stop) {
    if(Test-Path -LiteralPath $taskPidPath) {
        $taskPid=[int](Get-Content -LiteralPath $taskPidPath)
        $taskProcess=Get-CimInstance Win32_Process -Filter "ProcessId=$taskPid"
        if($taskProcess -and $taskProcess.CommandLine.Contains($taskServer) -and $taskProcess.CommandLine.Contains($taskConfigPath)) {
            Stop-Process -Id $taskPid
            Remove-Item -LiteralPath $taskPidPath
            Write-Output 'Preview server stopped. KiCad stays open.'
        }
    }
    exit 0
}
if(Test-Path -LiteralPath $taskConfigPath) {
    $taskConfig=Get-Content -Raw -Encoding utf8 -LiteralPath $taskConfigPath | ConvertFrom-Json
    if($KiCadRoot -or $Python) { throw 'Configuration exists. Reuse it or inspect _review/live/config.json before changing paths.' }
} else {
    if(-not $KiCadRoot -or -not $Python) { throw 'First launch requires -KiCadRoot and -Python (venv with kicad-python 0.8.0).' }
    $taskWork=Join-Path $taskLive 'work'
    $taskBaseline=Join-Path $taskRepo 'hardware/controller/verification/s3/candidate11'
    if(-not(Test-Path -LiteralPath $taskWork)) {
        New-Item -ItemType Directory -Path $taskWork -Force | Out-Null
        Get-ChildItem -LiteralPath $taskBaseline | Where-Object { $_.Name -notmatch '\.lck$|\.kicad_prl$|^~|backups' } | Copy-Item -Destination $taskWork -Recurse
    }
    foreach($taskSub in @('profile/10.0','temp','runtime')) { New-Item -ItemType Directory -Path (Join-Path $taskLive $taskSub) -Force | Out-Null }
    $taskCommon=Join-Path $taskLive 'profile/10.0/kicad_common.json'
    if(-not(Test-Path -LiteralPath $taskCommon)) {
        @{meta=@{version=6};api=@{enable_server=$true};git=@{enableGit=$false};auto_backup=@{enabled=$true};do_not_show_again=@{data_collection_prompt=$true;update_check_prompt=$true}} | ConvertTo-Json -Depth 8 | Set-Content -Encoding utf8 -LiteralPath $taskCommon
    }
    foreach($taskTable in @('fp-lib-table','sym-lib-table')) {
        $taskDestination=Join-Path $taskLive ('profile/10.0/'+$taskTable)
        if(-not(Test-Path -LiteralPath $taskDestination)) { Copy-Item -LiteralPath (Join-Path $KiCadRoot ('share/kicad/template/'+$taskTable)) -Destination $taskDestination }
    }
    $taskConfig=[ordered]@{
        repo=$taskRepo; work=$taskWork; runtime=(Join-Path $taskLive 'runtime')
        board='stm32G474.kicad_pcb'; schematic='stm32G474.kicad_sch'
        socket=('ipc://'+(Join-Path $taskLive 'temp/kicad/api.sock'))
        cli=(Join-Path $KiCadRoot 'bin/kicad-cli.exe'); pcbnew=(Join-Path $KiCadRoot 'bin/pcbnew.exe')
        python=[IO.Path]::GetFullPath($Python); pwsh=(Join-Path $PSHOME 'pwsh.exe'); port=$Port
    }
    $taskConfig | ConvertTo-Json | Set-Content -LiteralPath $taskConfigPath -Encoding utf8
}
foreach($taskExecutable in @($taskConfig.python,$taskConfig.pwsh,$taskConfig.cli,$taskConfig.pcbnew)) {
    if(-not(Test-Path -LiteralPath $taskExecutable -PathType Leaf)) { throw "Missing executable: $taskExecutable" }
}
$taskControl=Join-Path $PSScriptRoot 'live_control.py'
$taskProbe=& $taskConfig.python $taskControl --config $taskConfigPath status 2>&1
if($LASTEXITCODE -ne 0) {
    $taskBoard=Join-Path $taskConfig.work $taskConfig.board
    $taskExisting=Get-CimInstance Win32_Process -Filter "Name='pcbnew.exe'" | Where-Object { $_.CommandLine -and $_.CommandLine.Contains($taskBoard) }
    if(-not $taskExisting) {
        $taskOldConfig=$env:KICAD_CONFIG_HOME; $taskOldTemp=$env:TEMP; $taskOldTmp=$env:TMP
        try {
            $env:KICAD_CONFIG_HOME=Join-Path $taskLive 'profile'; $env:TEMP=Join-Path $taskLive 'temp'; $env:TMP=$env:TEMP
            Start-Process -FilePath $taskConfig.pcbnew -ArgumentList ('"'+$taskBoard+'"') -WindowStyle Normal | Out-Null
        } finally { $env:KICAD_CONFIG_HOME=$taskOldConfig; $env:TEMP=$taskOldTemp; $env:TMP=$taskOldTmp }
    }
}
$taskUrl='http://127.0.0.1:'+ $taskConfig.port
$taskRunning=$false
try {
    $taskState=Invoke-RestMethod ($taskUrl+'/state') -TimeoutSec 2
    if($taskState.service -ne 'kicad-live-view' -or $taskState.work -ne $taskConfig.work) { throw 'Port is used by a different service.' }
    $taskRunning=$true
} catch [System.Net.Http.HttpRequestException] {} catch [System.Threading.Tasks.TaskCanceledException] {}
if(-not $taskRunning) {
    $taskProcess=Start-Process -FilePath $taskConfig.python -ArgumentList ('"'+$taskServer+'" --config "'+$taskConfigPath+'"') -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $taskLive 'server.stdout.log') -RedirectStandardError (Join-Path $taskLive 'server.stderr.log')
    $taskProcess.Id | Set-Content -LiteralPath $taskPidPath
    $taskReady=$false
    for($taskAttempt=0;$taskAttempt -lt 15;$taskAttempt++) {
        try { $taskState=Invoke-RestMethod ($taskUrl+'/state') -TimeoutSec 1; $taskReady=$true; break } catch { Start-Sleep -Milliseconds 500 }
    }
    if(-not $taskReady) { throw "Server did not start. Inspect $taskLive/server.stderr.log" }
}
if(-not $NoBrowser) { Start-Process $taskUrl }
Write-Output "Live preview: $taskUrl"
Write-Output "Working copy: $($taskConfig.work)"
