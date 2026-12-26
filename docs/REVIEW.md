# 產品評審團審查意見：`quoridor`

> 修繕進度：已於 v003 完成 Top 3 與關鍵 Bug 修繕
> 審閱日期：2026-12-26｜審閱模式：多觀點產品評審團（唯讀審閱，未修改任何程式碼）
> 綜合評分：**83 / 100**（🟡 75-89 堪用待打磨）｜美學 85 · 介面合理性 77 · 極簡 74 · 傳播 87 · 護城河 90
> 一句總評：內核是純 JS 硬核精品（校準六段 AI＋無牆算透＋零伺服器 P2P），外殼卻因重複按鈕、16px 窄點放牆熱區與會跳動的評估／確認條扣分。

---

## 1. 一句總評與五維短評

> **一句總評**：內核是能打進棋友圈的純 JS 硬核精品（PVS 引擎、無牆精確算透、零伺服器 P2P 與 12/12 變異測試全過），外殼卻因為按鈕重複外溢、16px 窄點放牆熱區與點擊會跳動的版面，把原本無印良品的從容手感扣成了「工程師功能全餐」。

| 審查維度 | 分數 | 一句短評 |
| --- | :---: | --- |
| 🎨 美學與氣質 (`aesthetics`) | **85** | 宣紙底配林綠／木紋雙色極具日用品質感，但綠盤模式下 `#evalBarFill` 硬寫紅色與棋子乳白脫鉤，且三欄按鈕長語系易截斷。 |
| 🖐️ 介面與人體工學 (`ux_ergonomics`) | **77** | 桌機滑鼠＋`R` 旋轉與手機兩段確認概念對了，但溝槽點擊熱區僅限 8×8 交叉點（手機實測 ~16px）且 `#pendingWallBar`／`#evalPanel` 會把下方按鍵頂跳移位。 |
| ✂️ 80/20 極簡克制 (`kiss_minimalism`) | **74** | 首屏雖 1 秒開玩，但主畫面塞了 `playBar` 9 顆鍵＋`.move-log-tools` 3 顆重複入口＋頂欄 `#language`，低頻設定外洩嚴重。 |
| 🚀 病毒傳播與分享 (`virality`) | **87** | 獨立 `#quickShareBtn` 配 QR＋`#resultShareBtn`＋`?qfen=`／`?room=` 很完整，惟擺殘局與 P2P 複製連結繞過 `getCleanShareUrl`，離線開房恐複製到 `file://`。 |
| 🎯 差異化與護城河 (`moat`) | **90** | 雙向 BFS＋關鍵切點剪枝＋無牆精確步數＋`opponentLevel` 勝率校準＋猜著打譜快照＋8 人 P2P 觀戰，純前端零後端同類罕見敵手。 |

---

## 2. 七問直擊

### ① 賣點是什麼？
**核心賣點**：一款「打開即戰、離線秒開、卻擁有 L1–L6 單調校準高段 AI 與無伺服器 4 碼 P2P 觀戰房」的 9×9 步步為營策略棋盤。
- **誰在什麼情境下最受益**：
  1. 想用手機／筆電隨時練棋、研究開局陷阱與殘局算路的步步為營玩家（`#studyDialog` 猜著＋`#evalBtn` 精確步數提示）。
  2. 實體桌遊不在身邊時，兩位朋友用手機掃 `#pvpQrBox` 或輸 4 碼房號 10 秒開戰的零帳號輕度社群場景。
- **重疊／模糊處**：首屏視覺焦點完全與對弈功能平鋪，沒有明確凸顯「電腦評估可幫你算到無牆精確剩幾步」與「零伺服器 4 碼對戰」這兩張王牌；且 `classics.js` 的 `localized()` 預設 fallback 寫成 `obj['zh-TW']` 而非 `obj.en`，14 個非中日英韓語系玩家點進名局會整片看到繁體中文，反而稀釋了 18 語系賣點。

