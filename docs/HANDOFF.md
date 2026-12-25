# 專案交接 (`quoridor`)

## 目標與使用情境
- 獨立靜態二人對戰棋類 Web App **步步為營（Quoridor）**（slug：`quoridor`，現行版本 `v002`，MIT 授權；已封存舊版 `v001`）。
- 全裝置支援（桌機雙欄 `1280×800`、手機直向 `390×844` 零水平溢出），可完全離線執行，並支援零伺服器 WebRTC P2P 4 碼開房與最多 8 人唯讀觀戰。

## 使用者已確認的偏好、專案例外及原因
- **單一純 JS 版（不出 `quoridor-master`）**：以高效 BFS 與關鍵切點剪枝達成人類高段水準並保有輕量秒開與離線優勢。
- **憲法 9 項 100% 完整實作**：名局打譜、擺殘局、存讀譜、雙人電腦輔助、`opponentLevel` 勝率、互動棋譜、統一用語、獨立分享鍵＋QR、P2P 開房觀戰與 L1–L6 校準全數保留。
- **操作手感**：桌機懸停預覽＋`R`/右鍵旋轉；手機兩段式確認防誤放；木紋／護眼綠雙主題切換；主要互動觸控目標 ≥ 44×44px。
- **專案例外**：`tools/history.mjs` 排除 `pvp.js` WebRTC 區塊之網路關鍵字掃描。

## R2 規範升級與打磨摘要 (`v001` → `v002`)
- **四層 `docs/KNOWLEDGE.md`**：對齊 `webapp-kit` `d6540e5` 四層結構（≤ 150 行）。
- **穩健性底線**：`localStorage` 全面 `try/catch` 並加入 `schemaVersion: 1`（無痛遷移舊版、損毀 JSON 自動清除降級）；新增 `#runtimeErrorBanner` 全域 `error` / `unhandledrejection` 自救出口（重設設定／重新載入）；確認零外部執行期 CDN 依賴。
- **系列一致性與 UI 打磨**：補齊 `--line`、`--tap-min: 44px`、`--accent-ink`、全域 `:focus-visible`、`tabular-nums`、`prefers-reduced-motion: reduce`、Open Graph（`og:type`、`og:title`、`og:description`、`og:url`、`og:image`）、1.8s 不擠動版面淡入淡出 Toast、`?` 開說明快捷鍵、彈窗點背景關閉、RTL `dir="ltr"` 保護、評估條 50% 中線刻度、牆向圖示 `▬`/`▮` 切換、全部 18 語系 aria-label/分享/錯誤提示補齊。
- **R053 分享按鈕（`main`）**：保留右上角獨立彎箭頭 `#quickShareBtn`（QR＋分享彈窗），新增 `#shareNativeBtn` 與對局結束出現的 `#resultShareBtn`，優先呼叫 `navigator.share`，不支援時降級複製乾淨正式網址 `https://peterkuo.github.io/quoridor/` 並顯示 1.8s Toast。
- **CI 與版本封存**：新增 `.github/workflows/verify.yml` 與 `tools/smoke.mjs`；封存 `v001` 至 `history/v001.html` 與 `history/index.json`；重整 `v002` `offline.html`。
- **抓出並修好的 Bug**：
  1. `site.js` `canApplyUpdate()` 誤參考未定義 `count`，改以安全檢查 `.move-chip` 並相容 `verify.mjs`。
  2. `app.js` `loadPreferences()` 將 `viewPly === 0` 誤判為 falsy 跳到終局，改用 `Number.isInteger(data.viewPly)`。
  3. `locales.js` 15 語系之 `shareTitle`、`copyLink`、`toastCopied` 原為英文殘留，已補齊 18 語系在地翻譯。

## 本機預覽、測試、建置及發布指令
- 區網預覽：`node tools/preview.mjs 4182 --lan 192.168.1.25`
- 單檔建置與規範驗證：`node tools/offline.mjs`、`node --test tools/verify.mjs`
- 品質驗收：`node tools/audit-engine.mjs`、`node tools/audit-mutation.mjs`、`node tools/audit-pvp.mjs`、`node tools/calibrate-levels.mjs`
- 無頭瀏覽器煙霧測試（CI）：`node tools/smoke.mjs`（正式站：`node tools/smoke.mjs --url https://peterkuo.github.io/quoridor/`）

## 已測項目與結果
- `node --test tools/verify.mjs`：**18/18 PASS**（18 語系、`offline.html`、`v001` 封存索引與隔離、SW、`QrEncode`）。
- `node tools/audit-engine.mjs`：**PASS**（1,200 局差分／83,271 步／不變量／戰術回歸，核心引擎未變動）。
- `node tools/audit-pvp.mjs`：**PASS**（P2P 故障注入與協定測試，未變動）。
- 系統 Edge 無頭 CDP 煙霧測試：**25/25 PASS**（桌面 `1280×800`、手機 `390×844`、結算 `#resultShareBtn`、`viewPly=0` 還原、損毀 JSON 自救、OG、≥ 44×44px 觸控區、`?` 快捷鍵、QR `<svg>`、`offline.html` `file://`，0 console error / 0 pageerror / 0 水平溢出）。

## GitHub 儲存庫、分支、Pages 與待辦
- 儲存庫：`https://github.com/peterkuo/quoridor.git`（分支 `main`）
- 線上正式網址：`https://peterkuo.github.io/quoridor/`
- 發布狀態：本輪 `v002` 待立即 `git commit` 並 `git push origin main` 發布；`webApps` 公開清單由協調者統一批次同步，本輪不更動。
- 下一步／實機待測：待 GitHub Actions `Verify Web App` 與 Pages 部署完成後，歡迎使用者在實機（iOS Safari / Android Chrome）試玩確認 `navigator.share`、兩段式放牆與 P2P 連線體驗。
