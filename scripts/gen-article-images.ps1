#!/usr/bin/env pwsh
# gen-article-images.ps1 — генерация обложки + внутренних изображений разных размеров для статьи
# Использует flux3-image-klein-Q8_0 для максимального качества

param(
    [Parameter(Mandatory = $true)]
    [string]$ArticleSlug,

    [Parameter(Mandatory = $true)]
    [string]$Prompt,

    [string]$NegativePrompt = '',

    [string]$SiteSlug = 'avto-blog',

    [int]$Seed = -1,

    [switch]$NoSvgFallback,

    [switch]$EditMode,
    [string]$InitImage = '',

    [float]$Strength = 0.75
)

$ErrorActionPreference = 'Stop'

$baseDir = "C:\ml\sape\sites\$SiteSlug\assets"
$genScript = "C:\ml\sape\scripts\gen-image.ps1"

if (-not (Test-Path -LiteralPath $baseDir)) {
    New-Item -ItemType Directory -Path $baseDir -Force | Out-Null
}

# Размеры для генерации:
# - cover: 1024x1024 (обложка статьи)
# - inner-large: 1024x768 (крупное внутреннее)
# - inner-medium: 768x512 (среднее внутреннее)
# - inner-small: 512x512 (малое/превью)

$sizes = @(
    @{ Name = 'cover';       Suffix = '-cover';       W = 1024; H = 1024; Steps = 28; Guidance = 3.5 },
    @{ Name = 'inner-large'; Suffix = '-inner1';      W = 1024; H = 768;  Steps = 24; Guidance = 3.0 },
    @{ Name = 'inner-med';   Suffix = '-inner2';      W = 768;  H = 512;  Steps = 20; Guidance = 3.0 },
    @{ Name = 'inner-small'; Suffix = '-inner3';      W = 512;  H = 512;  Steps = 16; Guidance = 2.5 }
)

$results = @()

foreach ($size in $sizes) {
    $outFile = Join-Path $baseDir ("$ArticleSlug{0}.webp" -f $size.Suffix)

    $args = @(
        '-Prompt', $Prompt,
        '-Output', $outFile,
        '-Width', $size.W,
        '-Height', $size.H,
        '-Steps', $size.Steps,
        '-Guidance', $size.Guidance,
        '-NoSvgFallback'
    )

    if ($Seed -ge 0) { $args += '-Seed', $Seed }
    if ($NegativePrompt) { $args += '-NegativePrompt', $NegativePrompt }
    if ($EditMode) { $args += '-EditMode' }
    if ($InitImage) { $args += '-InitImage', $InitImage; $args += '-Strength', $Strength }

    Write-Host ("=== Generating {0} ({1}x{2}) ===" -f $size.Name, $size.W, $size.H)

    try {
        $result = powershell.exe -NoProfile -ExecutionPolicy Bypass -File $genScript @args
        if ($LASTEXITCODE -eq 0) {
            $info = Get-Item -LiteralPath $outFile
            $results += @{ Size = $size.Name; Path = $outFile; Bytes = $info.Length; Ok = $true }
            Write-Host ("OK: {0} ({1:N0} bytes)" -f $outFile, $info.Length)
        }
        else {
            $results += @{ Size = $size.Name; Path = $outFile; Ok = $false; Error = $result }
            Write-Warning ("FAILED: {0}" -f $size.Name)
        }
    }
    catch {
        $results += @{ Size = $size.Name; Path = $outFile; Ok = $false; Error = $_.Exception.Message }
        Write-Warning ("EXCEPTION: {0} - {1}" -f $size.Name, $_.Exception.Message)
    }
}

Write-Host "=== Summary ==="
$results | Format-Table Size, Path, Ok, Bytes, Error -AutoSize

# Возвращаем пути для использования в статье
$results | Where-Object { $_.Ok } | Select-Object -ExpandProperty Path