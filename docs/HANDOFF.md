# 專案交接 (`quoridor`)

## 目標與使用情境
- 獨立靜態二人對戰棋類 Web App **步步為營（Quoridor）**（slug：`quoridor`，現行版本 `v003`，MIT 授權；已封存舊版 `v001`）。
- 全裝置支援（桌機雙欄 `1280×800`、手機直向 `390×844` 零水平溢出），可完全離線執行，並支援零伺服器 WebRTC P2P 4 碼開房與最多 8 人唯讀觀戰。

## 使用者已確認的偏好、專案例外及原因
- **單一純 JS 版（不出 `quoridor-master`）**：以高效 BFS 與關鍵切點剪枝達成人類高段水準並保有輕量秒開與離線優勢。
- **憲法 9 項 100% 完整實作**：名局打譜、擺殘局、存讀譜、雙人電腦輔助、`opponentLevel` 勝率、互動棋譜、統一用語、獨立分享鍵＋QR、P2P 開房觀戰與 L1–L6 校準全數保留。
- **操作手感**：桌機懸停預覽＋`R`/右鍵旋轉；手機兩段式確認防誤放；木紋／護眼綠雙主題切換；主要互動觸控目標 ≥ 44×44px。
- **專案例外**：`tools/history.mjs` 排除 `pvp.js` WebRTC 區塊之網路關鍵字掃描。

## Wave 2 棋類修繕對齊紀錄 (`v003` → `v004`, 2026-12-27)
- **對齊範圍**：`R105`/`R143`、`R110`/`R169`、`R111`/`R168`、`R095`、`R099`、`R163` 護眼配色＋細長勝率條 `#evalBar`。
- **核心異動**：
  1. `style.css`：補齊全域 `[hidden] { display: none !important; }`、R163 色票樣式與深色模式高對比覆寫（保留既有木紋／護眼綠棋盤主題 `#themeBtn`，深色微降棋盤亮度 `0.93`）、`#evalBar` 零版面擠移浮貼細條（桌機左緣垂直／手機上緣水平）。
  2. `index.html`：`#helpDialog` 移為第一個 `<dialog>`（R111/R168）；`TaiOne Web Apps` 連結移出 `<!-- web:install -->` 至 `<footer class="help-footer">`（`offline.html` 保留）；偏好區新增 6 組校準色票＋`<input type="color" id="bgColorPicker">`＋勝率計算說明；`#boardWrap` 補 `#evalBar`。
  3. `app.js` / `locales.js`：實作 R163 `BG_PRESETS`＋亮度推導＋持久化至 `quoridor_state_v1`（18 語系補 10 個 key）；`t()` 安全 fallback（不漏原始 key）；`#evalBar` 同步更新；`#pvpResignBtn` 補 3 秒二次確認（R099）。
  4. `tools/verify.mjs` / `tools/history.mjs`：比照金絲雀 `xiangqi` 精確白名單放行 `href="https://peterkuo.github.io/webApps/"`。
- **驗收結果（`v004`）**：`offline.html` 重建 PASS、`verify.mjs` 18/18 PASS、`stability-lint` 0 error / 0 warn、`stability-smoke` 8/8 gates PASS、無頭 Edge CDP（`390×844` / `de` / `ar` / `1280×800` / `file://` `offline.html`）0 錯誤、0px 溢位、`.topbar` `53px`、棋盤零疊蓋、`#playBar button` 44px、`evalShift: 0px`、R163 深色與自訂 `#112233` 實測生效。

