#requires -Version 7.2
[CmdletBinding()]
param([Parameter(Mandatory=$true)][string]$Candidate, [int]$Port=8766)
$ErrorActionPreference='Stop'
$taskRepo=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../../../..'))
$taskCandidate=[IO.Path]::GetFullPath($Candidate)
$taskAllowed=Join-Path $taskRepo 'hardware/controller/verification/e16_pcb_2026-09-21'
if(-not $taskCandidate.StartsWith($taskAllowed+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)) { throw 'Candidate must be in the E16 PCB evidence directory.' }
if(-not(Test-Path -LiteralPath (Join-Path $taskCandidate 'stm32G474.kicad_pcb'))) { throw 'Missing candidate PCB' }
$taskPrevious=Get-Content -Raw -LiteralPath (Join-Path $taskRepo '_review/live/config.json') | ConvertFrom-Json
$taskLive=Join-Path $taskRepo '_review/live-e16'
$taskWork=Join-Path $taskLive 'work'
$taskConfigPath=Join-Path $taskLive 'config.json'
if(Test-Path -LiteralPath $taskConfigPath) { throw 'Preview config exists; use its running service and publish saved candidates.' }
New-Item -ItemType Directory -Path $taskWork -Force | Out-Null
Get-ChildItem -LiteralPath $taskCandidate | Where-Object { $_.Name -notmatch '\.lck$|\.kicad_prl$|^~|backups' } | Copy-Item -Destination $taskWork -Recurse
$taskConfig=[ordered]@{repo=$taskRepo;work=$taskWork;runtime=(Join-Path $taskLive 'runtime');board='stm32G474.kicad_pcb';schematic='stm32G474.kicad_sch';sourceMode='file';cli=$taskPrevious.cli;python=$taskPrevious.python;pwsh=$taskPrevious.pwsh;port=$Port}
$taskConfig | ConvertTo-Json | Set-Content -LiteralPath $taskConfigPath -Encoding utf8
@{message='E16 SYNC-01: 동기화 완료 / 신규 54개 배치 전 / 자동배선 준비'} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $taskWork 'progress.json') -Encoding utf8
$taskServer=Join-Path $PSScriptRoot 'server.py'
$taskProcess=Start-Process -FilePath $taskConfig.python -ArgumentList ('"'+$taskServer+'" --config "'+$taskConfigPath+'"') -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $taskLive 'server.stdout.log') -RedirectStandardError (Join-Path $taskLive 'server.stderr.log')
$taskProcess.Id | Set-Content -LiteralPath (Join-Path $taskLive 'server.pid')
Write-Output "http://127.0.0.1:$Port"