### ② 操作方式與介面配置合理、最佳化了嗎？
動線大方向（上盤面、右狀態→控制→棋譜）合理，但實際操作有 **4 個顯著扣分坑**：
1. **放牆熱區太窄＋線段死區（致命手感問題）**：`app.js` 僅在 8×8 交叉點放了 `22×22`（`480×480` viewBox）的透明 `hit` 矩形。換算到 `390×844` 手機寬度（棋盤內框約 350px），每個放牆熱區只有 **16×16 CSS px**（遠低於 44×44px），且兩格之間的溝槽線段完全沒有事件監聽——玩家直覺點「兩個格子中間的橫線」想放橫牆，會完全沒反應，非得精準點中十字路口不可。
2. **版面抖動（Layout Shift）**：
   - 手機觸控點出 `#pendingWallBar` 時，它插在 `#boardWrap` 正常文流內（`margin-top: 8px`），導致盤面框突然往下長高 ~56px，把 `#bottomPlayerStrip` 與 `#playBar` 整排推下去。
   - 點擊 `#evalBtn` 展開 `#evalPanel` 時，因為 `#evalPanel` 位在 `#playBar` 上方，整個 `#playBar`（包含 `#evalBtn` 本人）會瞬間向下掉 ~85px，想開關比較局面時會直接按空。
3. **危險鍵零防呆**：`#newGameBtn` 在 `#playBar` 第三排用 `.primary-outline` 顯眼標示，按下立即呼叫 `startNewGame()` 清空 `history` 並寫入 `localStorage`。對弈 30 手誤觸一次就整局蒸發，既沒確認也沒「還原上一局」暫存。
4. **權限／狀態小漏洞**：`app.js` 定義了 `canUseEvalNow()` 卻從未被呼叫，導致本地雙人模式若設定「僅先手開電腦輔助 (`assist === 'red'`)」，後手方依然能直接按 `#evalBtn`；且當玩家剩餘擋板歸零（`wallsLeft === 0`）時，`#wallOrientBtn` 仍維持可按狀態沒有 disabled 提示。

### ③ KISS 了嗎？最簡了嗎？
**還不夠減法，主頁違反 80/20 原則**。靜態快篩顯示主頁面與彈窗合計多達 68 顆按鈕，光首屏可視區域除了棋盤外就擺了 **18 個可互動控件**：
- `.topbar`：`#levelSelect`、`#language`、`#quickShareBtn`、`#help`（4 個）——手機 390px 下因為 `#language`（`min-width: 6.5rem`）撐寬，`.top-controls` 被迫折成第二行，直接吃掉寶貴首屏高度，使 `#moveLog` 掉出摺疊線外。
- `#playBar`：3×3 共 9 顆（`#undoBtn`、`#redoBtn`、`#swapBtn`、`#evalBtn`、`#evalStrengthSelect`、`#wallOrientBtn`、`#newGameBtn`、`#modeMenuBtn`、`#themeBtn`）。
- `.move-log-head`：硬塞了 `#openIoBtn`（存讀譜）、`#openStudyBtn`（名局打譜）、`#openSetupBtn`（擺殘局）3 顆 `.mini-pill`——**這三顆跟 `#modeDialog` 裡的卡片 100% 重複**！
- **該收進低頻區（`#modeDialog` 或 `#helpDialog`）的控件**：
  - `#themeBtn`（木紋／護眼綠）、`#language`（18 語系）屬「設一次就不再動」的個人偏好，不該常駐首屏搶位。
  - `#evalStrengthSelect`（快速／深度）在 `#evalOn === false` 時完全沒存在感，應收進 `#evalPanel` 標題列右側或等開啟評估後才顯示。
  - `.move-log-tools` 3 顆重複捷徑拿掉（頂多保留 1 顆最常用，或統一從 `#modeMenuBtn` 進入），讓棋譜頭回歸純淨。
- **去工程師腔**：`#statusMeta` 的 `#0/0` 對一般棋友太程式化，改成 `第 0 / 0 手`（或 `0 / 0 步`）更直覺；`#wallOrientBtn` 文案 `橫牆`／`直牆` 簡潔，但英文 `Horiz wall` 偏技術縮寫，改 `Horizontal` / `Vertical`（或圖示＋`橫向牆`）更自然。

