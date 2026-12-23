# 石門國小 2026 聖誕節成果網站

「三天，一個聖誕」：2026 年 12 月 21 日到 23 日，石門國小全校分三個早上一起過聖誕，影片、短片和 83 張照片都收在這裡

## 資料夾
- `site/`：可以直接上線的網站，全部是靜態檔案
- `src/`：程式原始檔（`tree.js` 聖誕樹、`snow.js` 積雪標題、`sound.js` 背景音樂與鈴鐺、`share.js` 傳到 LINE 的文字和網址、`update.js` 更新通知、`data.js` 影片與曲目時間、`photos.json` 照片說明）
- `工具/`：打包、本機預覽、做照片、做三天同步舞、做分享圖

## 常用
- 改文字：`site/index.html`；改歌曲時間：`src/data.js`，改完要打包
- 打包：`node 工具/打包.cjs`，如果提醒有新字，先跑 `node 工具/做字型.cjs` 再打包一次
- 本機預覽：`node 工具/伺服器.cjs`，打開 http://127.0.0.1:24120/
- 拿掉一張照片：從 `src/photos.json` 刪掉那一筆、刪掉 `site/photo/` 裡同編號的檔案，跑 `node 工具/做縮影.cjs`，再打包
- 手機的「精選」照片：`src/photos.json` 裡 `tree` 有數字的那些，也就是掛在聖誕樹上的照片
- 直接打開某一天：網址後面加 `?day=1`、`?day=2`、`?day=3`

## 換新版本
1. 改完內容後，在 `site/version.json` 把 `version` 加一號，`note` 寫這次改了什麼，這句話會出現在訪客看到的「網站更新了」通知裡
2. 跑 `node 工具/打包.cjs`，它會自動換好建置號和每個檔案的 `?v=`，再推上 GitHub
3. 忘了跑也沒關係，部署時會再檢查一次，內容有變就會換號，內容沒變就不動，不會害訪客一直看到通知

- 通知的樣子：網址後面加 `?swdemo=1` 就能預覽，電腦本機也可以看
- 訪客按了「重新整理」才會換新版，正在看大圖或看影片時先不跳，按「晚點再說」同一版就不再提醒
- `site/sw.js` 只留網頁、樣式、程式和字型，不留照片、影片和聲音，照片拿掉後不會還存在別人的手機裡，也不會動到 cagoooo.github.io 底下其他網站的東西
- 用 `git revert` 退回舊版後，一定要再跑一次打包並推上去，訪客才會收到通知

## 圖示和分享圖
- 三層樹由下往上是第一、二、三天的顏色，加起來就是「三天，一個聖誕」
- 重做：先開本機預覽，再跑 `node 工具/做分享圖與圖示.cjs`，最後打包，`og.jpg` 的網址會自動換，LINE 和 Facebook 才會重新抓圖
- 分享圖正面固定選大合照的角度，不放單一孩子的特寫

## 聲音
背景音樂和鈴鐺都是真實錄音，適用 [Pixabay Content License](https://pixabay.com/service/license-summary/)，只作為這個網站的一部分使用，請不要單獨取出散布
- 背景音樂依序輪播：BombinSound〈[Happy Santa](https://pixabay.com/music/christmas-happy-santa-santax27s-prank-644048/)〉、BombinSound〈[Jazzy Holiday Mood](https://pixabay.com/music/christmas-jazzy-holiday-mood-christmas-swing-644581/)〉、VibeHorn〈[Christmas Children Background](https://pixabay.com/music/christmas-christmas-children-background-640615/)〉
- 八顆鈴鐺：freesound_community〈[Toy Glockenspiel](https://pixabay.com/sound-effects/film-special-effects-toy-glockenspiel-69436/)〉，每個音都修準過
- 換順序或換歌：改 `src/sound.js` 第一行的 `BGM`，原始檔放 `素材/`（不進 GitHub），用 `node 工具/做聲音.cjs` 調好音量，再打包

## 注意
- 標題的積雪（`src/snow.js`）要先畫在一般畫布（`willReadFrequently`）再貼上去，不能每一格直接用顯示卡畫，不然停在首頁 40 秒會多佔 1 GB 以上的記憶體
- 首頁設了 `noindex`，請搜尋引擎不要收錄，拿到連結的人照樣看得到；單張孩子的照片不做分享按鈕
- 照片全部是「三天大精華」影片裡公開過的，網站和程式不寫老師、學生的姓名
- 第一天、第二天完整版在 YouTube 關閉了嵌入，所以完整版一律另開 YouTube 播放
- 歌曲權利屬於原作者與原唱，影片為校園活動紀錄
- 3D 使用 three.js（MIT），字型使用 Google Fonts 的 Chiron GoRound TC 與 Iansui（SIL OFL，授權全文在 `site/fonts/`），`site/fonts/` 裡只留這個網站用得到的字
