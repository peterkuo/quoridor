# Quoridor（步步為營）專案指南

- 遵循 `C:\projects\webApp\webapp-kit\AGENTS.md` 與 `docs/TWO-PLAYER-GAME-SPEC.md`（二人對戰棋類憲法 9 項全實作）。
- **產品定位**：單一輕量純 JS 版（MIT，不出 `quoridor-master`），採靜態緩衝高速 BFS＋關鍵切點剪枝＋Zobrist TT＋確定性 PVS Alpha-Beta＋無牆殘局精確算透。
- **本機操作與驗證指令**：
  - 產生圖示：`node tools/icons.mjs`
  - 建置離線單檔：`node tools/offline.mjs`
  - 規範驗證：`node --test tools/verify.mjs`
  - 引擎差分／不變量／戰術回歸：`node tools/audit-engine.mjs`
  - 定向突變測試：`node tools/audit-mutation.mjs`
  - P2P 故障注入：`node tools/audit-pvp.mjs`
  - L1–L6 分級校準：`node tools/calibrate-levels.mjs`
  - 區網預覽：`node tools/preview.mjs 4182 --lan 192.168.1.25`
- **專案例外**：
  - `tools/history.mjs` 比照 `xiangqi` 排除零依賴 WebRTC `pvp.js` 區塊以通過離線封存檢查。
