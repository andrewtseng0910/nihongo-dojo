# 連網部署與題庫持續更新指南（GitHub Pages + PWA）

本專案已完整支援 **GitHub Pages 免費公開託管**、**手機桌面安裝（PWA）**，以及 **雲端自動同步 + AI 即時出題** 雙模式更新。

---

## 一、三步驟發布到公開網址（手機電腦隨時連）

1. **建立 GitHub Repository**
   - 登入 GitHub，前往 [github.com/new](https://github.com/new) 建立一個新的 **Public** 儲存庫（例如命名為 `nihongo-dojo`）。
   - **不要**勾選 README 或 `.gitignore`（本資料夾已經準備好並完成初始提交）。
2. **一鍵推送程式碼**
   - 雙擊本資料夾的 `publish-github.bat`，貼上你的 GitHub 儲存庫網址（例如 `https://github.com/你的帳號/nihongo-dojo.git`）並依畫面登入授權即可。
3. **開啟 GitHub Pages**
   - 打開你的 GitHub Repository → 點選上方 **Settings** → 左側 **Pages**。
   - 在 **Build and deployment → Source** 選擇 **GitHub Actions**。
   - 約 1 分鐘後，你的專屬公開網址即會上線：`https://你的帳號.github.io/nihongo-dojo/`。

---

## 二、安裝到手機桌面（像 App 一樣使用）

- **iPhone (Safari)**：打開公開網址 → 點擊下方「分享」圖示 → 選擇 **「加入主畫面」**。
- **Android (Chrome)**：打開公開網址 → 點擊右上角選單 → 選擇 **「安裝應用程式」** 或 **「加到主畫面」**。
- 離線時仍可開啟課程、閃卡與已同步快取的雲端題庫；連網時會自動更新最新版題庫。

---

## 三、如何透過網路持續更新題目（三種方式任選）

### 方式 1：✨ 網頁內建 AI 即時出題（最即時）
- 前往網頁的 **「☁️ 雲端與AI」** 分頁，貼上免費申請的 **Gemini API Key**（金鑰僅儲存於該裝置瀏覽器）。
- 選擇主題或輸入任意情境（例如「東京自由行點餐」、「N2 商務電話」），點擊 **「AI 生成 5 題並立即測驗」** 或 **「AI 生成 6 張主題閃卡」**。

### 方式 2：⏰ GitHub Actions 每天自動雲端出題（全自動）
- 本專案已內建排程工作流程 `.github/workflows/daily-questions.yml`。
- 只要在你的 GitHub Repository → **Settings → Secrets and variables → Actions** 新增名為 `GEMINI_API_KEY` 的 Repository Secret：
  - 台灣時間每天早上 05:00，GitHub 雲端伺服器會自動請 Gemini 生成初/中/高級新題目與每日一句，並自動寫入 `data/remote-pack.json`。
  - 所有手機與電腦使用者下次連網打開網頁時，就會自動同步收到新題目！

### 方式 3：📊 Google 試算表雲端題庫（手動／共編擴充）
- 在「☁️ 雲端與AI」分頁點擊 **「下載試算表 CSV 範本」** 匯入 Google 試算表編輯。
- 於 Google 試算表選擇 **檔案 → 分享 → 發布到網路**，格式選 **逗號分隔值 (.csv)**，將產生的公開網址貼進網頁的「自訂遠端題庫網址」即可隨時同步。
