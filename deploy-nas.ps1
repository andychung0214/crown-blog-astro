$ErrorActionPreference = "Stop"

Set-Location $PSScriptRoot

$source = Join-Path $PSScriptRoot "dist"
$target = "Z:\crown-blog"

Write-Host "開始建構 Astro Blog..." -ForegroundColor Cyan

npm run build

if ($LASTEXITCODE -ne 0) {
    throw "Astro Build 失敗，停止部署。"
}

if (-not (Test-Path "$source\index.html")) {
    throw "找不到建構後的 index.html。"
}

if (-not (Test-Path $target)) {
    throw "找不到 NAS 目標資料夾，停止部署。"
}

Write-Host "開始同步網站檔案..." -ForegroundColor Cyan

robocopy $source $target /E /Z /R:2 /W:3

if ($LASTEXITCODE -ge 8) {
    throw "NAS 檔案同步失敗。"
}

Write-Host "Blog 部署完成！" -ForegroundColor Green