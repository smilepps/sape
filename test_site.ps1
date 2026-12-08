$r = Invoke-WebRequest -Uri 'http://localhost:3000/' -TimeoutSec 15
Write-Host "StatusCode: $($r.StatusCode)"
Write-Host "ContentLength: $($r.Content.Length)"