# -*- coding: utf-8 -*-
"""三天的〈青蘋果樂園〉切同一段 24 拍並排，做成首頁循環短片（寬版左右並排、窄版上下並排），沒有聲音"""
import sys, subprocess as sp; from pathlib import Path
根 = Path(__file__).resolve().parents[2]; 站 = Path(__file__).resolve().parents[1]; sys.path.insert(0, str(根/'三天大精華/製作')); import 素材
拍0 = {1: 2397.92, 2: 2481.41, 3: 2566.0}; 起, 長 = 40.0, 24*.4804; 中 = {1: .47, 2: .385, 3: .505}
入 = []; 
for d in (1, 2, 3): f, s, _ = 素材.找(d, 'S', 拍0[d]+起, 長+.2); 入 += ['-ss', f'{s:.3f}', '-t', f'{長+.2:.3f}', '-i', f]
色 = 'eq=contrast=1.05:saturation=1.10:gamma=1.03'
def 出(名, 每格, 排, 高, 頂, q, 掩):
    w, h = 每格; L = []
    for i, d in enumerate((1, 2, 3)):
        cw = f'ih*{高}*{w}/{h}'; x = f'max(0\\,min(iw-{cw}\\,iw*{中[d] if 排 == "h" else .5}-{cw}/2))'
        L.append(f"[{i}:v]crop='{cw}':'ih*{高}':'{x}':'ih*{頂}',scale={w}:{h}:flags=lanczos,{色},fps=30000/1001,setsar=1[v{i}]")
    fc = ';'.join(L)+f';[v0][v1][v2]{排}stack=3,trim=0:{長:.3f},setpts=PTS-STARTPTS,hqdn3d=3:2:5:5,format=yuv420p[o]'
    o = 站/'site/img'/名; sp.run(['ffmpeg', '-y', '-v', 'error', *入, '-filter_complex', fc, '-map', '[o]', '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', str(q), '-profile:v', 'high', '-bf', '3', '-g', '90', '-movflags', '+faststart', str(o)], check=True, stdin=sp.DEVNULL)
    sp.run(['ffmpeg', '-y', '-v', 'error', '-ss', '1.9', '-i', str(o), '-frames:v', '1', '-c:v', 'libwebp', '-quality', '78', str(o.with_suffix('.webp'))], check=True, stdin=sp.DEVNULL); print(名, round(o.stat().st_size/1e6, 2), 'MB', round(o.stat().st_size*8/長/1e6, 2), 'Mbps')
if len(sys.argv) > 1 and sys.argv[1] == '窄': 出('dance-tall.mp4', (840, 400), 'v', .72, .28, 30, 0)
else: 出('dance-wide.mp4', (640, 720), 'h', .64, .36, 30, 0)
