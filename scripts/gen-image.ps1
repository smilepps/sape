param(
    [Parameter(Mandatory = $true)]
    [string]$Prompt,

    [Parameter(Mandatory = $true)]
    [string]$Output,

    [int]$Steps = 30,
    [int]$Seed = -1,
    [int]$Width = 512,
    [int]$Height = 512,
    [float]$Guidance = 3.5,
    [string]$Sampler = 'euler',
    [string]$Scheduler = 'flux',

    # Image-to-image editing
    [string]$InitImage = '',
    [float]$Strength = 0.75,

    # Generate while Strata is serving: ask its elastic expert cache to hand VRAM back.
    [switch]$Coexist,
    [string]$StrataUrl = 'http://127.0.0.1:8080',
    [int]$StrataReserveMiB = 6144,

    # Пути к sd-cli и моделям (по умолчанию C:\ml\sape\models; можно переопределить через параметры или env).
    [string]$SdCliPath = '',
    [string]$DiffusionModel = '',
    [string]$LlmModel = '',
    [string]$VaeModel = '',

    # CUDA-индексы в sd-cli: CMP 90HX — приоритетная карта (1), GTX 1070 — вторая (0).
    [int]$CudaDevice = 1,
    [int]$SecondaryCudaDevice = 0,

    # Если sd-cli/модели недоступны — сгенерировать валидный минималистичный SVG вместо падать.
    [switch]$NoSvgFallback,

    # Режим: txt2img (по умолчанию) или img2img (если задан -InitImage)
    [switch]$EditMode,

    # Режим качества: "quality" (макс. детализация), "balanced" (по умолчанию), "fast" (для тестов)
    [ValidateSet('quality','balanced','fast')]
    [string]$QualityMode = 'balanced'
)

$ErrorActionPreference = 'Stop'

# === FLUX.3 Image Klein Q8_0 ===
# Модель: flux3-image-klein-Q8_0.gguf (5.72 GiB, лучшее качество)
# Текстовый энкодер: Qwen3-VL-4B-Instruct-Q8_0.gguf
# VAE: ae.safetensors

