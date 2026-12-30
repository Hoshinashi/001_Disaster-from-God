# 所多瑪 3D 版（製作中）

目前是「風格確認」階段：先做幾個模型樣品，確定風格後才會改建整個遊戲。原本的 2D 遊戲（根目錄的 `index.html`）沒有更動。

## 怎麼看樣品

下載 `3d/preview.html`，用瀏覽器打開就能看，不需要安裝任何東西。

- 下方選單切換物件；拖曳旋轉、滾輪或雙指縮放
- 右上角可以切換鏡頭角度（45°／52°／60°）、人物比例（Q 版／寫實）、時段（黃昏／正午／夜晚）

## 檔案

| 位置 | 內容 |
|---|---|
| `preview.html` | 樣品展示頁（由 `build.js` 產生，不要直接改） |
| `blender/` | 建模程式：用 Blender 的 Python 模組產生模型並烘焙材質 |
| `models/` | 產生的模型（`.glb`）與貼圖（`_col` 顏色、`_nrm` 凹凸、`_orm` 陰影／粗糙度／金屬感）；`.lod.glb` 是遊戲用的輕量版 |
| `src/kit.js` | 載入模型、燈光、火焰、水面、地面、走路動作（正式遊戲會共用） |
| `src/preview.*` | 展示頁 |

## 重新產生

```bash
pip install bpy==5.3.1 pillow
```

```bash
cd 3d/blender && python house.py && python people.py rich_man q
```

```bash
npm i three@0.186.1 esbuild && node 3d/build.js
```
