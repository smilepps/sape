#!/usr/bin/env pwsh
# audit-images.ps1 — технический аудит изображений в статьях (см. SITE_SPEC §19).
# Находит: пропущенные файлы, пустые/мусорные (< 2KB), тестовые имена, заглушки,
# битые alt, тематические несоответствия (по имени), неиспользуемые (orphan) файлы.
# ВНИМАНИЕ: визуальная «мусорность»/тематичность картинки требует человека (см. §19.4).
param([string]$SitesDir = 'C:\ml\sape\content\sites', [string]$AssetsDir = 'C:\ml\sape\public\assets', [switch]$DeleteTests)

$ErrorActionPreference = 'SilentlyContinue'
$PLACEHOLDER_RE = 'hero\.svg|_test|_tmp|tmp-|placeholder|no-image|blank|empty'
$TEST_RE = '_test|_tmp|tmp-|placeholder'

$totalRefs = 0; $missing = 0; $tooSmall = 0; $testNames = 0; $badAlt = 0; $placeholder = 0
$referenced = @{}; $issues = @()

function Add-Ref($url) {
  if (-not $url -or $url -isnot [string]) { return }
  if ($url.StartsWith('http')) { return }
  $rel = $url
  if ($rel.StartsWith('/assets/')) { $rel = $rel.Substring(8) }
  elseif ($rel.StartsWith('/')) { $rel = $rel.Substring(1) }
  $referenced[$rel] = $true
}

function Check-Url($url, $ctx) {
  if (-not $url -or $url -isnot [string]) { $script:issues += "$ctx : empty url"; return }
  if ($url.StartsWith('http')) { return }
  if ($url -match $PLACEHOLDER_RE) { $script:placeholder++; $script:issues += "$ctx : placeholder/test name: $url" }
  if ($url -match $TEST_RE) { $script:testNames++ }
  $rel = $url; if ($rel.StartsWith('/assets/')) { $rel = $rel.Substring(8) } elseif ($rel.StartsWith('/')) { $rel = $rel.Substring(1) }
  Add-Ref $url
  $p = Join-Path $AssetsDir $rel
  if (-not (Test-Path $p)) { $script:missing++; $script:issues += "$ctx : MISSING $url"; return }
  $size = (Get-Item $p).Length
  if ($size -lt 2048) { $script:tooSmall++; $script:issues += "$ctx : too small ($size bytes): $url" }
}

foreach ($siteDir in (Get-ChildItem $SitesDir -Directory)) {
  $ad = Join-Path $siteDir.FullName 'articles'
  if (-not (Test-Path $ad)) { continue }
  foreach ($f in (Get-ChildItem $ad -Filter '*.json')) {
    $j = Get-Content $f.FullName -Raw | ConvertFrom-Json
    $totalRefs++
    $ctx = "$($siteDir.Name)/$($j.slug)"
    Check-Url $j.image "$ctx image"
    if (-not $j.imageAlt -or $j.imageAlt.Trim().Length -lt 3) { $badAlt++; $issues += "$ctx : bad imageAlt" }
    foreach ($im in @($j.images)) {
      Check-Url $im.url "$ctx inner"
      if (-not $im.alt -or $im.alt.Trim().Length -lt 3) { $badAlt++; $issues += "$ctx : bad inner alt" }
    }
  }
}

# Orphan files on disk
$orphan = @()
foreach ($f in (Get-ChildItem $AssetsDir -File)) {
  if ($f.Name -notmatch '\.(webp|svg|png|jpg|jpeg|gif)$') { continue }
  if ($referenced.ContainsKey($f.Name)) { continue }
  if ($f.Name -in @('hero.svg','logo.svg','favicon.ico','favicon.svg')) { continue }
  $orphan += $f.Name
}

# Delete test/tmp files
if ($DeleteTests) {
  foreach ($f in (Get-ChildItem $AssetsDir -File)) {
    if ($f.Name -match $TEST_RE) { Remove-Item $f.FullName -Force; Write-Host "DELETED test: $($f.Name)" }
  }
}

Write-Host "================ IMAGE AUDIT ================"
Write-Host ("Articles checked : {0}" -f $totalRefs)
Write-Host ("Missing files    : {0}" -f $missing)
Write-Host ("Too small/empty  : {0}" -f $tooSmall)
Write-Host ("Test/tmp names   : {0}" -f $testNames)
Write-Host ("Placeholders     : {0}" -f $placeholder)
Write-Host ("Bad alt texts    : {0}" -f $badAlt)
Write-Host ("Orphan files     : {0}" -f $orphan.Count)
Write-Host ("Referenced files : {0}" -f $referenced.Count)
$orphanFile = 'C:\ml\sape\scripts\orphan-images.txt'
$orphan | Sort-Object | Set-Content $orphanFile
Write-Host ("Orphan list      : $orphanFile")
Write-Host ("Issues           : {0}" -f $issues.Count)
if ($issues.Count) { $issues | Select-Object -First 30 | ForEach-Object { Write-Host "  $_" } }
Write-Host "----------------------------------------------"
Write-Host "NOTE: visual 'garbage'/topic match requires human review (SITE_SPEC section 19.4)."