### ④ 有達到預期的目標嗎？
**技術與憲法交付度幾乎滿分（95%+），唯獨互動細節與多語細節有最後一哩落差**：
- `README.md` 與 `docs/HANDOFF.md` 宣稱的 6 段校準 AI、18 語系、`offline.html` 單檔、P2P 4 碼開房＋8 人觀戰、QFEN 存讀、猜著打譜全部實實在在存在，且經 `audit-engine.mjs`（83,271 步差分）、`audit-mutation.mjs`（12/12）驗證，不是空殼。
- 實際程式落差僅在前述幾處邊角：
  1. `classics.js` 非中日英韓 14 語系 fallback 到繁中而非英文。
  2. `setupCopyLinkBtn` 與 `pvpCopyRoomLinkBtn` 直接用 `new URL(location.href)` 而未走 `getCleanShareUrl()`，在離線 `file://` 或區網預覽時會複製出無效分享連結。
  3. 雙人電腦輔助 `canUseEvalNow()` 未接上本地模式按鍵防護。

### ⑤ 有更好的做法嗎？
跳脫現狀的三個結構升級方向：
1. **溝槽十字＋線段一體熱區（SVG Wall Hit Geometry）**：不要只在 8×8 交叉點畫 `22×22` 方塊；改為在每條可放牆方向（或針對 8×8 交叉點延伸 44×18 膠囊／十字區）提供隱形點擊目標，讓玩家無論點「交叉點」或「兩格之間牆段中點」都能吸附到最接近的合法牆位，徹底消滅死區。
2. **無抖動覆蓋式確認條＋評估置底**：觸控 `#pendingWallBar` 改以底部浮層或預留固定高度槽位呈現（不撐高 `#boardWrap`）；`#evalPanel` 移到 `#playBar` 下方（或與 `.status-bar` 整合成固定高度資訊條），保證點擊 `#evalBtn` 時按鈕本身絕不往下逃跑。
3. **終點視覺導引強化**：目前 `r===0` / `r===8` 只有 `1.5px` 的微弱半透明框，換手或剛開始玩很容易忘記誰要往哪邊走；在棋盤上下緣（隨 `flipped` 同步）加上極簡的方向箭頭／底線微光，1 秒看懂目標。

---

## 3. 六大評審犀利點評

- 🎨 **美學與視覺總監**：整體色票與 SVG 棋盤非常有實體木棋桌的溫潤克制感，但 `[data-theme="green"]` 裡先手棋子已變成米白 `--pawn-w: #f4e9d8`，`#evalBarFill` 卻還寫死 `#c0392b` 紅條，視覺語意直接打架；另外請把 `.move-log-head` 上面那排膠囊拿掉，別破壞右側欄的呼吸感。
- 🖐️ **互動與介面合理性審查員**：我最介意兩件事：第一，手機點「兩格之間的溝槽」竟然沒反應，必須點到 `16px` 的十字交叉點，這會讓新手誤以為 App 壞掉；第二，按 `#evalBtn` 瞬間自己往下跳 85px、按 `#newGameBtn` 瞬間零警告清盤，這兩處直接傷害對弈心流。
- ✂️ **80/20 減法極簡師**：`#openIoBtn`、`#openStudyBtn`、`#openSetupBtn` 在 `.move-log-head` 跟 `#modeDialog` 各出現一次，完全是害怕使用者找不到而做的冗餘複製；把 `#themeBtn` 收進 `#helpDialog` 或 `#modeDialog`、把 `#language` 收進設定／說明頁、把 `#evalStrengthSelect` 塞進 `#evalPanel` 裡，主畫面馬上少掉一半雜訊。
- 🚀 **病毒傳播與分享顧問**：頂部獨立分享鍵＋QR＋終局 `#resultShareBtn` 節奏很漂亮，但 `setupCopyLinkBtn` 和 `pvpCopyRoomLinkBtn` 忘了走 `getCleanShareUrl()`，離線檔開啟時會分享出 `file:///` 連結；另外終局分享若能順手帶一句「我在第 18 手險勝 Lv.4（剩 2 牆）」，社群轉貼率會比單純網址高一截。
- 😈 **魔鬼代言人**：你花那麼大力氣做了 `canUseEvalNow()` 防止單方偷看提示，結果忘記把它綁在 `local` 模式的 `#evalBtn` 上；加上 `newGameBtn` 一按直接把辛苦下的棋覆蓋進 `localStorage`，一旦誤觸連 `Undo` 都救不回來——這種防呆缺口比少一個功能更致命。
- 🎯 **領域／目標族群專家**：Quoridor 最核心的樂趣是「最後幾片牆的算路」與「堵路封鎖感」，你們在 AI 跟 `evalExactWin` 做到了棋手級水準！若觸發 `errBlocksPath`（封死路徑）時不只跳文字 Toast，還能順便閃紅顯示被封死的那顆棋子，並把各自目標底線標清楚，教學與對局爽感會直接翻倍。

