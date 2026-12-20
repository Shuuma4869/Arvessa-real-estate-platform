& "$PSScriptRoot/stop-runner.ps1"
$task = Get-ScheduledTask -TaskName "ARVESSA Reality" -TaskPath "\"
if ($task.Actions.Arguments -notlike "*$PSScriptRoot\start-runner.ps1*") { throw "Different task owner" }
Unregister-ScheduledTask -InputObject $task -Confirm:$false
