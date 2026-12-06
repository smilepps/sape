#!/usr/bin/env pwsh
# gen-topic-images.ps1 — генерирует одну обложку на уникальную тему статьи через FLUX
# и прописывает её во все статьи этой темы (cover + 2 внутренних картинки).
param([switch]$SkipExisting)

$ErrorActionPreference = 'Stop'
$env:GGML_CUDA_CUBLAS_COMPUTE_TYPE = 'f32'

$exe   = 'F:\lm\flux3-cli\stable-diffusion.cpp\build\bin\Release\sd-cli.exe'
$diff  = 'F:\lm\flux3-cli\models\diffusion_models\flux-3-image-klein-UD-Q4_K_XL.gguf'
$llm   = 'F:\lm\flux3-cli\models\text_encoders\Qwen3-VL-4B-Instruct-Q8_0.gguf'
$vae   = 'F:\lm\flux3-cli\models\vae\ae.safetensors'
$out   = 'C:\ml\sape\public\assets'

# Тема → промпт (чистая векторная иллюстрация на белом фоне, акцентный цвет по нише)
$prompts = @{
  'tech' = 'abstract technology circuit board, clean flat vector illustration, blue accent, white background';
  'reviews' = 'star rating and review document, clean flat vector illustration, blue accent, white background';
  'maintenance' = 'wrench and gear maintenance tools, clean flat vector illustration, orange accent, white background';
  'repair' = 'screwdriver and repair tools, clean flat vector illustration, orange accent, white background';
  'bioethics' = 'DNA double helix and scales of justice, clean flat vector illustration, green accent, white background';
  'biotechnology' = 'DNA helix and laboratory flask, clean flat vector illustration, green accent, white background';
  'longevity' = 'hourglass and DNA strand, clean flat vector illustration, green accent, white background';
  'rejuvenation' = 'sprouting plant and circular arrow, clean flat vector illustration, green accent, white background';
  'molecular-biology' = 'DNA double helix molecule, clean flat scientific illustration, green accent, white background';
  'regeneration' = 'circular arrows and living cell, clean flat vector illustration, green accent, white background';
  'materials' = 'stack of construction material samples, clean flat vector illustration, orange accent, white background';
  'tools' = 'hammer and wrench tools, clean flat vector illustration, orange accent, white background';
  'isolation' = 'insulated wall cross-section, clean flat vector illustration, accent color, white background';
  'cicd' = 'CI/CD pipeline diagram, clean flat vector illustration, blue accent, white background';
  'security' = 'shield and padlock, clean flat vector illustration, blue accent, white background';
  'docker' = 'shipping container and whale, clean flat vector illustration, blue accent, white background';
  'management' = 'organization chart and clipboard, clean flat vector illustration, accent color, white background';
  'networks' = 'network nodes and connections, clean flat vector illustration, blue accent, white background';
  'vps' = 'server rack and virtual machine, clean flat vector illustration, blue accent, white background';
  'walls' = 'brick wall cross-section, clean flat vector illustration, orange accent, white background';
  'ceiling' = 'ceiling and lighting fixture, clean flat vector illustration, accent color, white background';
  'floors' = 'wood floor planks, clean flat vector illustration, orange accent, white background';
  'plumbing' = 'water pipes and wrench, clean flat vector illustration, accent color, white background';
  'renting' = 'keys and house, clean flat vector illustration, purple accent, white background';
  'investment' = 'graph chart and coins, clean flat vector illustration, purple accent, white background';
  'mortgage' = 'document and house key, clean flat vector illustration, purple accent, white background';
  'buying' = 'shopping bag and credit card, clean flat vector illustration, accent color, white background';
  'Вторичка' = 'apartment building and keys, clean flat vector illustration, purple accent, white background';
  'Новостройки' = 'new building construction, clean flat vector illustration, purple accent, white background';
  'tips' = 'lightbulb and checklist, clean flat vector illustration, accent color, white background';
  'planning' = 'calendar and checklist, clean flat vector illustration, accent color, white background';
  'destinations' = 'map pin and globe, clean flat vector illustration, cyan accent, white background';
  'tours' = 'suitcase and passport, clean flat vector illustration, cyan accent, white background';
  'houses' = 'house and roof, clean flat vector illustration, purple accent, white background';
  'commercial' = 'office building and storefront, clean flat vector illustration, purple accent, white background';
  'Долгосрочно' = 'calendar and lease document, clean flat vector illustration, purple accent, white background';
  'Посуточно' = 'hotel key and calendar, clean flat vector illustration, purple accent, white background';
  'Споры' = 'gavel and legal document, clean flat vector illustration, accent color, white background';
  'Офис' = 'desk and computer office, clean flat vector illustration, accent color, white background';
  'design' = 'pencil and color wheel, clean flat vector illustration, brown accent, white background';
  'stages' = 'process steps diagram, clean flat vector illustration, accent color, white background';
  'mistakes' = 'warning sign and eraser, clean flat vector illustration, accent color, white background';
  'routes' = 'map route and compass, clean flat vector illustration, cyan accent, white background';
  'domains' = 'globe and network nodes, clean flat vector illustration, blue accent, white background';
  'servers' = 'server rack, clean flat vector illustration, blue accent, white background';
  'hosting' = 'server and cloud, clean flat vector illustration, blue accent, white background';
  'web-security' = 'shield and lock with code, clean flat vector illustration, cyan accent, white background';
  'cybersecurity' = 'shield and digital lock, clean flat vector illustration, cyan accent, white background';
  'infrastructure' = 'server tower and network, clean flat vector illustration, blue accent, white background';
  'data-protection' = 'shield and database, clean flat vector illustration, cyan accent, white background';
  'encryption' = 'lock and key with code, clean flat vector illustration, cyan accent, white background';
  'children-room' = 'toys and childrens furniture, clean flat vector illustration, accent color, white background';
  'living-room' = 'sofa and living room interior, clean flat vector illustration, accent color, white background';
  'home-office' = 'desk and computer home office, clean flat vector illustration, accent color, white background';
  'kitchen' = 'kitchen counter and utensils, clean flat vector illustration, accent color, white background';
  'bedroom' = 'bed and nightstand bedroom, clean flat vector illustration, accent color, white background';
  'bathroom' = 'sink and bathroom interior, clean flat vector illustration, accent color, white background';
}