> **⚡ 評審團觀點衝突處**：
> - **✂️ 減法極簡師**主張把 `.move-log-tools` 的 3 顆捷徑全砍、只留 `#modeMenuBtn` 統一入口，並把 `#language` 移出頂欄；但 **🎯 領域專家** 認為重度棋友高頻切換「打譜 / 擺殘局」，從棋譜區一鍵進殘局很順手，建議折衷「僅保留 1 顆『貼上／匯出』或把 `#modeMenuBtn` 移至棋盤控制第一層，並砍掉重複的 `#openStudyBtn`／`#openSetupBtn` 與頂欄 `#language` 折行」。

---

## 4. 🏆 Top 3 最該改的高槓桿升級建議

1. **【投入小 × 爽度極高】放大放牆觸控熱區＋消滅版面抖動**
   - **位置與元素**：`app.js` `renderBoard()` 的 `hit` rect、`#pendingWallBar`、`#evalPanel`、`#playBar`。
   - **怎麼改**：
     1. 除 8×8 交叉點外，把溝槽橫／直兩側延伸線段都納入透明點擊／懸停目標（或將交叉點判定擴大至鄰近溝槽中段自動吸附），讓手機單指點牆段也能一次精準預覽。
     2. 將 `#pendingWallBar` 改為在 `#boardWrap` 底部固定佔位或半透明浮動條（不再撐開 `#boardWrap` 高度），並將 `#evalPanel` 移到 `#playBar` 下方，確保按 `#evalBtn` 與放牆確認時整個控制列紋絲不動。

2. **【投入小 × 爽度高】主頁 80/20 瘦身：砍重複按鈕、收低頻設定、加新局防誤觸**
   - **位置與元素**：`.topbar`（`#language`）、`#playBar`（`#evalStrengthSelect`、`#themeBtn`、`#newGameBtn`）、`.move-log-head`（`.move-log-tools`）。
   - **怎麼改**：
     1. 移除 `.move-log-tools` 與 `#modeDialog` 重複的 3 顆小按鈕（`#openIoBtn`、`#openStudyBtn`、`#openSetupBtn`），或僅留 1 顆高頻動作；把 `#evalStrengthSelect` 移入 `#evalPanel` 標題旁；把 `#themeBtn` 與 `#language` 收進設定／`#helpDialog` 頂部，讓手機 390px 頂欄縮回單行、棋譜直接露在首屏內。
     2. `#newGameBtn` 卸下 `.primary-outline` 降調視覺重量，當盤面已有走步（`state.history.length > 0 && !cur.winner`）時改為「兩段輕確認」（點一次變 `確定開新局？` 3 秒自動復原，或保留上局快取可供「復原剛才的棋局」）。

