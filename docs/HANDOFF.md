# 專案交接 (`quoridor`)

## 目標與使用情境
- 建立獨立靜態二人對戰棋類 Web App **步步為營（Quoridor）**（slug：`quoridor`，版本 `v001`，MIT 授權）。
- 全裝置支援（桌機雙欄 `1280×800`、手機直向 `390×844` 零水平溢出），可完全離線執行，並支援零伺服器 WebRTC P2P 4 碼開房與最多 8 人觀戰。

## 使用者已確認的偏好、專案例外及原因
- **單一純 JS 版（不出 `quoridor-master`）**：Quoridor 瓶頸在於高效路徑計算與關鍵切點剪枝，純 JS 引擎已達人類高段水準並保有輕量秒開與離線優勢。
- **憲法 9 項 100% 完整實作**：無任何省略項目。
- **操作手感**：桌機懸停預覽＋`R`/右鍵旋轉；手機兩段式確認防誤放；木紋／護眼綠雙主題切換。
- **專案例外**：`tools/history.mjs` 依 `xiangqi` 先例排除 `pvp.js` WebRTC 區塊之網路關鍵字掃描。

## 檔案分工、資料保存、版本與快取機制
- `engine.js`：9×9 規則引擎、靜態緩衝 BFS、直跳／斜跳、QFEN 與代數記譜解析、Zobrist Hash、鏡射對稱工具。
- `ai.js`：關鍵切點候選牆剪枝、Zobrist TT、確定性 PVS Alpha-Beta、無牆殘局精確算透、L1–L6 校準檔位、`opponentLevel` 勝率模型。
- `classics.js`：8 局經典開局、戰術與殘局題庫（皆經合法性驗證）。
- `pvp.js` / `qr.js`：零依賴 PeerJS WebRTC P2P 與本地純 JS QR 編碼（`QrEncode`）。
- `app.js` / `index.html` / `style.css` / `locales.js`：完整互動 UI、18 語系、`localStorage`（鍵 `quoridor_state_v1`）自動還原。
- `sw.js` / `offline.html` / `version.js` (`v001`)：依 `webapp-kit` 標準維護離線快取與單檔版。

## 本機預覽、測試、建置及發布指令
- 區網預覽（進行中）：`http://192.168.1.25:4182`（指令 `node tools/preview.mjs 4182 --lan 192.168.1.25`）
- 單檔建置與驗證：`node tools/offline.mjs`、`node --test tools/verify.mjs`
- 6 道品質驗收：`node tools/audit-engine.mjs`、`node tools/audit-mutation.mjs`、`node tools/audit-pvp.mjs`、`node tools/calibrate-levels.mjs`

## Git 與發布狀態
- **尚未初始化 Git、尚未 `git commit`、尚未 `gh` 推送、尚未更動 `webApps`**（依使用者指示等待試玩確認並說「發布」後才處理）。

## 已測項目與結果、實機待測項目
- 詳見 [AUDIT_REPORT.md](../AUDIT_REPORT.md)：
  - 6 道品質驗收全 PASS（1,200 局差分、不變量、戰術、12/12 突變 KILLED、P2P 故障注入、`verify.mjs` 18/18）。
  - `calibrate-levels.mjs` 全綠燈（L2–L6 相鄰勝率 70%–80%、漏殺 0%、L4–L6 確定性 100%、L6 P95 347.7ms）。
  - 桌機 `1280×800` 與手機 `390×844` 實機瀏覽器 E2E 全數通過（0 錯誤、0px 溢出、QR `<svg>` 180×180 實機渲染）。
- **待使用者試玩項目**：區網預覽實際手感試玩、決定首次發表是否標記 `Beta` 與公開清單介紹文案，待說「發布」後再執行 Git / GitHub Pages 發布。