function Slugify($s) {
  # Keep letters/digits (incl. Cyrillic), replace everything else with '-'
  $sb = [System.Text.StringBuilder]::new()
  foreach ($ch in $s.ToCharArray()) {
    if ([char]::IsLetterOrDigit($ch)) { $sb.Append($ch) | Out-Null }
    else { if ($sb.Length -gt 0 -and $sb[$sb.Length-1] -ne '-') { $sb.Append('-') | Out-Null } }
  }
  return $sb.ToString().Trim('-')
}

$sitesDir = 'C:\ml\sape\content\sites'
$sw = [Diagnostics.Stopwatch]::StartNew()
$generated = 0
$updated = 0

foreach ($topic in $prompts.Keys) {
  $fileName = "$(Slugify $topic)-cover.webp"
  $outPath = Join-Path $out $fileName
  $imgUrl = "/assets/$fileName"
  $alt = "Иллюстрация темы: $topic"

  # Generate if missing
  if (-not (Test-Path $outPath)) {
    $cliArgs = @(
      '--diffusion-model', $diff,
      '--llm', $llm,
      '--vae', $vae,
      '-p', $prompts[$topic],
      '--cfg-scale', '1.0',
      '--steps', '8',
      '--sampling-method', 'euler',
      '--max-vram', 'cuda0=9,cuda1=7',
      '--offload-to-cpu',
      '-W', '512', '-H', '512',
      '-o', $outPath,
      '--backend', 'diffusion=cuda0,vae=cuda0,te=cuda1'
    )
    try {
      & $exe @cliArgs 2>$null
      if (-not (Test-Path $outPath)) {
        Write-Warning "FAILED  $topic (file not created)"
        continue
      }
      $size = (Get-Item $outPath).Length
      if ($size -lt 8KB) {
        Write-Warning "FAILED  $topic (blank image, $size bytes)"
        continue
      }
      $generated++
      Write-Host "OK    $topic -> $fileName ($size bytes)"
    } catch {
      Write-Warning "ERROR $topic : $($_.Exception.Message)"
      continue
    }
  } else {
    Write-Host "SKIP  $topic -> $fileName (exists)"
  }

  # Прописать картинку во все статьи этой темы (всегда, даже если файл уже есть)
  foreach ($siteDir in (Get-ChildItem $sitesDir -Directory)) {
    $articlesDir = Join-Path $siteDir.FullName 'articles'
    if (-not (Test-Path $articlesDir)) { continue }
    foreach ($f in (Get-ChildItem $articlesDir -Filter '*.json')) {
      $j = Get-Content $f.FullName -Raw | ConvertFrom-Json
      if ($j.topic -ne $topic) { continue }
      $j.image = $imgUrl
      $j.imageAlt = $alt
      $images = @()
      $images += [ordered]@{ url = $imgUrl; alt = $alt }
      $images += [ordered]@{ url = $imgUrl; alt = $alt }
      $j.images = $images
      $json = $j | ConvertTo-Json -Depth 10
      [System.IO.File]::WriteAllText($f.FullName, $json + "`n", [System.Text.UTF8Encoding]::new($false))
      $updated++
    }
  }
}

$sw.Stop()
Write-Host "==============================="
Write-Host ("Generated: $generated images")
Write-Host ("Updated  : $updated article records")
Write-Host ("Elapsed  : $([math]::Round($sw.Elapsed.TotalMinutes,1)) min")
