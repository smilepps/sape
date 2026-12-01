$ErrorActionPreference = 'Stop'
$launcherPath = Join-Path $PSScriptRoot 'run-idle-hidden.vbs'
$action = New-ScheduledTaskAction -Execute 'wscript.exe' -Argument "`"$launcherPath`""
$trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 1) -RepetitionDuration (New-TimeSpan -Days 3650)
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -Hidden -ExecutionTimeLimit (New-TimeSpan -Minutes 1)
Register-ScheduledTask -TaskName 'EditorialIdlePublisher' -Action $action -Trigger $trigger -Settings $settings -Description 'Runs trend-based editorial generation when Windows has been idle; publication remains controlled by the local editorial settings.' -Force | Out-Null
Write-Output 'Registered current-user task EditorialIdlePublisher; checks idle state once per minute.'
