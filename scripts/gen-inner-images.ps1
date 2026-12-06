#!/usr/bin/env pwsh
# gen-inner-images.ps1 — генерирует 2 дополнительные тематических картинки на тему
# (inner1 после раздела 2, inner2 после раздела 4) и прописывает их в статьи.
$ErrorActionPreference = 'Stop'
$env:GGML_CUDA_CUBLAS_COMPUTE_TYPE = 'f32'

$exe   = 'F:\lm\flux3-cli\stable-diffusion.cpp\build\bin\Release\sd-cli.exe'
$diff  = 'F:\lm\flux3-cli\models\diffusion_models\flux-3-image-klein-UD-Q4_K_XL.gguf'
$llm   = 'F:\lm\flux3-cli\models\text_encoders\Qwen3-VL-4B-Instruct-Q8_0.gguf'
$vae   = 'F:\lm\flux3-cli\models\vae\ae.safetensors'
$out   = 'C:\ml\sape\public\assets'

# Тема → английские описания для двух внутренних картинок (разные аспекты темы)
$innerPrompts = @{
  'molecular-biology' = @('molecular biology DNA cell diagram illustration', 'molecular biology transcription translation process illustration');
  'biotechnology' = @('biotechnology laboratory science illustration', 'biotechnology application process illustration');
  'longevity' = @('longevity aging health illustration', 'longevity lifespan extension process illustration');
  'bioethics' = @('bioethics ethics medicine illustration', 'bioethics discussion debate illustration');
  'rejuvenation' = @('rejuvenation cell renewal illustration', 'rejuvenation anti aging process illustration');
  'regeneration' = @('regeneration tissue healing illustration', 'regeneration stem cell process illustration');
  'tech' = @('technology digital illustration', 'technology circuit board illustration');
  'reviews' = @('product review rating illustration', 'review comparison checklist illustration');
  'maintenance' = @('maintenance repair tools illustration', 'maintenance schedule checklist illustration');
  'repair' = @('repair fix tools illustration', 'repair step by step illustration');
  'security' = @('security shield protection illustration', 'security lock safety illustration');
  'docker' = @('docker container shipping illustration', 'docker container workflow illustration');
  'cicd' = @('CI CD pipeline devops illustration', 'cicd deployment workflow illustration');
  'vps' = @('VPS server virtual illustration', 'VPS hosting configuration illustration');
  'networks' = @('network connection nodes illustration', 'network routing illustration');
  'infrastructure' = @('infrastructure structure illustration', 'infrastructure system illustration');
  'data-protection' = @('data protection privacy illustration', 'data backup security illustration');
  'encryption' = @('encryption lock key illustration', 'encryption process illustration');
  'cybersecurity' = @('cybersecurity digital shield illustration', 'cybersecurity threat protection illustration');
  'web-security' = @('web security browser illustration', 'web security SSL certificate illustration');
  'servers' = @('server rack datacenter illustration', 'server management illustration');
  'hosting' = @('hosting website server illustration', 'hosting control panel illustration');
  'domains' = @('domain website address illustration', 'domain registration illustration');
  'materials' = @('construction materials illustration', 'building materials comparison illustration');
  'tools' = @('tools hardware illustration', 'tools selection illustration');
  'isolation' = @('insulation building illustration', 'insulation wall section illustration');
  'walls' = @('wall construction illustration', 'wall cross section illustration');
  'ceiling' = @('ceiling room illustration', 'ceiling lighting illustration');
  'floors' = @('flooring floor illustration', 'flooring installation illustration');
  'plumbing' = @('plumbing pipes water illustration', 'plumbing installation illustration');
  'renting' = @('renting apartment lease illustration', 'renting agreement illustration');
  'investment' = @('investment money graph illustration', 'investment portfolio illustration');
  'mortgage' = @('mortgage house loan illustration', 'mortgage process illustration');
  'buying' = @('buying shopping purchase illustration', 'buying decision illustration');
  'Вторичка' = @('secondary housing real estate illustration', 'apartment resale illustration');
  'Новостройки' = @('new construction building illustration', 'new apartment illustration');
  'Долгосрочно' = @('long term rental illustration', 'long term lease illustration');
  'Посуточно' = @('daily rental hotel illustration', 'short term rental illustration');
  'Споры' = @('dispute legal conflict illustration', 'legal dispute resolution illustration');
  'Офис' = @('office workspace illustration', 'office interior illustration');
  'design' = @('design creative illustration', 'design process illustration');
  'stages' = @('stages process steps illustration', 'stages workflow illustration');
  'mistakes' = @('mistakes error warning illustration', 'common mistakes illustration');
  'routes' = @('routes map navigation illustration', 'route planning illustration');
  'tips' = @('tips advice lightbulb illustration', 'tips checklist illustration');
  'planning' = @('planning calendar schedule illustration', 'planning process illustration');
  'destinations' = @('travel destinations map illustration', 'travel destination illustration');
  'tours' = @('travel tours suitcase illustration', 'tour booking illustration');
  'houses' = @('houses real estate illustration', 'house interior illustration');
  'commercial' = @('commercial property business illustration', 'commercial building illustration');
  'children-room' = @('children room nursery illustration', 'children room interior illustration');
  'living-room' = @('living room interior illustration', 'living room furniture illustration');
  'home-office' = @('home office desk illustration', 'home office setup illustration');
  'kitchen' = @('kitchen interior illustration', 'kitchen design illustration');
  'bedroom' = @('bedroom interior illustration', 'bedroom furniture illustration');
  'bathroom' = @('bathroom interior illustration', 'bathroom design illustration');
}

