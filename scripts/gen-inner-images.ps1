#!/usr/bin/env pwsh
# gen-inner-images.ps1 — генерирует 2 дополнительных тематических изображения (inner1, inner2)
# для статей, у которых уже есть cover, через FLUX Q8_0

param(
    [switch]$SkipExisting,
    [string]$OutDir   = 'C:\ml\sape\public\assets',
    [string]$GenScript = 'C:\ml\sape\scripts\gen-image.ps1',
    [ValidateSet('quality','balanced','fast')]
    [string]$QualityMode = 'quality'
)

$ErrorActionPreference = 'Stop'
$env:GGML_CUDA_CUBLAS_COMPUTE_TYPE = 'f32'

Write-Host "QualityMode: $QualityMode"

# Тема → промпты для двух внутренних изображений
$innerPrompts = @{
    'tech'            = @('technology innovation concept', 'future tech devices')
    'reviews'         = @('product comparison chart', 'rating stars and checklist')
    'maintenance'     = @('car maintenance tools', 'service schedule')
    'repair'          = @('engine repair process', 'diagnostic tools')
    'bioethics'       = @('ethics in medicine', 'bioethics debate')
    'biotechnology'   = @('lab research', 'biotech applications')
    'longevity'       = @('healthy aging', 'lifestyle longevity')
    'rejuvenation'    = @('cell renewal', 'anti-aging therapy')
    'molecular-biology' = @('DNA transcription', 'protein synthesis')
    'regeneration'    = @('stem cell therapy', 'tissue regeneration')
    'materials'       = @('construction materials', 'material testing')
    'tools'           = @('professional tools', 'tool organization')
    'isolation'       = @('wall insulation', 'thermal imaging')
    'cicd'            = @('deployment pipeline', 'automated testing')
    'security'        = @('cybersecurity shield', 'access control')
    'docker'          = @('container orchestration', 'docker workflow')
    'management'      = @('team management', 'project planning')
    'networks'        = @('network topology', 'routing protocols')
    'vps'             = @('virtual server', 'cloud hosting')
    'walls'           = @('bricklaying', 'masonry details')
    'ceiling'         = @('ceiling installation', 'lighting design')
    'floors'          = @('flooring types', 'floor installation')
    'plumbing'        = @('pipe installation', 'water system')
    'renting'         = @('lease agreement', 'apartment view')
    'investment'      = @('investment portfolio', 'market analysis')
    'mortgage'        = @('mortgage calculator', 'home buying')
    'buying'          = @('shopping comparison', 'purchase decision')
    'Вторичка'        = @('apartment inspection', 'secondary market')
    'Новостройки'     = @('construction site', 'new building')
    'tips'            = @('useful tips', 'checklist')
    'planning'        = @('planning process', 'schedule')
    'destinations'    = @('travel map', 'landmark')
    'tours'           = @('tour itinerary', 'luggage')
    'houses'          = @('house exterior', 'interior design')
    'commercial'      = @('office building', 'retail space')
    'Долгосрочно'     = @('lease document', 'long term rent')
    'Посуточно'       = @('hotel room', 'short stay')
    'Споры'           = @('legal document', 'courtroom')
    'Офис'            = @('office workspace', 'meeting room')
    'design'          = @('design tools', 'color palette')
    'stages'          = @('process stages', 'workflow')
    'mistakes'        = @('common errors', 'warning signs')
    'routes'          = @('route planning', 'navigation')
    'domains'         = @('domain registration', 'DNS settings')
    'servers'         = @('server rack', 'datacenter')
    'hosting'         = @('hosting control panel', 'website')
    'web-security'    = @('SSL certificate', 'firewall')
    'cybersecurity'   = @('threat protection', 'encryption')
    'infrastructure'  = @('server infrastructure', 'network diagram')
    'data-protection' = @('backup system', 'encryption')
    'encryption'      = @('encryption key', 'secure data')
    'children-room'   = @('nursery design', 'toy storage')
    'living-room'     = @('sofa arrangement', 'decor')
    'home-office'     = @('desk setup', 'monitor')
    'kitchen'         = @('kitchen layout', 'appliances')
    'bedroom'         = @('bed design', 'wardrobe')
    'bathroom'        = @('bathroom tiles', 'fixtures')
    'pereoborudovanie' = @('GBS installation', 'gas cylinder mounting')
    'aksessuary'      = @('dashcam mount', 'car organizer')
    'tuning'          = @('custom wheels', 'body kit')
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
$skipped = 0

foreach ($topic in $innerPrompts.Keys) {
    $slug = Slugify $topic
    $inner1File = "$slug-inner1.webp"
    $inner2File = "$slug-inner2.webp"
    $inner1Path = Join-Path $OutDir $inner1File
    $inner2Path = Join-Path $OutDir $inner2File

    $prompts = $innerPrompts[$topic]

    # Inner 1
    if (-not $SkipExisting -or -not (Test-Path $inner1Path)) {
        $args = @(
            '-Prompt', $prompts[0],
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
            $generated++
            Write-Host "OK: $inner1File ($size bytes)"
        } catch {
            $err = $_.Exception.Message
            Write-Warning ("FAILED inner1 {0}: {1}" -f $topic, $err)
        }
    } else {
        $skipped++
    }

    # Inner 2
    if (-not $SkipExisting -or -not (Test-Path $inner2Path)) {
        $args = @(
            '-Prompt', $prompts[1],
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
            $generated++
            Write-Host "OK: $inner2File ($size bytes)"
        } catch {
            $err = $_.Exception.Message
            Write-Warning ("FAILED inner2 {0}: {1}" -f $topic, $err)
        }
    } else {
        $skipped++
    }
}

$sw.Stop()
Write-Host "==============================="
Write-Host ("Generated: $generated inner images")
Write-Host ("Skipped  : $skipped (already existed)")
Write-Host ("Elapsed  : $([math]::Round($sw.Elapsed.TotalMinutes,1)) min")