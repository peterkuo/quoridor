# Quoridor（步步為營）專案知識庫

> 最後更新：2026-12-25
> 跨棋種共通規範見 `C:\projects\webApp\webapp-kit\docs\KNOWLEDGE-TWO-PLAYER.md`，本檔僅記錄 `quoridor` 專屬知識。

## 🏛️ 第一層：本專案底線
1. **單一輕量純 JS 版（MIT）**：以靜態緩衝 BFS＋關鍵切點候選牆剪枝＋Zobrist TT＋確定性 PVS＋無牆精確算透達高段棋力，不另拆 `quoridor-master`。
2. **嚴格 BFS 合法性與手機防誤放**：所有放牆（對弈、擺殘局、QFEN 匯入）皆經 BFS 確保雙方可達終點；觸控裝置採兩段式預覽確認，避免誤耗 10 片擋板。

## ⭐ 第二層：核心技術決策與解坑
- **葉節點前一層必須展開對手關鍵牆 (`leafWalls`)**：若 `depth === 1` 完全不展開放牆，會導致 `depth: 2`（L4）低估對手放牆反擊而產生視野倒掛（輸給 `depth: 1` 的 L3）。開啟 `leafWalls`（L4=3、L5=4、L6=6）並搭配 `evalMode: 'basic'` (L1–L4) vs `'full'` (L5–L6) 後，L1–L6 單調階梯立刻鎖在 70%–80% 全綠燈。
- **無牆純賽跑精確算透**：加入距離下界剪枝（兩人曼哈頓距離 > 2 且步差 ≥ 2 時直接數學精確結算）＋ TT，可在毫秒級算透深層無牆賽跑並於 UI 明確標示剩餘步數。
- **標準記譜**：格位 `a1–i9`（先手 `e1→9排`、後手 `e9→1排`），擋板以左下格命名的 `a1h–h8h` / `a1v–h8v`，QFEN 格式為 `<wSq> <bSq> <wWalls> <bWalls> h:<list|-> v:<list|-> <turn>`。
- **E2E 實測解坑**：`versions.js` 要求 `#versions` 內必含 `#activeVersion`、`#pastVersions`、`#versionNotice`、`#allVersions`；`qr.js` 匯出函式名須統一為 `QrEncode`。

## 📥 第三層：近期討論收件區
（2026-12-25 初始建置完成，待使用者試玩回饋）
