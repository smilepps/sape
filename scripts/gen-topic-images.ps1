#!/usr/bin/env pwsh
# gen-topic-images.ps1 — генерирует обложку + 2 внутренних изображения для темы через FLUX Q8_0
# и прописывает их во все статьи этой темы.

param(
    [switch]$SkipExisting,
    [string]$OutDir   = 'C:\ml\sape\public\assets',
    [string]$GenScript = 'C:\ml\sape\scripts\gen-image.ps1',
    [ValidateSet('quality','balanced','fast')]
    [string]$QualityMode = 'quality'
)

$ErrorActionPreference = 'Stop'
$env:GGML_CUDA_CUBLAS_COMPUTE_TYPE = 'f32'

$updated = 0
Write-Host "QualityMode: $QualityMode"

# Тема → промпт (чистая векторная иллюстрация, тёмный фон для статей)
$prompts = @{
    'tech'            = 'abstract technology circuit board, clean flat vector illustration, blue accent, dark background'
    'reviews'         = 'star rating and review document, clean flat vector illustration, blue accent, dark background'
    'maintenance'     = 'wrench and gear maintenance tools, clean flat vector illustration, orange accent, dark background'
    'repair'          = 'screwdriver and repair tools, clean flat vector illustration, orange accent, dark background'
    'bioethics'       = 'DNA double helix and scales of justice, clean flat vector illustration, green accent, dark background'
    'biotechnology'   = 'DNA helix and laboratory flask, clean flat vector illustration, green accent, dark background'
    'longevity'       = 'hourglass and DNA strand, clean flat vector illustration, green accent, dark background'
    'rejuvenation'    = 'sprouting plant and circular arrow, clean flat vector illustration, green accent, dark background'
    'molecular-biology' = 'DNA double helix molecule, clean flat scientific illustration, green accent, dark background'
    'regeneration'    = 'circular arrows and living cell, clean flat vector illustration, green accent, dark background'
    'materials'       = 'stack of construction material samples, clean flat vector illustration, orange accent, dark background'
    'tools'           = 'hammer and wrench tools, clean flat vector illustration, orange accent, dark background'
    'isolation'       = 'insulated wall cross-section, clean flat vector illustration, accent color, dark background'
    'cicd'            = 'CI/CD pipeline diagram, clean flat vector illustration, blue accent, dark background'
    'security'        = 'shield and padlock, clean flat vector illustration, blue accent, dark background'
    'docker'          = 'shipping container and whale, clean flat vector illustration, blue accent, dark background'
    'management'      = 'organization chart and clipboard, clean flat vector illustration, accent color, dark background'
    'networks'        = 'network nodes and connections, clean flat vector illustration, blue accent, dark background'
    'vps'             = 'server rack and virtual machine, clean flat vector illustration, blue accent, dark background'
    'walls'           = 'brick wall cross-section, clean flat vector illustration, orange accent, dark background'
    'ceiling'         = 'ceiling and lighting fixture, clean flat vector illustration, accent color, dark background'
    'floors'          = 'wood floor planks, clean flat vector illustration, orange accent, dark background'
    'plumbing'        = 'water pipes and wrench, clean flat vector illustration, accent color, dark background'
    'renting'         = 'keys and house, clean flat vector illustration, purple accent, dark background'
    'investment'      = 'graph chart and coins, clean flat vector illustration, purple accent, dark background'
    'mortgage'        = 'document and house key, clean flat vector illustration, purple accent, dark background'
    'buying'          = 'shopping bag and credit card, clean flat vector illustration, accent color, dark background'
    'Вторичка'        = 'apartment building and keys, clean flat vector illustration, purple accent, dark background'
    'Новостройки'     = 'new building construction, clean flat vector illustration, purple accent, dark background'
    'tips'            = 'lightbulb and checklist, clean flat vector illustration, accent color, dark background'
    'planning'        = 'calendar and checklist, clean flat vector illustration, accent color, dark background'
    'destinations'    = 'map pin and globe, clean flat vector illustration, cyan accent, dark background'
    'tours'           = 'suitcase and passport, clean flat vector illustration, cyan accent, dark background'
    'houses'          = 'house and roof, clean flat vector illustration, purple accent, dark background'
    'commercial'      = 'office building and storefront, clean flat vector illustration, purple accent, dark background'
    'Долгосрочно'     = 'calendar and lease document, clean flat vector illustration, purple accent, dark background'
    'Посуточно'       = 'hotel key and calendar, clean flat vector illustration, purple accent, dark background'
    'Споры'           = 'gavel and legal document, clean flat vector illustration, accent color, dark background'
    'Офис'            = 'desk and computer office, clean flat vector illustration, accent color, dark background'
    'design'          = 'pencil and color wheel, clean flat vector illustration, brown accent, dark background'
    'stages'          = 'process steps diagram, clean flat vector illustration, accent color, dark background'
    'mistakes'        = 'warning sign and eraser, clean flat vector illustration, accent color, dark background'
    'routes'          = 'map route and compass, clean flat vector illustration, cyan accent, dark background'
    'domains'         = 'globe and network nodes, clean flat vector illustration, blue accent, dark background'
    'servers'         = 'server rack, clean flat vector illustration, blue accent, dark background'
    'hosting'         = 'server and cloud, clean flat vector illustration, blue accent, dark background'
    'web-security'    = 'shield and lock with code, clean flat vector illustration, cyan accent, dark background'
    'cybersecurity'   = 'shield and digital lock, clean flat vector illustration, cyan accent, dark background'
    'infrastructure'  = 'server tower and network, clean flat vector illustration, blue accent, dark background'
    'data-protection' = 'shield and database, clean flat vector illustration, cyan accent, dark background'
    'encryption'      = 'lock and key with code, clean flat vector illustration, cyan accent, dark background'
    'children-room'   = 'toys and childrens furniture, clean flat vector illustration, accent color, dark background'
    'living-room'     = 'sofa and living room interior, clean flat vector illustration, accent color, dark background'
    'home-office'     = 'desk and computer home office, clean flat vector illustration, accent color, dark background'
    'kitchen'         = 'kitchen counter and utensils, clean flat vector illustration, accent color, dark background'
    'bedroom'         = 'bed and nightstand bedroom, clean flat vector illustration, accent color, dark background'
    'bathroom'        = 'sink and bathroom interior, clean flat vector illustration, accent color, dark background'
    'pereoborudovanie' = 'car repair tools and gas equipment, clean flat vector illustration, orange accent, dark background'
    'aksessuary'      = 'car accessories dashcam charger organizer, clean flat vector illustration, blue accent, dark background'
    'tuning'          = 'car tuning spoiler alloy wheels lowered suspension, clean flat vector illustration, red accent, dark background'
}