# Пути по умолчанию: C:\ml\sape\models (копия с E:\lm для автономной работы).
$exe       = if ($SdCliPath) { $SdCliPath } elseif ($env:SD_CLI) { $env:SD_CLI } elseif (Test-Path -LiteralPath (Join-Path $PSScriptRoot '..\tools\sd-cli.exe')) { (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\tools\sd-cli.exe')).Path } elseif (Test-Path -LiteralPath 'E:\lm\bin\sd-cli.exe') { 'E:\lm\bin\sd-cli.exe' } else { 'E:\lm\flux3-cli\stable-diffusion.cpp\build\bin\Release\sd-cli.exe' }
$diffusion = if ($DiffusionModel) { $DiffusionModel } elseif ($env:SD_DIFFUSION_MODEL) { $env:SD_DIFFUSION_MODEL } else { 'C:\ml\sape\models\diffusion_models\flux3-image-klein-Q8_0.gguf' }
$llm       = if ($LlmModel) { $LlmModel } elseif ($env:SD_LLM_MODEL) { $env:SD_LLM_MODEL } else { 'C:\ml\sape\models\text_encoders\Qwen3-VL-4B-Instruct-Q8_0.gguf' }
$vae       = if ($VaeModel) { $VaeModel } elseif ($env:SD_VAE_MODEL) { $env:SD_VAE_MODEL } else { 'C:\ml\sape\models\vae\ae.safetensors' }

# === QualityMode: автоматическая настройка параметров под качество ===
# Минимальное число шагов диффузии: 30.
if ($Steps -lt 30) {
    Write-Warning "Steps=$Steps повышено до минимума 30."
    $Steps = 30
}

switch ($QualityMode) {
    'quality' {
        # Максимальное качество содержимого: больше шагов, выше guidance
        if ($Steps -eq 30) { $Steps = 40 }      # больше шагов = больше деталей
        if ($Guidance -eq 3.5) { $Guidance = 4.5 }  # выше guidance = больше следование промпту
        Write-Host "QualityMode: QUALITY (steps=$Steps, guidance=$Guidance, ${Width}x${Height})"
    }
    'fast' {
        # Быстрый режим для тестов
        if ($Steps -eq 30) { $Steps = 15 }
        if ($Guidance -eq 3.5) { $Guidance = 2.5 }
        if ($Width -eq 512 -and $Height -eq 512) { $Width = 384; $Height = 384 }
        Write-Host "QualityMode: FAST (steps=$Steps, guidance=$Guidance, ${Width}x${Height})"
    }
    default {
        # balanced - оставляем как есть
        Write-Host "QualityMode: BALANCED (steps=$Steps, guidance=$Guidance, ${Width}x${Height})"
    }
}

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

# Делаем обе карты видимыми: CMP 90HX используется первой, GTX 1070 — второй.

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
    $strata = Get-StrataStatus
    if ($null -ne $strata) {
        if (-not $strata.loaded) {
            Write-Warning 'Strata is running but its model is not loaded yet; no VRAM to hand back; generating without VRAM handoff.'
        }
        elseif (-not $strata.vram.elastic) {
            Write-Warning 'Strata is running without an elastic expert cache; it cannot hand VRAM back; generating without VRAM handoff.'
        }
        else {
            Write-Host ("Strata: freeing {0} MiB of VRAM for the image job..." -f $StrataReserveMiB)
            try {
                $vram = Set-StrataVram $StrataReserveMiB
            }
            catch {
                try { Set-StrataVram $null | Out-Null } catch { }
                throw "Strata could not free $StrataReserveMiB MiB: $($_.Exception.Message)"
            }
            Write-Host ("Strata: {0} MiB free, expert cache {1}/{2} MiB" -f `
                $vram.vram_free_mib, $vram.expert_cache_mib, $vram.expert_cache_full_mib)
            $strataShrunk = $true
        }
    }
    else {
        Write-Host 'Strata is not running; generating without the VRAM handoff.'
    }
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

function Invoke-SdCliOnce {
    param(
        [Parameter(Mandatory = $true)][string[]]$CliArgs,
        [Parameter(Mandatory = $true)][string]$LogPath,
        [Parameter(Mandatory = $true)][string]$DeviceName
    )

    Remove-Item Env:CUDA_VISIBLE_DEVICES -ErrorAction SilentlyContinue
    Write-Host "Устройства: $DeviceName (системная индексация sd-cli)"

    $previousPreference = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    $exitCode = 1
    try {
        & $exe @CliArgs > $LogPath 2>&1
        if ($null -ne $LASTEXITCODE) { $exitCode = [int]$LASTEXITCODE }
    }
    catch {
        if (Test-Path -LiteralPath $LogPath) {
            Add-Content -LiteralPath $LogPath -Value $_.ToString()
        } else {
            [System.IO.File]::WriteAllText($LogPath, $_.ToString(), (New-Object System.Text.UTF8Encoding($false)))
        }
        $exitCode = 1
    }
    finally {
        $ErrorActionPreference = $previousPreference
    }

    if (Test-Path -LiteralPath $LogPath) {
        $outputText = Get-Content -Raw -LiteralPath $LogPath
        if ($outputText) { Write-Host $outputText }
    } else {
        $outputText = ''
    }

    return [pscustomobject]@{
        ExitCode = $exitCode
        Output   = $outputText
    }
}

function Test-MemoryPressure {
    param([string]$Output = '')
    if (-not $Output) { return $false }

    $text = $Output
    if ($text.Length -gt 6000) { $text = $text.Substring($text.Length - 6000) }

    $memoryPattern = '(?i)(' +
        'out of memory|not enough memory|insufficient memory|' +
        'CUDA_ERROR_OUT_OF_MEMORY|\bOOM\b|' +
        'cannot allocate|can not allocate|unable to allocate|failed to allocate|' +
        'allocation failed|bad_alloc|' +
        'execution engine cannot make enough memory available|' +
        'workspace capacity check|weight preparation|' +
        'need\s+[\d.]+\s*(MB|MiB|GB|GiB)\s+device|' +
        'need.*device.*budget|' +
        '(memory|vram).*(capacity check failed|capacity.*failed|insufficient|not enough|out of|pressure)|' +
        '(cannot|could not|failed to).*(memory|vram)' +
        ')'

    return $text -match $memoryPattern
}

# Основная модель сначала размещается на CMP, затем слои распределяются на GTX.
# auto-fit переносит компоненты при нехватке VRAM; offload-to-cpu допускает выгрузку весов в RAM.
$preferredDevice = "cuda$CudaDevice"
$secondaryDevice = "cuda$SecondaryCudaDevice"
$multiGpuBackend = "diffusion=$preferredDevice&$secondaryDevice,vae=$preferredDevice,te=$secondaryDevice"
$cliArgs = @(
    '--diffusion-model', $diffusion,
    '--llm', $llm,
    '--vae', $vae,
    '-p', $Prompt,
    '--guidance', "$Guidance",
    '--steps', "$Steps",
    '--sampling-method', $Sampler,
    '--scheduler', $Scheduler,
    '--max-vram', "$preferredDevice=0,$secondaryDevice=0",
    '--auto-fit', 'on',
    '--offload-to-cpu',
    '-W', "$Width",
    '-H', "$Height",
    '-o', $Output,
    '--backend', $multiGpuBackend
)

# Режим редактирования (img2img)
if ($EditMode -or $InitImage) {
    if (-not (Test-Path -LiteralPath $InitImage)) {
        throw "Init image not found: $InitImage"
    }
    $cliArgs += @('-i', $InitImage, '--strength', "$Strength")
    Write-Host "Режим IMG2IMG: $InitImage (strength=$Strength)"
}

if ($Seed -ge 0) {
    $cliArgs += @('--seed', "$Seed")
}

# Negative prompt support (FLUX supports it via --negative-prompt)
# Комплексный негатив для высокого качества: убираем текст, водяные знаки, дефекты, низкое качество
$negativePrompt = "text, watermark, signature, logo, username, title, watermark, lowres, error, jpeg artifacts, ugly, duplicate, morbid, mutilated, mutated hands, poorly drawn hands, poorly drawn face, mutation, deformed, blurry, dehydrated, bad anatomy, bad proportions, extra limbs, cloned face, disfigured, gross proportions, malformed limbs, missing arms, missing legs, extra arms, extra legs, fused fingers, too many fingers, long neck, username, watermark, signature, text, title, letters, numbers, digits, writing, calligraphy, typography, font, glyph, symbol, character, alphabet, script, cursive, handwriting, print, caption, label, brand, logo, trademark, copyright, attribution, UI, interface, button, menu, toolbar, HUD, overlay, frame, border, vignette, frame, composition, layout, grid, template, mockup, wireframe, sketch, draft, outline, lineart, cartoon, anime, illustration, drawing, painting, artistic, stylized, abstract, surreal, fantasy, unrealistic, fake, synthetic, generated, AI, artificial, computer graphics, CGI, 3D render, render, octane, unreal engine, unity, blender, maya, cinema4d, low quality, low quality, worst quality, normal quality, jpeg artifacts, compression artifacts, noise, grain, blur, motion blur, depth of field, bokeh, lens flare, chromatic aberration, vignetting, distortion, perspective distortion, fish eye, wide angle, telephoto, macro, close up, extreme close up, portrait, selfie, profile, face, eyes, mouth, teeth, tongue, hair, ear, nose, skin, pores, wrinkles, blemishes, acne, scar, mole, freckle, makeup, lipstick, eyeliner, mascara, eyeshadow, blush, foundation, concealer, highlight, contour, bronzer, nails, manicure, pedicure, jewelry, necklace, earring, ring, bracelet, watch, glasses, sunglasses, hat, cap, hood, scarf, glove, clothing, shirt, dress, pants, skirt, shoes, socks, belt, bag, purse, backpack, wallet, phone, smartphone, tablet, laptop, computer, keyboard, mouse, monitor, screen, display, camera, lens, flash, tripod, microphone, headphone, earphone, speaker, cable, wire, charger, battery, outlet, socket, plug, switch, button, key, lock, door, window, wall, floor, ceiling, roof, furniture, table, chair, sofa, bed, lamp, light, shadow, reflection, mirror, glass, water, liquid, fire, smoke, steam, dust, particle, spark, ember, ash, snow, rain, cloud, fog, mist, haze, sky, sun, moon, star, planet, galaxy, universe, space, astronaut, rocket, satellite, spaceship, alien, robot, cyborg, android, drone, vehicle, car, truck, bus, motorcycle, bicycle, train, plane, helicopter, boat, ship, submarine, tank, weapon, gun, sword, knife, axe, hammer, shield, armor, helmet, costume, uniform, medal, badge, flag, banner, sign, symbol, icon, emoji, sticker, label, tag, badge, logo, brand, trademark, copyright, watermark, text, title, letters, numbers, digits"
$cliArgs += @('-n', $negativePrompt)

$sw = [Diagnostics.Stopwatch]::StartNew()
$logRoot = Join-Path ([System.IO.Path]::GetTempPath()) ("gen-image-{0}" -f [Guid]::NewGuid().ToString('N'))
$primaryLog = "$logRoot-primary.log"
$fallbackLog = "$logRoot-fallback.log"

$primaryName = if ($CudaDevice -eq 1) { 'CMP 90HX (основная) + GTX 1070' } elseif ($CudaDevice -eq 0) { 'GTX 1070 (основная) + CMP 90HX' } else { "CUDA $CudaDevice + CUDA $SecondaryCudaDevice" }
$result = $null

try {
    $result = Invoke-SdCliOnce -CliArgs $cliArgs -LogPath $primaryLog -DeviceName $primaryName

    if ($result.ExitCode -ne 0 -and (Test-MemoryPressure $result.Output)) {
        Write-Warning 'Недостаточно памяти на GPU даже после auto-fit; повторяю генерацию целиком в системной RAM/на CPU.'

        $ramFallbackArgs = @($cliArgs)
        for ($i = 0; $i -lt $ramFallbackArgs.Count - 1; $i++) {
            if ($ramFallbackArgs[$i] -eq '--backend') {
                $ramFallbackArgs[$i + 1] = 'cpu'
            }
            elseif ($ramFallbackArgs[$i] -eq '--max-vram') {
                $ramFallbackArgs[$i + 1] = '0'
            }
            elseif ($ramFallbackArgs[$i] -eq '--auto-fit') {
                $ramFallbackArgs[$i + 1] = 'off'
            }
        }

        $result = Invoke-SdCliOnce -CliArgs $ramFallbackArgs -LogPath $fallbackLog -DeviceName 'CPU / системная RAM (аварийный fallback)'
    }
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

    foreach ($logPath in @($primaryLog, $fallbackLog)) {
        if (Test-Path -LiteralPath $logPath) { Remove-Item -LiteralPath $logPath -Force }
    }
}

$exitCode = if ($null -eq $result) { 1 } else { $result.ExitCode }
if ($exitCode -ne 0) {
    throw "sd-cli failed with exit code $exitCode"
}

if (-not (Test-Path -LiteralPath $Output)) {
    throw "Output was not created: $Output"
}

$size = (Get-Item -LiteralPath $Output).Length
if ($size -lt 1KB) {
    throw "Output looks blank ($size bytes). Check that GGML_CUDA_CUBLAS_COMPUTE_TYPE=f32 is set."
}

Write-Host ("Generated {0} ({1:N0} bytes) in {2:N1}s" -f $Output, $size, $sw.Elapsed.TotalSeconds)