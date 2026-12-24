# Quoridor（步步為營）

**線上直接遊玩**：https://peterkuo.github.io/quoridor/

一款可完全離線遊玩的 9×9 雙人策略迷宮棋（Quoridor）Web App，內建經單調校準的 Lv.1–Lv.6 六段 AI、名局打譜、擺殘局、文字棋譜／QFEN 存讀、獨立 QR 分享，以及零伺服器 WebRTC P2P 線上開房與觀戰。

## 特色
- **完整步步為營規則**：9×9 棋盤、每人 10 片長 2 格擋板、面對面直跳與背後有牆／邊界斜跳、即時 BFS 路徑合法性防呆（嚴禁完全封死任一方）。
- **桌機與手機皆順手**：桌機支援滑鼠懸停綠／紅預覽＋按 `R` 鍵或右鍵旋轉；手機支援兩段式點擊預覽確認防誤放。
- **頂尖純 JS AI 與精準評估**：雙向最短路徑差＋關鍵切點候選牆剪枝＋Zobrist 置換表＋確定性 PVS Alpha-Beta＋無牆純賽跑精確算透；「◎ 評估」依對手難度呈現預期勝率。
- **憲法 9 項全齊備**：名局打譜（含猜著／接手／回打譜）、擺殘局、存／讀棋譜（含手動貼上還原）、雙人電腦輔助（含線上同意制）、獨立分享與 QR Code、P2P 4 碼開房＋最多 8 人唯讀觀戰。

## 本機開發與驗收
```powershell
node tools/offline.mjs
node --test tools/verify.mjs
node tools/audit-engine.mjs
node tools/audit-mutation.mjs
node tools/audit-pvp.mjs
node tools/calibrate-levels.mjs
node tools/preview.mjs 4182 --lan 192.168.1.25
```

MIT License · by TaiOne
