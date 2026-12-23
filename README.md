# 石門國小 2026 聖誕節成果網站

「三天，一個聖誕」：2026 年 12 月 21 日到 23 日，石門國小全校分三個早上一起過聖誕，影片、短片和 83 張照片都收在這裡

## 資料夾
- `site/`：可以直接上線的網站，全部是靜態檔案
- `src/`：程式原始檔（`tree.js` 聖誕樹、`snow.js` 積雪標題、`sound.js` 背景音樂與鈴鐺、`share.js` 傳到 LINE 的文字和網址、`data.js` 影片與曲目時間、`photos.json` 照片說明）
- `工具/`：打包、本機預覽、做照片、做三天同步舞、做分享圖

## 常用
- 改文字：`site/index.html`；改歌曲時間：`src/data.js`，改完要打包
- 打包：`node 工具/打包.cjs`，如果提醒有新字，先跑 `node 工具/做字型.cjs` 再打包一次
- 本機預覽：`node 工具/伺服器.cjs`，打開 http://127.0.0.1:24120/
- 拿掉一張照片：從 `src/photos.json` 刪掉那一筆、刪掉 `site/photo/` 裡同編號的檔案，跑 `node 工具/做縮影.cjs`，再打包
- 手機的「精選」照片：`src/photos.json` 裡 `tree` 有數字的那些，也就是掛在聖誕樹上的照片
- 直接打開某一天：網址後面加 `?day=1`、`?day=2`、`?day=3`

## 聲音
背景音樂和鈴鐺都是真實錄音，適用 [Pixabay Content License](https://pixabay.com/service/license-summary/)，只作為這個網站的一部分使用，請不要單獨取出散布
- 背景音樂依序輪播：BombinSound〈[Happy Santa](https://pixabay.com/music/christmas-happy-santa-santax27s-prank-644048/)〉、BombinSound〈[Jazzy Holiday Mood](https://pixabay.com/music/christmas-jazzy-holiday-mood-christmas-swing-644581/)〉、VibeHorn〈[Christmas Children Background](https://pixabay.com/music/christmas-christmas-children-background-640615/)〉
- 八顆鈴鐺：freesound_community〈[Toy Glockenspiel](https://pixabay.com/sound-effects/film-special-effects-toy-glockenspiel-69436/)〉，每個音都修準過
- 換順序或換歌：改 `src/sound.js` 第一行的 `BGM`，原始檔放 `素材/`（不進 GitHub），用 `node 工具/做聲音.cjs` 調好音量，再打包

## 注意
- 首頁設了 `noindex`，請搜尋引擎不要收錄，拿到連結的人照樣看得到；單張孩子的照片不做分享按鈕
- 照片全部是「三天大精華」影片裡公開過的，網站和程式不寫老師、學生的姓名
- 第一天、第二天完整版在 YouTube 關閉了嵌入，所以完整版一律另開 YouTube 播放
- 歌曲權利屬於原作者與原唱，影片為校園活動紀錄
- 3D 使用 three.js（MIT），字型使用 Google Fonts 的 Chiron GoRound TC 與 Iansui（SIL OFL，授權全文在 `site/fonts/`），`site/fonts/` 裡只留這個網站用得到的字
