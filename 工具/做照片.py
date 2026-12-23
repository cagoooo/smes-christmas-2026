# -*- coding: utf-8 -*-
"""從三天原檔輸出網站照片：l＝大圖 1680、s＝縮圖 760、t＝樹上吊飾 512；同時寫出 src/photos.json
只收「三天大精華」影片裡已經公開過的照片，投影幕上的老師名字補成背景色"""
import sys, json, subprocess as sp; from pathlib import Path; from concurrent.futures import ThreadPoolExecutor
import numpy as np, cv2; from PIL import Image, ImageOps
根 = Path(__file__).resolve().parents[2]; 站 = Path(__file__).resolve().parents[1]; 定格 = 根/'三天大精華/製作/定格'
照片夾 = {1: 根/'三天大精華/主任手機_第一天', 2: 根/'三天大精華/主任手機_第二天', 3: 根/'第三天上午/原片_主任手機'}
時差 = {1: -29150.1, 2: -29069.6, 3: -29186.8}   # 手機拍照時間（當天秒數）＋時差＝完整版影片秒數
遮名 = {'21_081836': (.603, .556, .698, .600), '21_081828': (.592, .650, .688, .694), '21_082505': (.222, .722, .336, .768), '格2G2014.0': (.728, .648, .816, .694), '格1G1925.0': (.428, .464, .494, .496)}
# 名稱｜曲目｜一句話
清單 = '''
21_080338|開演前|老師們在台上調音，準備開場
21_080356|開演前|最小的孩子坐在最前面，等音樂開始
21_080413|開演前|老師陪著小朋友一起等
21_080423|開演前|台上在忙什麼呢
21_080524|開演前|國樂團和教師樂團就定位
格1G51.0|開演前|戴上聖誕帽，比一顆愛心
格1G112.0|開演前|鏡頭來了，先湊過來看
格1G129.0|開演前|哈囉，我們在這裡
格1G225.0|金蛇狂舞|等著上台的自治市男生
21_081051|金蛇狂舞|第一天的禮堂，坐滿幼兒園、一、二年級
格1G615.0|All I Want for Christmas Is You|聖誕老公公真的上台了
21_081828|十一份路走九遍|歌曲開始前，先說一段路名的故事
21_081836|十一份路走九遍|把忠孝東路，唱成學校旁邊的路
格1G844.5|十一份路走九遍|台下跟著打拍子
格1G898.0|十一份路走九遍|聽到熟悉的地名，笑了
21_082252|Never Gonna Give You Up|自治市男團排成一列
21_082505|我是誰我是誰我是誰|先問大家，你有沒有懷疑過自己
21_082833|我是誰我是誰我是誰|唱完，換掌聲
21_083012|blue|鍵盤和吉他，兩個人的歌
21_083015|blue|第三個聲音加進來
21_083244|Cupid|自治市女團出場
21_083302|Cupid|坐在第一排的位置最好
21_083308|Cupid|練了好久，就等這一刻
21_083313|Cupid|一個轉身，全場尖叫
21_083354|Cupid|一起往左
21_083358|Cupid|一起往右
格1G1925.0|我喜歡你|小主持人介紹下一首
格1G2100.3|我喜歡你|對著鏡頭比個耶
格1G2112.0|我喜歡你|頭靠頭，一起入鏡
21_084229|卡加布列島|來到小湖旁，手也要一起動
21_084237|卡加布列島|老師帶著唱，全場跟著比
格1G2532.0|青蘋果樂園|站起來，一起跳
21_084727|青蘋果樂園|老師們通通下來跳
21_084728|青蘋果樂園|笑到停不下來
22_080124|開演前|國樂團坐好了
22_080130|開演前|琵琶、揚琴、二胡和笛子
格2G141.0|金蛇狂舞|鼓手的眼神最認真
格2G249.0|金蛇狂舞|琵琶聲一出來，全場安靜
格2G291.0|金蛇狂舞|躲在門後偷看的老師
格2G411.0|All I Want for Christmas Is You|老師們一字排開大合唱
格2G690.5|十一份路走九遍|被鏡頭抓到，那就比個耶
格2G695.0|十一份路走九遍|台下的老師也戴上聖誕帽
格2G855.3|Never Gonna Give You Up|五、六年級把禮堂坐得滿滿
格2G909.3|Never Gonna Give You Up|跳完最後一拍，定格
格2G1107.0|我是誰我是誰我是誰|唱完歌的男團，換當觀眾
格2G1125.5|我是誰我是誰我是誰|聽得好專心
格2G1396.0|Cupid|第一個動作就很帥
格2G1756.0|我喜歡你|國語、台語、英語輪流唱
格2G1762.0|我喜歡你|鍵盤後面的條紋毛衣
格2G1798.0|我喜歡你|兩隻手都比耶
格2G1864.0|Heavy Rotation|這首歌第二天才開始跳
格2G2014.0|卡加布列島|手舉高，準備開始
格2G2375.3|That's What Friends Are For|送給朋友的歌
格2G2525.0|青蘋果樂園|老師先示範一次
格2P2606.0|青蘋果樂園|指向天空
格2P2608.0|青蘋果樂園|再指向你
格2G2639.0|青蘋果樂園|第二輪，全場一起
格3G201.0|金蛇狂舞|準備上台前，先揮揮手
格3G231.5|金蛇狂舞|四顆鼓，一個人打
格3G417.0|All I Want for Christmas Is You|三、四年級全場起立
格3G435.0|All I Want for Christmas Is You|老師帶著做動作
格3G447.0|All I Want for Christmas Is You|後台也跟著拍手
格3G465.0|All I Want for Christmas Is You|手舉起來
格3G501.0|All I Want for Christmas Is You|英文老師帶動唱
23_081956|Never Gonna Give You Up|小主持人報節目
23_082015|Never Gonna Give You Up|自治市男團，音樂請下
23_082021|Never Gonna Give You Up|老師忍不住也跳了起來
格3P884.0|Never Gonna Give You Up|門口的老師笑著打拍子
23_082147|Never Gonna Give You Up|結尾姿勢擺好了
格3G920.0|Never Gonna Give You Up|手舉高，謝謝大家
23_082408|我是誰我是誰我是誰|口琴聲一出來就認得
23_082757|blue|鍵盤、吉他和口琴
格3G1376.0|Cupid|抬腿，再轉圈
格3G1454.0|Cupid|手一起指向天空
格3G1563.0|夢的翅膀受了傷|揚琴同學和老師一起演奏
格3G1628.5|夢的翅膀受了傷|台下也會唱
23_083546|我喜歡你|樂團換上另一種節奏
格3G1922.0|Heavy Rotation|最後一場，跳得最整齊
格3P2190.0|卡加布列島|表演完的同學當起啦啦隊
格3P2579.0|青蘋果樂園|老師全員集合
格3P2641.0|青蘋果樂園|米奇毛衣今天最搶眼
格3P2670.0|青蘋果樂園|這一次，全場一起跳
格3P2738.0|青蘋果樂園|跳到最後一拍
'''.strip().splitlines()
樹上 = {1: '21_080423 格1G112.0 格1G129.0 21_081051 格1G615.0 21_082252 21_082833 21_083308 格1G2100.3 21_084229 格1G2532.0 21_084728'.split(),
       2: '22_080130 格2G141.0 格2G291.0 格2G909.3 格2G1396.0 格2G1756.0 格2G1798.0 格2G2014.0 格2G2375.3 格2P2606.0'.split(),
       3: '格3G201.0 格3G417.0 格3G501.0 23_082147 格3G1454.0 格3G1563.0 格3G1628.5 格3P2738.0'.split()}
