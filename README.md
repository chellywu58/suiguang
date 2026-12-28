# 碎光

兩人回合制的彩繪玻璃魔法對決。不用帳號、不用安裝，開房間把連結傳給朋友就能玩。

- **光之旅**：六十關的闖關地圖，有收集、灰塵、冰封、石塊和影子
- **七夜故事**：一個人對電腦
- **同桌對決**：兩個人用同一台裝置
- **線上房間**：兩個人的瀏覽器直接連線（WebRTC），關掉重開可以接回原本的對局
- **連結接力**：不用同時在線上，輪流傳連結

## 檔案

純靜態網頁，沒有伺服器。線上房間用 [PeerJS](https://peerjs.com) 的免費公用服務配對。
`app.js`、`net.js`、`index.html` 由 `tools/build.py` 產生，連線程式的原始檔是 `tools/net-p2p.src.js`。

## 授權

- 音樂：Kevin MacLeod（incompetech.com），CC BY 4.0，曲名列在遊戲的「玩法」裡
- 鐘聲：Mxsmanic，CC0
- PeerJS：MIT
