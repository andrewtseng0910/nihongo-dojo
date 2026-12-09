$ErrorActionPreference = "Stop"
Set-Location -Path $PSScriptRoot

Write-Host "===============================================" -ForegroundColor Cyan
Write-Host "  日語道場 Nihongo Dojo - GitHub Pages 一鍵發布工具" -ForegroundColor Cyan
Write-Host "===============================================" -ForegroundColor Cyan
Write-Host ""

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
  Write-Host "[錯誤] 找不到 git 指令，請先安裝 Git for Windows。" -ForegroundColor Red
  pause
  exit 1
}

$originUrl = ""
try {
  $originUrl = (git remote get-url origin 2>$null).Trim()
} catch {
  $originUrl = ""
}

if (-not $originUrl) {
  Write-Host "尚未設定 GitHub 遠端儲存庫 (origin)。" -ForegroundColor Yellow
  Write-Host "請先到 https://github.com/new 建立一個新的 Public Repository（例如 nihongo-dojo），"
  Write-Host "接著貼上該 Repository 的 HTTPS 網址（例如 https://github.com/你的帳號/nihongo-dojo.git）："
  $inputUrl = Read-Host "GitHub Repo URL"
  $inputUrl = $inputUrl.Trim()
  if (-not $inputUrl) {
    Write-Host "未輸入網址，已取消發布。" -ForegroundColor Yellow
    exit 0
  }
  git remote add origin $inputUrl
  $originUrl = $inputUrl
}

Write-Host ""
Write-Host "正在檢查未提交的變更..." -ForegroundColor Gray
git add -A
$status = git status --porcelain
if ($status) {
  $msg = Read-Host "偵測到新變更，請輸入版本說明（直接按 Enter 使用預設訊息）"
  if (-not $msg.Trim()) { $msg = "update: sync latest content" }
  git commit -m $msg
}

Write-Host ""
Write-Host "正在推送至 GitHub (main 分支)..." -ForegroundColor Green
git push -u origin main

if ($LASTEXITCODE -eq 0) {
  Write-Host ""
  Write-Host "✅ 推送成功！" -ForegroundColor Green
  if ($originUrl -match "github\.com[:/]([^/]+)/([^/]+?)(\.git)?$") {
    $owner = $matches[1]
    $repo = $matches[2]
    Write-Host ""
    Write-Host "1. 請至 GitHub Repo -> Settings -> Pages -> Source 選擇 [GitHub Actions]" -ForegroundColor Cyan
    Write-Host "2. 等待約 1 分鐘部署完成後，即可用手機或電腦打開以下網址：" -ForegroundColor Cyan
    Write-Host "   https://$owner.github.io/$repo/" -ForegroundColor Yellow
  }
} else {
  Write-Host "❌ 推送失敗，請確認 GitHub 登入憑證與儲存庫網址是否正確。" -ForegroundColor Red
}

Write-Host ""
pause