def 做(列):
    k, (名, 曲, 句) = 列
    if 名.startswith('格'): 天, 秒, 檔 = int(名[1]), float(名[3:]), 定格/f'{名}.jpg'
    else: d, t = 名.split('_'); 天 = int(d)-20; 秒 = int(t[:2])*3600+int(t[2:4])*60+int(t[4:])+時差[天]; 檔 = 照片夾[天]/f'202612{d}_{t}.JPG'
    im = ImageOps.exif_transpose(Image.open(檔)).convert('RGB')          # 重新存檔，拍攝地點等隱藏資訊不會帶出來
    大 = im.copy(); 大.thumbnail((1680, 1680), Image.LANCZOS)
    if 名 in 遮名:
        a = np.asarray(大).copy(); h, w = a.shape[:2]; x0, y0, x1, y1 = 遮名[名]; m = np.zeros((h, w), np.uint8); m[int(y0*h):int(y1*h), int(x0*w):int(x1*w)] = 255; 大 = Image.fromarray(cv2.inpaint(a, m, 5, cv2.INPAINT_TELEA))
    i = f'd{天}-{k:02d}'; 大.save(站/f'site/photo/l/{i}.webp', quality=80, method=5)
    小 = 大.copy(); 小.thumbnail((760, 760), Image.LANCZOS); 小.save(站/f'site/photo/s/{i}.webp', quality=76, method=5)
    if 名 in 樹上[天]: 樹 = 大.copy(); 樹.thumbnail((512, 512), Image.LANCZOS); 樹.save(站/f'site/photo/t/{i}.webp', quality=80, method=5)
    return {'id': i, 'd': 天, 'w': 大.width, 'h': 大.height, 's': 曲, 'c': 句, 't': None if 秒 < 0 else max(0, round(秒-3)), 'tree': 樹上[天].index(名) if 名 in 樹上[天] else None}
if __name__ == '__main__':
    數 = {1: 0, 2: 0, 3: 0}; 列 = []
    for l in 清單: q = l.split('|'); 天 = int(q[0][1]) if q[0][0] == '格' else int(q[0][:2])-20; 數[天] += 1; 列.append((數[天], q))
    with ThreadPoolExecutor(6) as e: 出 = list(e.map(做, 列))
    assert sum(x['tree'] is not None for x in 出) == 30, '樹上的照片要 30 張'
    (站/'src/photos.json').write_text(json.dumps(出, ensure_ascii=False, separators=(',', ':')), encoding='utf-8'); print(len(出), 數, [x['t'] for x in 出 if x['t'] is None].__len__(), '張開演前')
