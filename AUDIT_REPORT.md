# Quoridor（步步為營）品質驗收報告 (`v001`)

- 日期：2026-12-25
- 版本：`v001`（單一輕量純 JS 版，MIT）
- 測試基準：9×9 棋盤、每人 10 片擋板、直跳／斜跳、BFS 封路防呆、頂尖純 JS 引擎＋L1–L6 單調校準

## 六道品質驗收總表

| 驗收關卡 | 工具／腳本 | 結果 | 關鍵量化證據 |
| --- | --- | --- | --- |
| 1. 獨立 Reference Model 差分測試 | `node tools/audit-engine.mjs` | **PASS** | 1,200 局、83,271 步、999,252 次放牆檢查（含 2,204 次 BFS 封路攔截、260 次斜跳），與獨立 Reference Model 100% 一致 |
| 2. Property-Based 不變量與對稱性 | `node tools/audit-engine.mjs` | **PASS** | 盤面守恆、make/undo 與 Zobrist Hash 嚴格對稱、終局鎖定、50 組隨機盤面左右鏡射同構、QFEN/棋譜往返無損 |
| 3. AI 棋力與戰術回歸測試 | `node tools/audit-engine.mjs` | **PASS** | 直走/直跳/斜跳一步必勝、一步必防、無牆純賽跑精確算透、`opponentLevel` 單調性且不掩飾強制必敗 |
| 4. 隔離環境定向 Mutation Testing | `node tools/audit-mutation.mjs` | **PASS** | **12/12 KILLED (100%)**（涵蓋 BFS 封路、交叉/重疊牆、直跳/斜跳、牆數守恆、終局判定、Zobrist、評估與殘局精確解） |
| 5. P2P 故障注入與協定測試 | `node tools/audit-pvp.mjs` | **PASS** | 房號過濾、無效房號保護、電腦輔助權限矩陣、重複/重放/畸形走步與篡改 QFEN 全數攔截 |
| 6. `webapp-kit` 驗證＋雙視窗實機 E2E | `node --test tools/verify.mjs` ＋ 實機瀏覽器 | **PASS** | `verify.mjs` **18/18 PASS**（18 語系、`offline.html`、SW、`QrEncode`）；桌機 `1280×800` 與手機 `390×844` **0 錯誤、0px 溢出、QR `<svg>` 180×180 實機渲染可見**，對弈/評估/打譜/擺殘局/貼上匯入/重整持久化全數過關 |

## AI L1–L6 單調分級校準 (`node tools/calibrate-levels.mjs`)

- **L3–L6 一步必勝／必防漏殺率**：`0%`（0 misses）
- **L4–L6 確定性**：`100%`（0 determinism fails）
- **相鄰級別對戰勝率**（目標 65%–92%，固定 Seed、10 組開局先後手互換共 20 局/組）：
  - `L2 vs L1`：**75.0%** (15/20) ✅
  - `L3 vs L2`：**80.0%** (16/20) ✅
  - `L4 vs L3`：**75.0%** (15/20) ✅
  - `L5 vs L4`：**70.0%** (14/20) ✅
  - `L6 vs L5`：**75.0%** (15/20) ✅
- **單步 P95 延遲**（目標 L1–L5 ≤ 400ms，L6 ≤ 1000ms）：
  - L1 `0.5ms` · L2 `0.4ms` · L3 `0.2ms` · L4 `0.8ms` · L5 `4.8ms` · L6 `347.7ms` ✅