function Slugify($s) {
    $sb = [System.Text.StringBuilder]::new()
    foreach ($ch in $s.ToCharArray()) {
        if ([char]::IsLetterOrDigit($ch)) { $sb.Append($ch) | Out-Null }
        else { if ($sb.Length -gt 0 -and $sb[$sb.Length-1] -ne '-') { $sb.Append('-') | Out-Null } }
    }
    return $sb.ToString().Trim('-')
}

$sw = [Diagnostics.Stopwatch]::StartNew()
$generated = 0
$updated = 0
$skipped = 0

foreach ($topic in $prompts.Keys) {
    $slug = Slugify $topic
    $coverFile   = "$slug-cover.webp"
    $inner1File  = "$slug-inner1.webp"
    $inner2File  = "$slug-inner2.webp"

    $coverPath  = Join-Path $OutDir $coverFile
    $inner1Path = Join-Path $OutDir $inner1File
    $inner2Path = Join-Path $OutDir $inner2File

    $coverUrl  = "/assets/$coverFile"
    $inner1Url = "/assets/$inner1File"
    $inner2Url = "/assets/$inner2File"
    $alt = "Иллюстрация темы: $topic"

    # === Cover (512x512, quality) ===
    if (-not $SkipExisting -or -not (Test-Path $coverPath)) {
        $args = @(
            '-Prompt', $prompts[$topic],
            '-Output', $coverPath,
            '-QualityMode', $QualityMode,
            '-NoSvgFallback'
        )
        Write-Host "Generating cover: $topic -> $coverFile"
        try {
            powershell.exe -NoProfile -ExecutionPolicy Bypass -File $GenScript @args
            if (-not (Test-Path $coverPath)) { throw "File not created" }
            $size = (Get-Item $coverPath).Length
            if ($size -lt 1KB) { throw "Blank image" }
            Write-Host "OK: $coverFile ($size bytes)"
        } catch {
            $err = $_.Exception.Message
            Write-Warning ("FAILED cover {0}: {1}" -f $topic, $err)
            continue
        }
    } else {
        Write-Host "SKIP cover: $coverFile (exists)"
        $skipped++
    }

    # === Inner 1 (1024x768) ===
    if (-not $SkipExisting -or -not (Test-Path $inner1Path)) {
        $args = @(
            '-Prompt', $prompts[$topic],
            '-Output', $inner1Path,
            '-Width', 1024, '-Height', 768,
            '-QualityMode', $QualityMode,
            '-NoSvgFallback'
        )
        Write-Host "Generating inner1: $topic -> $inner1File"
        try {
            powershell.exe -NoProfile -ExecutionPolicy Bypass -File $GenScript @args
            if (-not (Test-Path $inner1Path)) { throw "File not created" }
            $size = (Get-Item $inner1Path).Length
            if ($size -lt 1KB) { throw "Blank image" }
            Write-Host "OK: $inner1File ($size bytes)"
        } catch {
            $err = $_.Exception.Message
            Write-Warning ("FAILED inner1 {0}: {1}" -f $topic, $err)
        }
    }

    # === Inner 2 (768x512) ===
    if (-not $SkipExisting -or -not (Test-Path $inner2Path)) {
        $args = @(
            '-Prompt', $prompts[$topic],
            '-Output', $inner2Path,
            '-Width', 768, '-Height', 512,
            '-QualityMode', $QualityMode,
            '-NoSvgFallback'
        )
        Write-Host "Generating inner2: $topic -> $inner2File"
        try {
            powershell.exe -NoProfile -ExecutionPolicy Bypass -File $GenScript @args
            if (-not (Test-Path $inner2Path)) { throw "File not created" }
            $size = (Get-Item $inner2Path).Length
            if ($size -lt 1KB) { throw "Blank image" }
            Write-Host "OK: $inner2File ($size bytes)"
        } catch {
            $err = $_.Exception.Message
            Write-Warning ("FAILED inner2 {0}: {1}" -f $topic, $err)
        }
    }

    # Статьи хранятся в PostgreSQL, их обновление не требуется.
    # URL картинок уже прописаны в БД при создании статей.
    $generated++
}

$sw.Stop()
Write-Host "==============================="
Write-Host ("Generated: $generated topics")
Write-Host ("Skipped  : $skipped (already existed)")
Write-Host ("Updated  : $updated article records")
Write-Host ("Elapsed  : $([math]::Round($sw.Elapsed.TotalMinutes,1)) min")