## Wave3-Flagship90 審查修繕摘要 (`v002` → `v003`，依 `docs/REVIEW.md`)
- **放牆溝槽熱區擴大與零抖動（Top 1）**：
  - `app.js` `renderBoard()` 除 8×8 交叉點（擴大至 `24×24`）外，新增 72 條橫向溝槽段（`28×19`）與 72 條直向溝槽段（`19×28`）共 208 個 `.groove-hit` 透明觸控目標，點擊任一兩格間溝槽皆可精準預覽並吸附至對應合法牆位，消滅 16px 點不中死區。
  - `#pendingWallBar` 改為 `#boardWrap` 內浮動覆蓋條（牆位靠近底部時自動切至頂部 `.at-top` 避免遮住預覽牆），顯示／隱藏造成 `0px` 版面位移。
  - `#evalPanel` 移至 `#playBar` 下方並將 `#evalStrengthSelect` 收進評估面板標題列右側，開關「◎ 評估」時 `#playBar` `0px` 位移。
  - `boardSvg` 上下緣新增隨 `flipped` 同步的起終點微光目標條，一眼辨識衝線方向。
- **主頁 80/20 瘦身與防誤觸（Top 2）**：
  - 移除 `.move-log-head` 與 `#modeDialog` 重複的 `#openIoBtn`、`#openStudyBtn`、`#openSetupBtn`。
  - `#language` 與 `#themeBtn` 收進 `#helpDialog` 頂部「偏好設定」區；手機 `390×844` `.topbar` 縮回單行（`53px`），`#playBar` 改為 `3+2+2` 寬按鈕排版避免長語系截斷。
  - `#newGameBtn` 移除高張力外框，對進行中棋局改為 3 秒兩段輕確認防誤刪；剩餘擋板歸零時自動禁用 `#wallOrientBtn`；`#statusMeta` 改為在地化步數顯示（18 語系補齊 `confirmNewGame`、`helpSettingsTitle`、`boardTheme`、`moveCounter`）。
- **四處靜默細節補漏（Top 3）**：
  - `style.css` `.eval-bar-fill` / `.eval-bar-track` 改吃 `var(--pawn-w)` / `var(--pawn-b)`，護眼綠主題下與米白棋子色系一致。
  - `classics.js` `localized()` fallback 改為 `obj[lang] || obj.en || obj['zh-TW']`，非中日韓語系正確回退英文。
  - `setupCopyLinkBtn`、`startPvpHost`（QR）與 `pvpCopyRoomLinkBtn` 統一走 `getCleanBaseUrl()`，離線或本機預覽自動淨化為正式網址。
  - `updateControlsUI()` 與 `#evalBtn` 點擊守衛正式接上 `canUseEvalNow()`，本地雙人單方輔助權限生效。
- **建置與驗收 (`v003`)**：重建 `offline.html`；`node --test tools/verify.mjs` **18/18 PASS**、`stability-lint.mjs quoridor` **0 error / 0 warn**、`stability-smoke.mjs quoridor` **5/5 gates PASS**、無頭 Edge 專項驗證（208 groove hits、`0px` shift、53px 單行頂欄、綠盤色票、兩段新局確認、`de` 名局回退）全過。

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
- 發布狀態：`v003` 已依 `docs/REVIEW.md` 完成修繕並推送至 `origin/main`；`webApps` 公開清單由協調者統一同步。
- 下一步／實機待測：待 GitHub Actions `Verify Web App` 與 Pages 部署完成後，歡迎使用者在實機（iOS Safari / Android Chrome）試玩確認 `navigator.share`、兩段式放牆與 P2P 連線體驗。

## v005 回歸檢查

切桌時撤銷單人 AI，防止舊局干預新局。R252 檢查局面與控制權，保留正常單人回合。另處理重新開局時沿用舊計時器。離線測試直接使用檔案網址，避免中文與空白路徑被二次編碼。

## 2026-12-29 · wave5 QUORIDOR-P2-001

已修正「同機未確認就回退」。Chrome 本機與離線版回測及專案驗證 18 項通過，靜態檢查無新增項目。v006 僅本機預覽，未提交、未發布。

## T5 靜態回測 · v006

已處理 moreapps-id-nonstandard。Chrome 網頁與離線版、專案測試 18 項及 strict 通過。沿用本機候選，未提交、未發布。
