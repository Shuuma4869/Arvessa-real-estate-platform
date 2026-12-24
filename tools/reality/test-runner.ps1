#requires -Version 7.5
$ErrorActionPreference='Stop'
Set-Location "$PSScriptRoot/../.."
$fixture=[Guid]::NewGuid().ToString('N')
$work=".agent-work/reality/test-$fixture"
New-Item -ItemType Directory $work | Out-Null
$script=Join-Path $PSScriptRoot 'start-runner.ps1'
$passed=@()
function Check-Runner($Expected, $Code=0) {
    $output = & pwsh -NoProfile -File $script -Once -Fixture $fixture
    if ($LASTEXITCODE -ne $Code -or ($Expected -and $output -ne $Expected)) { throw "Expected $Expected ($Code), got $output ($LASTEXITCODE)" }
}
function Write-State($Value) { $Value | ConvertTo-Json -Depth 10 | Set-Content "$work/CHECKPOINT.json" }
$task=@{id='demo';status='PENDING';dependencies=@();evidencePaths=@("$work/proof");retryCount=0}
$state=@{tasks=@($task)}
Write-State $state
$mock=@{crash=$true}
$mock | ConvertTo-Json | Set-Content "$work/mock.json"
Check-Runner '' 23
if ((Get-Content "$work/CHECKPOINT.json" -Raw|ConvertFrom-Json).tasks[0].status -ne 'RUNNING') {throw 'Checkpoint'}
$passed+='crash'
$lock=[IO.File]::Open("$work/runner.lock",'OpenOrCreate','ReadWrite','None')
try { Check-Runner BUSY 10 } finally { $lock.Dispose() }
$passed+='duplicate'
@{exit=1;message='quota retry-after: 3600'} | ConvertTo-Json | Set-Content "$work/mock.json"
Check-Runner WAITING_FOR_QUOTA
Check-Runner DEFERRED
$passed+='resume','quota','deferred'
Write-State $state
@{exit=0;result=@{taskId='demo';status='PASSED';checks=@(@{criterion='proof';passed=$true})}} | ConvertTo-Json -Depth 6 | Set-Content "$work/mock.json"
Check-Runner FAILED
$passed+='missing proof'
Write-State $state
'verified' | Set-Content "$work/proof"
Check-Runner PASSED
Check-Runner COMPLETE
$passed+='task completion'
$task.status = 'OWNER_UAT_PENDING'
Write-State $state
Check-Runner OWNER_UAT_PENDING
$passed+='owner gate'
$task.status = 'PENDING'
$task.sessionId = 'fixture-only'
Write-State $state
@{exit=1;message='thread not found'} | ConvertTo-Json | Set-Content "$work/mock.json"
Check-Runner PENDING
if ((Get-Content "$work/CHECKPOINT.json" -Raw|ConvertFrom-Json).tasks[0].sessionId) {throw 'Stale session'}
$passed+='missing session'
@{exit=0;result=@{status='WAITING_FOR_QUOTA';blockerReason='weekly limit'}} | ConvertTo-Json | Set-Content "$work/mock.json"
Check-Runner WAITING_FOR_QUOTA
$retry = (Get-Content "$work/CHECKPOINT.json" -Raw | ConvertFrom-Json -DateKind String).retryAt
if ([DateTimeOffset]::Parse($retry) -lt [DateTimeOffset]::UtcNow.AddDays(6.99)) { throw 'Weekly retry' }
$passed+='weekly limit'
@{scenarios=$passed;liveCalls=0} | ConvertTo-Json | Set-Content docs/reality/evidence/runner.json
$passed