function Slugify($s) {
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
$skipped = 0

# Собираем уникальные темы и их статьи
$topicArticles = @{}
foreach ($siteDir in (Get-ChildItem $sitesDir -Directory)) {
  $articlesDir = Join-Path $siteDir.FullName 'articles'
  if (-not (Test-Path $articlesDir)) { continue }
  foreach ($f in (Get-ChildItem $articlesDir -Filter '*.json')) {
    $j = Get-Content $f.FullName -Raw | ConvertFrom-Json
    $topic = $j.topic
    if (-not $topic) { continue }
    if (-not $topicArticles.ContainsKey($topic)) { $topicArticles[$topic] = @() }
    $topicArticles[$topic] += @{ file = $f.FullName; slug = $j.slug }
  }
}

foreach ($topic in $topicArticles.Keys) {
  $slug = Slugify $topic
  $inner1File = "$slug-inner1.webp"
  $inner2File = "$slug-inner2.webp"
  $inner1Path = Join-Path $out $inner1File
  $inner2Path = Join-Path $out $inner2File
  $inner1Url = "/assets/$inner1File"
  $inner2Url = "/assets/$inner2File"
  $inner1Alt = "Иллюстрация раздела: $topic"
  $inner2Alt = "Иллюстрация раздела: $topic"

  $prompts = $innerPrompts[$topic]
  if (-not $prompts) {
    $prompts = @("$topic diagram illustration", "$topic process illustration")
  }

  # Генерируем inner1
  if (-not (Test-Path $inner1Path)) {
    $cliArgs = @(
      '--diffusion-model', $diff, '--llm', $llm, '--vae', $vae,
      '-p', $prompts[0], '--cfg-scale', '1.0', '--steps', '8',
      '--sampling-method', 'euler', '--max-vram', 'cuda0=9,cuda1=7',
      '--offload-to-cpu', '-W', '512', '-H', '512', '-o', $inner1Path,
      '--backend', 'diffusion=cuda0,vae=cuda0,te=cuda1'
    )
    try {
      & $exe @cliArgs 2>$null
      if (-not (Test-Path $inner1Path)) { Write-Warning "FAILED $topic inner1" }
      else { $generated++; Write-Host "OK  $topic inner1 -> $inner1File" }
    } catch { Write-Warning "ERROR $topic inner1" }
  } else {
    $skipped++
  }

  # Генерируем inner2
  if (-not (Test-Path $inner2Path)) {
    $cliArgs = @(
      '--diffusion-model', $diff, '--llm', $llm, '--vae', $vae,
      '-p', $prompts[1], '--cfg-scale', '1.0', '--steps', '8',
      '--sampling-method', 'euler', '--max-vram', 'cuda0=9,cuda1=7',
      '--offload-to-cpu', '-W', '512', '-H', '512', '-o', $inner2Path,
      '--backend', 'diffusion=cuda0,vae=cuda0,te=cuda1'
    )
    try {
      & $exe @cliArgs 2>$null
      if (-not (Test-Path $inner2Path)) { Write-Warning "FAILED $topic inner2" }
      else { $generated++; Write-Host "OK  $topic inner2 -> $inner2File" }
    } catch { Write-Warning "ERROR $topic inner2" }
  } else {
    $skipped++
  }

  # Прописываем во все статьи темы
  foreach ($a in $topicArticles[$topic]) {
    $j = Get-Content $a.file -Raw | ConvertFrom-Json
    $needUpdate = $false
    if ($j.images -eq $null -or $j.images.Count -lt 2) { $needUpdate = $true }
    else {
      if ($j.images[0].url -ne $inner1Url -or $j.images[1].url -ne $inner2Url) { $needUpdate = $true }
    }
    if ($needUpdate) {
      $j.imageAlt = "Тематическая иллюстрация: $topic"
      $j.images = @(
        @{ url = $inner1Url; alt = $inner1Alt },
        @{ url = $inner2Url; alt = $inner2Alt }
      )
      $json = $j | ConvertTo-Json -Depth 10
      [System.IO.File]::WriteAllText($a.file, $json + "`n", [System.Text.UTF8Encoding]::new($false))
      $updated++
    }
  }
}

$sw.Stop()
Write-Host "==============================="
Write-Host ("Generated: $generated inner images")
Write-Host ("Skipped (exist): $skipped")
Write-Host ("Updated  : $updated article records")
Write-Host ("Elapsed  : $([math]::Round($sw.Elapsed.TotalMinutes,1)) min")
