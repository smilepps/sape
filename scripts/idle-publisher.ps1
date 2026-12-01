$ErrorActionPreference = 'SilentlyContinue'
$root = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $root '.env'
$line = Get-Content $envFile | Where-Object { $_ -match '^IDLE_TRIGGER_TOKEN=' } | Select-Object -First 1
$token = if ($line) { ($line -split '=', 2)[1].Trim() } else { '' }
if ($token.Length -lt 32) { exit 0 }

Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class IdleInput {
  [StructLayout(LayoutKind.Sequential)] public struct LASTINPUTINFO { public uint cbSize; public uint dwTime; }
  [DllImport("user32.dll")] public static extern bool GetLastInputInfo(ref LASTINPUTINFO plii);
  public static uint GetIdleMilliseconds() {
    LASTINPUTINFO info = new LASTINPUTINFO(); info.cbSize = (uint)Marshal.SizeOf(info);
    if (!GetLastInputInfo(ref info)) return 0;
    return unchecked((uint)Environment.TickCount - info.dwTime);
  }
}
'@ | Out-Null

$statePath = Join-Path $root 'data\editorial.json'
try { $state = Get-Content $statePath -Raw | ConvertFrom-Json } catch { exit 0 }
$settings = $state.settings
if (-not $settings.idleScheduleEnabled) { exit 0 }
$threshold = [Math]::Max(5, [Math]::Min(1440, [int]$settings.idleMinutes)) * 60 * 1000
if ([IdleInput]::GetIdleMilliseconds() -lt $threshold) { exit 0 }
$today = (Get-Date).ToUniversalTime().ToString('yyyy-MM-dd')
if ($state.idleRunDate -eq $today) { exit 0 }
try {
  Invoke-RestMethod -Uri 'http://127.0.0.1:3001/api/idle-run' -Method Post -ContentType 'application/json' -Headers @{ 'X-Idle-Token' = $token } -Body '{}' -TimeoutSec 10 | Out-Null
} catch { }
