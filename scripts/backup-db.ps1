# Ежемесячный бэкап базы sape (сжатый дамп pg_dump -F c).
# Складывает в C:\ml\sape\backups\sape-<ГГГГ-ММ-ДД_ЧЧ-мм-сс>\sape.dump
# Хранит последние 12 бэкапов, старые удаляет.

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$backupsDir  = Join-Path $projectRoot 'backups'
$stamp       = Get-Date -Format 'yyyy-MM-dd_HH-mm-ss'
$dest        = Join-Path $backupsDir "sape-$stamp"

New-Item -ItemType Directory -Path $dest -Force | Out-Null

docker exec sape-sape-postgres-1 pg_dump -U sape -d sape -F c -f /tmp/sape.dump
if ($LASTEXITCODE -ne 0) { throw "pg_dump failed" }
docker cp sape-sape-postgres-1:/tmp/sape.dump (Join-Path $dest 'sape.dump') | Out-Null
docker exec sape-sape-postgres-1 rm /tmp/sape.dump

# Ротация: оставляем только 12 последних снимков
Get-ChildItem $backupsDir -Directory |
    Sort-Object Name -Descending |
    Select-Object -Skip 12 |
    Remove-Item -Recurse -Force

Write-Output "Backup saved: $dest\sape.dump"