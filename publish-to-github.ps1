param([switch]$DryRunParseTest)

$ErrorActionPreference = "Stop"
Set-Location -Path $PSScriptRoot

function U([string]$s) {
  return [regex]::Unescape($s)
}

$titleText      = U "\u65E5\u8A9E\u9053\u5834 Nihongo Dojo - GitHub Pages \u4E00\u9375\u767C\u5E03"
$instructText   = U "1. \u9EDE\u64CA\u53F3\u65B9\u6309\u9215\u524D\u5F80 GitHub \u5EFA\u7ACB\u4E00\u500B Public Repository\uFF08\u4E0D\u9700\u52FE\u9078 README\uFF09\r\n2. \u8907\u88FD\u8A72 Repository \u7DB2\u5740\u4E26\u8CBC\u4E0A\u5230\u4E0B\u65B9\u8F38\u5165\u6846\uFF1A"
$hintText       = U "\u4F8B\u5982\uFF1Ahttps://github.com/yourname/nihongo-dojo.git"
$openNewText    = U "\u958B\u555F github.com/new"
$submitText     = U "\u958B\u59CB\u4E0A\u50B3\u4E26\u767C\u5E03"
$cancelText     = U "\u53D6\u6D88"
$noGitText      = U "\u627E\u4E0D\u5230 git.exe\uFF0C\u8ACB\u5148\u5B89\u88DD Git for Windows\u3002"
$invalidUrlText = U "\u8ACB\u8F38\u5165\u6709\u6548\u7684 GitHub Repository \u7DB2\u5740\uFF08\u4EE5 https://github.com/ \u6216 git@github.com: \u958B\u982D\uFF09\u3002"
$pushFailText   = U "\u63A8\u9001\u5931\u6557\uFF0C\u8ACB\u78BA\u8A8D GitHub \u767B\u5165\u6191\u8B49\u8207\u5132\u5B58\u5EAB\u7DB2\u5740\u662F\u5426\u6B63\u78BA\uFF08\u8A73\u7D30\u8A0A\u606F\u8ACB\u770B\u5F8C\u65B9\u9ED1\u8272\u8996\u7A97\uFF09\u3002"

if ($DryRunParseTest) {
  if ($titleText -and $instructText -and $hintText -and $submitText) {
    Write-Output "DRY_RUN_OK"
    exit 0
  }
  exit 1
}

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()

# Resolve git executable even if Explorer PATH lacks it
if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
  $candidates = @(
    (Join-Path $env:LOCALAPPDATA "Programs\Git\cmd\git.exe"),
    "C:\Program Files\Git\cmd\git.exe",
    "C:\Program Files (x86)\Git\cmd\git.exe"
  )
  foreach ($cand in $candidates) {
    if (Test-Path $cand) {
      $env:PATH = (Split-Path $cand) + ";" + $env:PATH
      break
    }
  }
}

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
  [System.Windows.Forms.MessageBox]::Show($noGitText, $titleText, [System.Windows.Forms.MessageBoxButtons]::OK, [System.Windows.Forms.MessageBoxIcon]::Error) | Out-Null
  exit 1
}

# Read current origin URL if present
$currentOrigin = ""
try {
  $prevPref = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  $tmp = (git remote get-url origin 2>$null)
  if ($LASTEXITCODE -eq 0 -and $tmp) {
    $currentOrigin = ($tmp | Out-String).Trim()
  }
  $ErrorActionPreference = $prevPref
} catch {
  $currentOrigin = ""
}