3. **【投入極小 × 品質補漏】修齊 4 個靜默細節 Bug（主題色一致、語系 fallback、分享網址淨化、輔助權限）**
   - **位置與元素**：`style.css` `.eval-bar-fill`、`classics.js` `localized()`、`app.js` `setupCopyLinkBtn`／`pvpCopyRoomLinkBtn`／`updateControlsUI`。
   - **怎麼改**：
     1. `.eval-bar-fill` 的 `background` 改用 `var(--pawn-w)`（並為深色軌道配對比邊線），讓護眼綠主題的勝率條與米白棋子一致。
     2. `classics.js` 的 `localized()` fallback 順序改為 `obj[lang] || obj.en || obj['zh-TW']`，避免歐美與東南亞語系看到繁體中文。
     3. `setupCopyLinkBtn`、`startPvpHost` 產 QR 與 `pvpCopyRoomLinkBtn` 改呼叫 `getCleanShareUrl()` 邏輯（`file://`/`localhost` 自動對應 `CANONICAL_URL`）。
     4. 將 `canUseEvalNow()` 接到 `updateControlsUI()` 的 `evalBtn.disabled` 與點擊守衛上，並於 `wallsLeft === 0` 時禁用 `#wallOrientBtn`。

---

## 5. 💎 最值得保留、千萬別改壞的原亮點

1. **高水準且經完整驗證的純 JS 引擎（`engine.js` + `ai.js`）**：靜態緩衝零 GC BFS、關鍵切點剪枝、Zobrist TT、無牆賽跑精確步數結算、`opponentLevel` 勝率模型與 L1–L6 嚴格單調校準（P95 延遲 ≤ 350ms），是本案最強護城河。
2. **完整的專業對弈與學習閉環**：名局打譜支援「猜著（`#studyGuessCheck`）＋從此接手（`#studyPlayFromHereBtn`）＋一鍵回原打譜（`#backToStudyBtn`）」，搭配 4 碼 P2P 開房、QR 掃碼加入與最多 8 人唯讀觀戰，結構非常紮實。
3. **無障礙與穩健性工程底線**：`localStorage` `schemaVersion` 遷移＋損毀 JSON 自救、`#runtimeErrorBanner`、1.8s 不擠動版面 Toast、`prefers-reduced-motion` 與全部 18 語系覆蓋完整。

---

## 6. 📋 給開發窗口的討論起手式（精準改版指令）

> 請針對 `quoridor` 執行一輪「手感與 80/20 介面打磨（目標 `v003`）」，**絕對不動 `engine.js`、`ai.js` 與核心棋規／AI 校準邏輯**，只聚焦於介面收斂、放牆觸控與 4 處細節修復：
> 1. **放牆熱區與零抖動**：在 `app.js` `renderBoard()` 讓兩格之間的溝槽線段也能觸發／吸附至最近 8×8 交叉點（消滅 16px 點不中死區）；將 `#pendingWallBar` 改為固定預留槽或浮層不撐開 `#boardWrap`，並把 `#evalPanel` 移至 `#playBar` 下方避免按鈕跳動。
> 2. **主頁 80/20 減法與防誤觸**：移除 `.move-log-head` 與 `#modeDialog` 重複的 `#openIoBtn`/`#openStudyBtn`/`#openSetupBtn`，將 `#evalStrengthSelect` 移入 `#evalPanel`，把 `#themeBtn` 與 `#language` 收進設定／`#helpDialog` 讓手機 390px `.topbar` 維持單行；`#newGameBtn` 對進行中棋局改為「點兩下或 Toast 復原」防誤刪，並於 `wallsLeft === 0` 時禁用 `#wallOrientBtn`。
> 3. **四處細節補漏**：`style.css` `.eval-bar-fill` 改吃 `var(--pawn-w)`；`classics.js` `localized()` 改為優先 fallback `obj.en`；`setupCopyLinkBtn`／`pvpCopyRoomLinkBtn`／P2P QR 改用 `CANONICAL_URL` 淨化邏輯；`updateControlsUI()` 接上 `canUseEvalNow()` 並在 `boardSvg` 加上起終點微光方向提示。改完後跑完 `verify.mjs` 與 `smoke.mjs` 確認 390×844 與 1280×800 零溢出、零抖動。
