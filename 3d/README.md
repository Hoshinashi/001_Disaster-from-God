# 天災降臨 3D（所多瑪）

所多瑪模式的 3D 版，玩法、計分、救援規則與 2D 版相同。2D 版是根目錄的 `index.html`（含現代城市），兩邊的主選單都有按鈕可以互相切換。

## 怎麼玩

下載 `3d/index.html`，用瀏覽器打開就能玩，不需要安裝任何東西。放上 GitHub Pages 後，網址是 `https://hoshinashi.github.io/001_Disaster-from-God/3d/`。

- **限時審判**：從日出、正午、黃昏到入夜，共 90 秒。上方的日晷就是倒數計時
- **人口爆炸**：日夜不斷輪替，城裡超過 150 個人車就輸，比誰撐得久
- 固定 52 度俯視、固定直向。手機轉橫時，遊戲會自己反方向轉回來（iPhone 的瀏覽器不開放網頁鎖定旋轉）；電腦和平板橫放時，是置中的直式畫面
- 暫停選單的「顯示流暢度」：每秒張數、最低張數、目前畫質、手機處理器每格花的時間。運算超過 10 毫秒代表處理器太忙，否則瓶頸在顯示卡

## 檔案

| 位置 | 內容 |
|---|---|
| `index.html` | 遊戲成品（由 `build-game.js` 產生，不要直接改） |
| `src/game.js` | 遊戲規則與城市配置。想調整難度，改最上面的「設定值」 |
| `src/engine.js` | 3D 畫面：日夜光影、特效、自動調整畫質 |
| `src/ui.js`、`src/game.html` | 選單、分數列、新手教學、固定直向 |
| `pack.js` | 打包模型：刪掉看不出來的三角形、另外產生畫影子用的精簡版、壓縮 |
| `src/audio.js` | 音效與背景音樂（即時合成） |
| `blender/` | 建模程式：用 Blender 的 Python 模組產生模型並烘焙材質 |
| `game/` | 產生的模型（`.glb`）與貼圖（`_col` 顏色、`_nrm` 凹凸、`_orm` 染色區／粗糙度／金屬感、`_ngt` 夜晚火光） |

## 重新產生

```bash
npm i three@0.186.1 esbuild meshoptimizer && node 3d/build-game.js
```

改了模型才需要這一步（以房子為例）：

```bash
pip install bpy==5.3.1 pillow && cd 3d/blender && GAME=1 python house.py
```