function Show-RepoUrlDialog([string]$initialUrl) {
  $form = New-Object System.Windows.Forms.Form
  $form.Text = $titleText
  $form.Size = New-Object System.Drawing.Size(580, 300)
  $form.StartPosition = "CenterScreen"
  $form.FormBorderStyle = "FixedDialog"
  $form.MaximizeBox = $false
  $form.MinimizeBox = $false
  $form.TopMost = $true
  $form.Font = New-Object System.Drawing.Font("Microsoft JhengHei UI", 10)

  $lblInstruct = New-Object System.Windows.Forms.Label
  $lblInstruct.Text = $instructText
  $lblInstruct.Location = New-Object System.Drawing.Point(20, 18)
  $lblInstruct.Size = New-Object System.Drawing.Size(390, 56)
  $form.Controls.Add($lblInstruct)

  $btnNewRepo = New-Object System.Windows.Forms.Button
  $btnNewRepo.Text = $openNewText
  $btnNewRepo.Location = New-Object System.Drawing.Point(415, 22)
  $btnNewRepo.Size = New-Object System.Drawing.Size(135, 36)
  $btnNewRepo.Add_Click({
    Start-Process "https://github.com/new"
  })
  $form.Controls.Add($btnNewRepo)

  $lblHint = New-Object System.Windows.Forms.Label
  $lblHint.Text = $hintText
  $lblHint.ForeColor = [System.Drawing.Color]::DimGray
  $lblHint.Location = New-Object System.Drawing.Point(20, 86)
  $lblHint.Size = New-Object System.Drawing.Size(525, 22)
  $form.Controls.Add($lblHint)

  $txtUrl = New-Object System.Windows.Forms.TextBox
  $txtUrl.Text = $initialUrl
  $txtUrl.Location = New-Object System.Drawing.Point(20, 114)
  $txtUrl.Size = New-Object System.Drawing.Size(528, 28)
  $form.Controls.Add($txtUrl)

  $lblErr = New-Object System.Windows.Forms.Label
  $lblErr.Text = ""
  $lblErr.ForeColor = [System.Drawing.Color]::Crimson
  $lblErr.Location = New-Object System.Drawing.Point(20, 152)
  $lblErr.Size = New-Object System.Drawing.Size(528, 36)
  $form.Controls.Add($lblErr)

  $btnOk = New-Object System.Windows.Forms.Button
  $btnOk.Text = $submitText
  $btnOk.BackColor = [System.Drawing.Color]::FromArgb(59, 91, 219)
  $btnOk.ForeColor = [System.Drawing.Color]::White
  $btnOk.FlatStyle = "Flat"
  $btnOk.Location = New-Object System.Drawing.Point(296, 204)
  $btnOk.Size = New-Object System.Drawing.Size(156, 38)
  $btnOk.Add_Click({
    $val = $txtUrl.Text.Trim()
    if ($val -match "^https://github\.com/[^/\s]+/[^/\s]+/?$" -and $val -notmatch "\.git$") {
      $val = $val.TrimEnd("/") + ".git"
      $txtUrl.Text = $val
    }
    if ($val -match "^(https://github\.com/[^/\s]+/[^/\s]+|git@github\.com:[^/\s]+/[^/\s]+)$") {
      $form.Tag = $val
      $form.DialogResult = [System.Windows.Forms.DialogResult]::OK
      $form.Close()
    } else {
      $lblErr.Text = $invalidUrlText
    }
  })
  $form.Controls.Add($btnOk)

  $btnCancel = New-Object System.Windows.Forms.Button
  $btnCancel.Text = $cancelText
  $btnCancel.DialogResult = [System.Windows.Forms.DialogResult]::Cancel
  $btnCancel.Location = New-Object System.Drawing.Point(462, 204)
  $btnCancel.Size = New-Object System.Drawing.Size(86, 38)
  $form.Controls.Add($btnCancel)

  $form.AcceptButton = $btnOk
  $form.CancelButton = $btnCancel

  $result = $form.ShowDialog()
  if ($result -eq [System.Windows.Forms.DialogResult]::OK) {
    return [string]$form.Tag
  }
  return $null
}

$repoUrl = Show-RepoUrlDialog $currentOrigin
if (-not $repoUrl) {
  exit 0
}

Write-Host "Target Repo: $repoUrl" -ForegroundColor Cyan

if ($currentOrigin) {
  git remote set-url origin $repoUrl
} else {
  git remote add origin $repoUrl
}

# Ensure local git author identity exists without modifying global config
$localName = (git config --local user.name 2>$null)
if (-not $localName) { git config --local user.name "Nihongo Dojo" }
$localEmail = (git config --local user.email 2>$null)
if (-not $localEmail) { git config --local user.email "nihongo-dojo@users.noreply.github.com" }

git add -A
$pending = git status --porcelain
if ($pending) {
  git commit -m "chore: update site for GitHub Pages"
}

Write-Host "Pushing branch main to GitHub..." -ForegroundColor Green
$ErrorActionPreference = "Continue"
git push -u origin main
$pushExit = $LASTEXITCODE
$ErrorActionPreference = "Stop"

if ($pushExit -eq 0) {
  $pagesSite = ""
  $settingsUrl = ""
  if ($repoUrl -match "github\.com[:/]([^/]+)/([^/]+?)(\.git)?$") {
    $owner = $matches[1]
    $repo  = $matches[2]
    $pagesSite   = "https://$owner.github.io/$repo/"
    $settingsUrl = "https://github.com/$owner/$repo/settings/pages"
  }
  $okHeader = U "\u5DF2\u6210\u529F\u63A8\u9001\u81F3 GitHub\uFF01\r\n\r\n\u63A5\u4E0B\u4F86\u8ACB\u5B8C\u6210\u6700\u5F8C\u4E00\u6B65\uFF1A\r\n1. \u5728 GitHub \u5132\u5B58\u5EAB\u9801\u9762\u9EDE\u9078 Settings -> Pages\r\n2. Source \u9078\u64C7 [GitHub Actions]\r\n3. \u7B49\u5F85\u7D04 1 \u5206\u9418\u5F8C\u5373\u53EF\u9023\u4E0A\u516C\u958B\u7DB2\u5740\uFF1A\r\n"
  $okAsk    = U "\r\n\r\n\u662F\u5426\u73FE\u5728\u5E6B\u4F60\u5728\u700F\u89BD\u5668\u6253\u958B GitHub Pages \u8A2D\u5B9A\u9801\u9762\uFF1F"
  $fullOkMsg = $okHeader + $pagesSite + $okAsk

  $ans = [System.Windows.Forms.MessageBox]::Show($fullOkMsg, $titleText, [System.Windows.Forms.MessageBoxButtons]::YesNo, [System.Windows.Forms.MessageBoxIcon]::Information)
  if ($ans -eq [System.Windows.Forms.DialogResult]::Yes -and $settingsUrl) {
    Start-Process $settingsUrl
  }
} else {
  [System.Windows.Forms.MessageBox]::Show($pushFailText, $titleText, [System.Windows.Forms.MessageBoxButtons]::OK, [System.Windows.Forms.MessageBoxIcon]::Error) | Out-Null
  Read-Host "Press Enter to close"
  exit 1
}
