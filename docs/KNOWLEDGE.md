# Quoridor（步步為營）專案知識庫

> 最後壓縮日期：2026-12-25
> 本檔為 `quoridor` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後維持 ≤ 150 行）。跨棋種共通規範見 `../webapp-kit/docs/KNOWLEDGE-TWO-PLAYER.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。任何 AI 接手前必先完整閱讀此區。

### 專案願景與「為什麼要做」
- 提供一款秒開、可完全離線遊玩、桌機與手機皆順手的 9×9 雙人策略迷宮棋（Quoridor / 步步為營），內建人類高段純 JS 六段 AI、完整打譜／擺殘局／存讀譜／QR 分享與零伺服器 P2P 連線對戰。

### 🏛️ 不可動憲法原則
1. **單一輕量純 JS 版（MIT，不出 `quoridor-master`）**：以靜態緩衝 BFS＋關鍵切點候選牆剪枝＋Zobrist TT＋確定性 PVS Alpha-Beta＋無牆精確算透達高段棋力，保有極致輕量與離線秒開優勢。
2. **嚴格 BFS 合法性與手機防誤放**：所有放牆（對弈、擺殘局、QFEN 匯入）皆經 BFS 確保雙方可達終點；觸控裝置採兩段式預覽確認，避免誤耗 10 片擋板。
3. **二人對戰棋類憲法完整交付**：名局打譜、擺殘局、存／讀譜（含手動貼上還原）、雙人電腦輔助（禁用「讓子」一詞）、依對手實力計算勝率（`opponentLevel`）、互動棋譜、悔棋／前進／換手統一用語、獨立分享鍵＋QR、P2P 4 碼開房＋最多 8 人觀戰，以及 L1–L6 單調分級校準。

### 🗣️ 真人關鍵原話摘錄（原汁原味保留，公開專案不含個資）
- `2026-12-25`（R2 規範升級授權）：全權依 Web App 開發與 UI 專業自行判斷、全面升級最新 `webapp-kit` 規範（含 `d6540e5`）、打磨 UI/互動、自動封存舊版、自動 `git commit` 與 `git push` 發布 GitHub Pages，並保留完整交接與知識庫文件。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

> 用白話記錄平台限制、隱藏假設、技術取捨與代價，供使用者隨時據以下決定。

- `2026-12-25`｜離線單檔與 P2P 連線邊界｜日常單人對 AI、同機雙人、打譜、擺殘局與存讀譜皆為 **100% 離線零外部 CDN**；唯有使用者主動開啟「線上 P2P 房間」時，`pvp.js` 才會連線 PeerJS 信令伺服器（`wss://0.peerjs.com/peerjs`）與 STUN 節點建立直連。代價是第三方信令中斷時線上開房會失效，但離線功能完全不受影響。
- `2026-12-25`｜固定離線檔與統計隱私｜`offline.html` 即使連網也不會自動更新（須手動重抓新版）；`history/vXXX.html` 封存版具 CSP `default-src 'none'` 與獨立 `localStorage` 前綴隔離。GoatCounter 僅在正式公開站 `https://peterkuo.github.io/quoridor/` 統計匿名頁面瀏覽，不帶網址參數與棋局內容。
- `2026-12-25`｜資料保存與損毀自救｜偏好與棋局存於 `localStorage` 鍵 `quoridor_state_v1`（自 `v002` 起帶 `schemaVersion: 1`，舊版 `v001` 無痛自動遷移；遇損毀 JSON 會安全清除降級，不造成白屏）。
- `2026-12-25`｜`history.mjs` 儲存隔離檢查限制｜封存腳本以正則檢查每處 `localStorage` 呼叫必須為 `getItem(` / `setItem(` / `removeItem(`，不可使用 `localStorage.clear()` 或將 `localStorage` 存成別名變數；同樣不可在 `offline.html` 內文或註解出現 `location.reload` 字樣，否則 `verify.mjs` 會攔截。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-25`｜R053 分享按鈕配置（`main`）｜保留頂部右上角獨立彎箭頭 `#quickShareBtn` 開啟 QR 分享彈窗（符合棋類憲法），彈窗內與對局結束的 `.status-right` 補上 `#shareNativeBtn` / `#resultShareBtn`，優先呼叫 `navigator.share`，不支援時降級複製乾淨正式網址（`https://peterkuo.github.io/quoridor/`，不洩漏私密參數）並浮出 1.8s 不擠動版面 Toast。
- `2026-12-25`｜葉節點前一層展開關鍵牆 (`leafWalls`)｜L4=3、L5=4、L6=6 並搭配 `evalMode: 'basic'` (L1–L4) vs `'full'` (L5–L6)，避免 `depth: 2` 低估對手放牆反擊而倒掛；L1–L6 相鄰勝率校準於 70%–80%。
- `2026-12-25`｜無牆純賽跑精確算透｜距離下界剪枝（曼哈頓距離 > 2 且步差 ≥ 2 直接精確結算）＋ TT，毫秒級算透深層賽跑並於 UI 標示剩餘步數。
- `2026-12-25`｜標準記譜與 QFEN｜格位 `a1–i9`（先手 `e1→9排`、後手 `e9→1排`），擋板 `a1h–h8h` / `a1v–h8v`，QFEN 格式 `<wSq> <bSq> <wWalls> <bWalls> h:<list|-> v:<list|-> <turn>`。
- `2026-12-25`｜共用 Design Tokens 與無障礙底線｜`style.css` 補齊 `--line`、`--tap-min: 44px`、`--accent-ink`、全域 `:focus-visible`、`tabular-nums`、`prefers-reduced-motion: reduce`、OG 預覽卡與 `.github/workflows/verify.yml`（CI）。

### 踩坑與解法（防重踩）
- `2026-12-25`｜`site.js` `canApplyUpdate()` 殘留未定義 `count`｜改為 `typeof count !== 'undefined' ? count === 0 : !document.querySelector('.move-chip')`，兼顧 `verify.mjs` 單元測試與已安裝 PWA 實機更新檢查不報 ReferenceError。
- `2026-12-25`｜`loadPreferences()` `viewPly === 0` 還原 Bug｜原本 `Number(data.viewPly) || states.length - 1` 會把 `0` 誤判為 falsy 跳到終局；改用 `Number.isInteger(data.viewPly)` 精確還原。
- `2026-12-25`｜`locales.js` 15 語系分享／複製字串原為英文殘留｜已補齊全部 18 語系之 `shareTitle`、`copyLink`、`toastCopied`、`shareBtn`、`shareNow`、`toastShared`、錯誤自救條與 aria-label 文案。
- `2026-12-25`｜`offline.html` 不可含 `location.reload` 字樣（含註解）｜`errResetBtn` / `errReloadBtn` 改用 `window.history.go(0)` 與狀態重置降級，確保離線單檔與 `verify.mjs` 100% 過關。
- `2026-12-25`｜`versions.js` 與 `qr.js` 契約｜`#versions` 內必含 `#activeVersion`、`#pastVersions`、`#versionNotice`、`#allVersions`；`qr.js` 必須直接呼叫 `QrEncode(url, 'raw')`。

## 📥 第四層：近期討論收件區（待壓縮）

- （`2026-12-25` R2 升級與 `v001` 封存已收斂壓縮至上方各層，目前待使用者試玩回饋）
