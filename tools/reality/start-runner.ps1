#requires -Version 7.5
[CmdletBinding()]
param([switch]$Once, [switch]$Resume, [string]$Model, [string]$Fixture)
$ErrorActionPreference = "Stop"
$root = (Resolve-Path "$PSScriptRoot/../..").Path
$docs = Join-Path $root 'docs/reality'
$work = Join-Path $root '.agent-work/reality/runner'
if ($Fixture) {
    if ($Fixture -notmatch '^[a-z0-9-]+$') { throw "Invalid fixture" }
    $work = Join-Path $root ".agent-work/reality/test-$Fixture"
}
[IO.Directory]::CreateDirectory($work) | Out-Null
function Write-AtomicJson($Path, $Value) {
    $temp = "$Path.$PID.tmp"
    [IO.File]::WriteAllText($temp, (ConvertTo-Json -InputObject $Value -Depth 12))
    [IO.File]::Move($temp, $Path, $true)
}
function Read-JsonFile($Path) {
    Get-Content -LiteralPath $Path -Raw -Encoding utf8 | ConvertFrom-Json -AsHashtable -DateKind String
}
function Save-Checkpoint {
    $state.updatedAt = [DateTimeOffset]::UtcNow.ToString('o')
    Write-AtomicJson "$work/CHECKPOINT.json" $state
    $activePid = if ($task.status -in 'RUNNING','VERIFYING') { $PID } else { $null }
    Write-AtomicJson "$work/SESSION.json" @{pid=$activePid;sessionId=$task.sessionId;model=$Model}
    Write-AtomicJson "$work/TASK_QUEUE.json" $state.tasks
}
function Get-RetryTime([string]$Message, [int]$Count) {
    $now = [DateTimeOffset]::UtcNow
    if ($Message -match '(?i)retry[_ -]?after[" :]+(\d+)') {
        return $now.AddSeconds([Math]::Max(60,[int]$Matches[1]))
    }
    if ($Message -match '(?i)resets?[_ -]?at[" :]+(\d{10})\b') {
        $reset = [DateTimeOffset]::FromUnixTimeSeconds([long]$Matches[1])
        if ($reset -gt $now) { return $reset }
    }
    if ($Message -match '(?i)(?:resets?|retry)[^\d]{0,18}(\d{4}-\d\d-\d\dT[0-9:.+-]+Z?)') {
        $reset = [DateTimeOffset]::Parse($Matches[1])
        if ($reset -gt $now) { return $reset }
    }
    if ($Message -match 'week') { return $now.AddDays(7) }
    return $now.AddMinutes([Math]::Min(720,15*[Math]::Pow(2,[Math]::Min($Count,6))))
}
try { $lock = [IO.File]::Open("$work/runner.lock",'OpenOrCreate','ReadWrite','None') }
catch [IO.IOException] { Write-Output 'BUSY'; exit 10 }
try {
    Set-Location -LiteralPath $root
    if ($Resume -and (Test-Path "$work/stop")) { Remove-Item -LiteralPath "$work/stop" }
    if (Test-Path "$work/CHECKPOINT.json") { $state = Read-JsonFile "$work/CHECKPOINT.json" }
    else {
        $state = Read-JsonFile "$docs/CHECKPOINT.json"
        $state.tasks = @(Read-JsonFile "$docs/TASK_QUEUE.json")
    }
    if (!$Model) { $Model = $state.model }
    if (!$Fixture -and !(Get-Command codex -ErrorAction SilentlyContinue)) {
        $app = Get-AppxPackage -Name OpenAI.Codex | Select-Object -First 1
        if (!$app) { throw 'Codex desktop not installed' }
        $env:Path += ";" + (Join-Path $app.InstallLocation 'app/resources')
    }
    while (!(Test-Path "$work/stop")) {
        $pending = @($state.tasks | Where-Object status -ne PASSED)
        if (!$pending.Count) { Write-Output 'COMPLETE'; break }
        $task = $pending[0]
        if ($task.status -eq 'OWNER_UAT_PENDING' -or ($task.status -eq 'BLOCKED' -and !$Resume)) {
            $state.next = $task.id
            if (!(Test-Path "$work/CHECKPOINT.json")) { Save-Checkpoint }
            Write-Output $task.status
            break
        }
        if ($task.dependencies | Where-Object { $_ -notin @($state.tasks | Where-Object status -eq PASSED).id }) { throw 'Unmet dependency' }
        if ($state.retryAt -and [DateTimeOffset]::Parse($state.retryAt) -gt [DateTimeOffset]::UtcNow) {
            if ($Once) { Write-Output 'DEFERRED'; break }
            Start-Sleep -Seconds 30
            continue
        }
        if (!$Fixture) {
            if (!$Model -or $Model -ne $state.model) { throw 'Owner-approved model required in CHECKPOINT.json' }
            $catalog = (Read-JsonFile "$env:USERPROFILE/.codex/models_cache.json").models
            $entry = $catalog | Where-Object slug -eq $Model
            if (!$entry -or 'high' -notin $entry.supported_reasoning_levels.effort) { throw 'Model or effort unavailable' }
            if ((codex login status 2>&1 | Out-String) -notmatch 'Logged in using ChatGPT') { throw 'ChatGPT login required' }
            if (Get-Process blender -ErrorAction SilentlyContinue) { Write-Output 'BLENDER_BUSY'; break }
        }
        $Resume = $false
        $task.status = 'RUNNING'
        $state.next = $task.id
        $state.retryAt = $null
        $task.blockerReason = $null
        Save-Checkpoint
        $result = $null
        $message = ''
        if ($Fixture) {
            $mock = Read-JsonFile "$work/mock.json"
            if ($mock.crash) { exit 23 }
            $exitCode = $mock.exit
            $message = $mock.message
            $result = $mock.result
        } else {
            $prompt = "Read AGENTS.md. Work only on $($task.id): $($task.acceptanceCriteria). Expected evidence: $($task.evidencePaths -join ', '). Preserve changes, do not start another runner, register tasks, push, merge or expand without owner approval. Return JSON only: {taskId,status,checks:[{criterion,passed}],nextAction,blockerReason}."
            $cli = @('exec','--sandbox','workspace-write','-m',$Model,'-c','model_reasoning_effort="high"','--json')
            if ($task.sessionId) { $cli += @('resume',$task.sessionId) }
            $cli += '-'
            $events = @()
            $prompt | & codex @cli 2>&1 | ForEach-Object {
                $line = "$_"
                try { $event = $line | ConvertFrom-Json -AsHashtable -ErrorAction Stop }
                catch { $events += $line; return }
                if ($event.type -eq 'thread.started') {
                    $task.sessionId = $event.thread_id
                    Save-Checkpoint
                }
                if ($event.type -in 'turn.failed','error') { $events += $line }
                if ($event.item.type -eq 'agent_message') {
                    try { $result = $event.item.text | ConvertFrom-Json -AsHashtable -ErrorAction Stop }
                    catch { $result = $null }
                }
            }
            $exitCode = $LASTEXITCODE
            $message = $events -join ' '
        }
        $task.exitCode = $exitCode
        $task.status = 'VERIFYING'
        Save-Checkpoint
        if ($result.status -eq 'WAITING_FOR_QUOTA' -or $message -match '(?i)usage.limit|quota|rate.limit|retry.after|weekly.limit|429\b') {
            $task.status = 'WAITING_FOR_QUOTA'
            $state.retryAt = (Get-RetryTime "$message $($result.blockerReason)" $task.retryCount).ToString('o')
            $task.retryCount++
        } elseif ($exitCode -and $task.sessionId -and $message -match '(?i)(thread|session|rollout).*(missing|not found)') {
            $task.sessionId = $null
            $task.status = 'PENDING'
            $task.retryCount++
        } elseif (!$exitCode -and $result.taskId -eq $task.id -and $result.status -eq 'PASSED' -and
            @($result.checks).Count -gt 0 -and !($result.checks | Where-Object { $_.passed -isnot [bool] -or !$_.passed -or !$_.criterion }) -and
            !($task.evidencePaths | Where-Object { !(Test-Path -LiteralPath $_ -PathType Leaf) -or (Get-Item -LiteralPath $_).Length -lt 1 })) {
            $task.status = 'PASSED'
            $task.checks = $result.checks
            $task.lastSuccessfulCheckpoint = $task.id
            $state.lastPassed = $task.id
            $state.next = ($state.tasks | Where-Object status -ne PASSED | Select-Object -First 1).id
        } else {
            $task.retryCount++
            $task.status = if ($task.retryCount -ge 3 -or $result.status -eq 'BLOCKED') { 'BLOCKED' } else { 'FAILED' }
            $task.blockerReason = $result.blockerReason ?? 'Execution or evidence verification failed'
            $state.retryAt = [DateTimeOffset]::UtcNow.AddMinutes(5).ToString('o')
        }
        if ($result.nextAction) { $task.nextAction = $result.nextAction }
        Save-Checkpoint
        Write-Output $task.status
        if ($Once -or $task.status -eq 'BLOCKED') { break }
    }
} finally { $lock.Dispose() }
