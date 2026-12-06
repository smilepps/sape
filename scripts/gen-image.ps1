param(
    [Parameter(Mandatory = $true)]
    [string]$Prompt,

    [Parameter(Mandatory = $true)]
    [string]$Output,

    [int]$Steps = 16,
    [int]$Seed = -1,
    [int]$Width = 512,
    [int]$Height = 512,
    [switch]$Fast,

    # Generate while Strata is serving: ask its elastic expert cache to hand VRAM back.
    [switch]$Coexist,
    [string]$StrataUrl = 'http://127.0.0.1:8080',
    [int]$StrataReserveMiB = 6144
)

$ErrorActionPreference = 'Stop'

# Local FLUX.3 Image Klein via stable-diffusion.cpp.
# ggml device order on this machine: cuda0 = CMP 90HX (10 GB), cuda1 = GTX 1070 (8 GB).
$exe       = 'F:\lm\flux3-cli\stable-diffusion.cpp\build\bin\Release\sd-cli.exe'
$diffusion = 'F:\lm\flux3-cli\models\diffusion_models\flux-3-image-klein-UD-Q4_K_XL.gguf'
$llm       = 'F:\lm\flux3-cli\models\text_encoders\Qwen3-VL-4B-Instruct-Q8_0.gguf'
$vae       = 'F:\lm\flux3-cli\models\vae\ae.safetensors'

foreach ($path in @($exe, $diffusion, $llm, $vae)) {
    if (-not (Test-Path -LiteralPath $path)) {
        throw "Not found: $path"
    }
}

$Output = [System.IO.Path]::GetFullPath($Output)
$outDir = Split-Path -Parent $Output
if ($outDir -and -not (Test-Path -LiteralPath $outDir)) {
    New-Item -ItemType Directory -Path $outDir -Force | Out-Null
}

# Required: with the default FP16 cuBLAS path the CMP 90HX returns a fully white image.
$env:GGML_CUDA_CUBLAS_COMPUTE_TYPE = 'f32'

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
if ($Coexist) {
    # Coexistence mode always uses the CMP-only diffusion path: it is the fastest at 512x512
    # and leaves most of the GTX 1070 free for the text encoder and the desktop.
    $Fast = $true

    $strata = Get-StrataStatus
    if ($null -ne $strata) {
        if (-not $strata.loaded) {
            throw @"
Strata is running but its model is not loaded yet; it has no VRAM to hand back.
Wait until GET /v1/status reports "loaded": true, or stop Strata before generating.
"@
        }
        if (-not $strata.vram.elastic) {
            throw @"
Strata is running without an elastic expert cache; it cannot hand VRAM back.
Restart it with the coexistence preset, then rerun this command:
  & "C:\Users\memor\AppData\Local\Strata\terminal\current\bin\strata.cmd" launch --preset "UD-IQ4_XS-v31 128K coexist" --restart --no-tui --yes
"@
        }

        Write-Host ("Strata: freeing {0} MiB of VRAM for the image job..." -f $StrataReserveMiB)
        try {
            $vram = Set-StrataVram $StrataReserveMiB
        }
        catch {
            # The engine may have shrunk its cache before reporting that it cannot reach
            # the full reserve; let it grow back before failing.
            try { Set-StrataVram $null | Out-Null } catch { }
            throw "Strata could not free $StrataReserveMiB MiB of VRAM: $($_.Exception.Message)"
        }
        Write-Host ("Strata: {0} MiB free, expert cache {1}/{2} MiB" -f `
            $vram.vram_free_mib, $vram.expert_cache_mib, $vram.expert_cache_full_mib)
        $strataShrunk = $true
    }
    else {
        Write-Host 'Strata is not running; generating without the VRAM handoff.'
    }
}

$maxVram = if ($Coexist) { 'cuda0=0,cuda1=5' } else { 'cuda0=0,cuda1=8' }

$cliArgs = @(
    '--diffusion-model', $diffusion,
    '--llm', $llm,
    '--vae', $vae,
    '-p', $Prompt,
    '--cfg-scale', '1.0',
    '--steps', "$Steps",
    '--sampling-method', 'euler',
    '--max-vram', $maxVram,
    '--offload-to-cpu',
    '-W', "$Width",
    '-H', "$Height",
    '-o', $Output
)

if ($Fast) {
    # One GPU does diffusion + VAE, the other only the text encoder.
    $cliArgs += @('--backend', 'diffusion=cuda1,vae=cuda1,te=cuda1')
} else {
    # Layer split: both GPUs run diffusion; text encoder stays on the GTX 1070.
    $cliArgs += @(
        '--backend', 'diffusion=cuda1,vae=cuda1,te=cuda1',
        '--split-mode', 'layer'
    )
}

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
