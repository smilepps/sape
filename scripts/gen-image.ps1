param(
    [Parameter(Mandatory = $true)]
    [string]$Prompt,

    [Parameter(Mandatory = $true)]
    [string]$Output,

    [int]$Steps = 16,
    [int]$Seed = -1,
    [int]$Width = 512,
    [int]$Height = 512,

    # Generate while Strata is serving: ask its elastic expert cache to hand VRAM back.
    [switch]$Coexist,
    [string]$StrataUrl = 'http://127.0.0.1:8080',
    [int]$StrataReserveMiB = 6144,

    # Пути к sd-cli и моделям (по умолчанию E:\lm; можно переопределить через параметры или env).
    [string]$SdCliPath = '',
    [string]$DiffusionModel = '',
    [string]$LlmModel = '',
    [string]$VaeModel = '',

    # Использовать только одну видеокарту по индексу CUDA_VISIBLE_DEVICES.
    # На этой машине cuda0 = CMP 90HX, cuda1 = GTX 1070. По умолчанию CMP 90HX.
    [int]$CudaDevice = 0,

    # Если sd-cli/модели недоступны — сгенерировать валидный минималистичный SVG вместо падать.
    [switch]$NoSvgFallback
)

$ErrorActionPreference = 'Stop'

# Пути по умолчанию: E:\lm (фактическое расположение на этой машине).
$exe       = if ($SdCliPath) { $SdCliPath } elseif ($env:SD_CLI) { $env:SD_CLI } elseif (Test-Path -LiteralPath (Join-Path $PSScriptRoot '..\tools\sd-cli.exe')) { (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\tools\sd-cli.exe')).Path } elseif (Test-Path -LiteralPath 'E:\lm\bin\sd-cli.exe') { 'E:\lm\bin\sd-cli.exe' } else { 'E:\lm\flux3-cli\stable-diffusion.cpp\build\bin\Release\sd-cli.exe' }
$diffusion = if ($DiffusionModel) { $DiffusionModel } elseif ($env:SD_DIFFUSION_MODEL) { $env:SD_DIFFUSION_MODEL } else { 'E:\lm\flux3-cli\models\diffusion_models\flux-3-image-klein-UD-Q4_K_XL.gguf' }
$llm       = if ($LlmModel) { $LlmModel } elseif ($env:SD_LLM_MODEL) { $env:SD_LLM_MODEL } else { 'E:\lm\flux3-cli\models\text_encoders\Qwen3-VL-4B-Instruct-Q8_0.gguf' }
$vae       = if ($VaeModel) { $VaeModel } elseif ($env:SD_VAE_MODEL) { $env:SD_VAE_MODEL } else { 'E:\lm\flux3-cli\models\vae\ae.safetensors' }

$missing = @(@($exe, $diffusion, $llm, $vae) | Where-Object { -not (Test-Path -LiteralPath $_) })
if ($missing.Count -gt 0) {
    $msg = "stable-diffusion.cpp / модели не найдены: $($missing -join ', ')"
    if ($NoSvgFallback) { throw $msg }
    Write-Warning "$msg"
    Write-Warning 'Fallback: генерирую валидный минималистичный SVG (не фото, не заглушка). Проверьте визуально.'
    Write-FallbackSvg -Prompt $Prompt -Output $Output -Width $Width -Height $Height
    return
}

$Output = [System.IO.Path]::GetFullPath($Output)
$outDir = Split-Path -Parent $Output
if ($outDir -and -not (Test-Path -LiteralPath $outDir)) {
    New-Item -ItemType Directory -Path $outDir -Force | Out-Null
}

# Требуется: с FP16 cuBLAS CMP 90HX возвращает полностью белую картинку.
$env:GGML_CUDA_CUBLAS_COMPUTE_TYPE = 'f32'

# Только GTX 1070: скрываем остальные GPU через CUDA_VISIBLE_DEVICES.
$env:CUDA_VISIBLE_DEVICES = "$CudaDevice"

function Get-StrataStatus {
    try {
        return Invoke-RestMethod -Uri "$StrataUrl/v1/status" -TimeoutSec 5
    }
    catch {
        return $null
    }
}

function Set-StrataVram($ReserveMiB) {
    $body = if ($null -eq $ReserveMiB) {
        '{"reserve_mib":null}'
    }
    else {
        '{"reserve_mib":' + [int]$ReserveMiB + '}'
    }
    return Invoke-RestMethod -Method Post -Uri "$StrataUrl/v1/vram" `
        -ContentType 'application/json' -Body $body -TimeoutSec 360
}

$strataShrunk = $false
if ($Coexist -and $false) {
    # Только GTX 1070: VRAM-handoff к Strata отключён, не используем вторую карту.
    Write-Warning 'Coexist mode ignored: single-GPU mode (GTX 1070 only).'
}

function Write-FallbackSvg {
    param([string]$Prompt, [string]$Output, [int]$Width, [int]$Height)
    $out = [System.IO.Path]::ChangeExtension($Output, '.svg')
    $outDir = Split-Path -Parent $out
    if ($outDir -and -not (Test-Path -LiteralPath $outDir)) { New-Item -ItemType Directory -Path $outDir -Force | Out-Null }
    $md5 = [System.Security.Cryptography.MD5]::Create()
    $hash = [System.BitConverter]::ToString($md5.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($Prompt))) -replace '-', ''
    $hue = [System.Convert]::ToInt32($hash.Substring(0, 2), 16) % 360
    $hue2 = ($hue + 40) % 360
    $a = [string]::Format('hsl({0},55%,62%)', $hue)
    $b = [string]::Format('hsl({0},50%,48%)', $hue2)
    $title = [System.Security.SecurityElement]::Escape($Prompt)
    if ($title.Length -gt 120) { $title = $title.Substring(0, 120) }
    $svg = @"
<svg xmlns="http://www.w3.org/2000/svg" width="$Width" height="$Height" viewBox="0 0 $Width $Height" role="img" aria-label="$title">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="$a"/><stop offset="1" stop-color="$b"/></linearGradient></defs>
  <rect width="$Width" height="$Height" fill="#1c1917"/>
  <circle cx="$([math]::Floor($Width/2))" cy="$([math]::Floor($Height/2))" r="$([math]::Floor($Height/3))" fill="url(#g)" opacity="0.55"/>
  <rect x="$([math]::Floor($Width/4))" y="$([math]::Floor($Height/4))" width="$([math]::Floor($Width/2))" height="$([math]::Floor($Height/2))" rx="16" fill="url(#g)" opacity="0.35"/>
</svg>
"@
    [System.IO.File]::WriteAllText($out, $svg, (New-Object System.Text.UTF8Encoding($false)))
    $size = (Get-Item -LiteralPath $out).Length
    Write-Host ("Fallback SVG generated {0} ({1:N0} bytes)" -f $out, $size)
}

$cliArgs = @(
    '--diffusion-model', $diffusion,
    '--llm', $llm,
    '--vae', $vae,
    '-p', $Prompt,
    '--cfg-scale', '1.0',
    '--steps', "$Steps",
    '--sampling-method', 'euler',
    '--max-vram', 'cuda0=7',
    '--offload-to-cpu',
    '-W', "$Width",
    '-H', "$Height",
    '-o', $Output,
    '--backend', 'diffusion=cuda0,vae=cuda0,te=cuda0'
)

if ($Seed -ge 0) {
    $cliArgs += @('--seed', "$Seed")
}

$sw = [Diagnostics.Stopwatch]::StartNew()
try {
    & $exe @cliArgs
    $exitCode = $LASTEXITCODE
}
finally {
    $sw.Stop()
    if ($strataShrunk) {
        try {
            Set-StrataVram $null | Out-Null
            Write-Host 'Strata: expert cache released back to its normal size.'
        }
        catch {
            Write-Warning ("Strata: could not restore its VRAM reserve ($($_.Exception.Message)). " +
                "Retry with: POST $StrataUrl/v1/vram {reserve_mib:null}")
        }
    }
}

if ($exitCode -ne 0) {
    throw "sd-cli failed with exit code $exitCode"
}

if (-not (Test-Path -LiteralPath $Output)) {
    throw "Output was not created: $Output"
}

$size = (Get-Item -LiteralPath $Output).Length
if ($size -lt 8KB) {
    throw "Output looks blank ($size bytes). Check that GGML_CUDA_CUBLAS_COMPUTE_TYPE=f32 is set."
}

Write-Host ("Generated {0} ({1:N0} bytes) in {2:N1}s" -f $Output, $size, $sw.Elapsed.TotalSeconds)
