// 先開本機預覽（node 工具/伺服器.cjs），再執行：node 工具/做分享圖與圖示.cjs，做完要跑 node 工具/打包.cjs 換版本號
// 圖示的意思：三層樹各用一天的顏色（由下往上是第一、二、三天，和網站那棵樹一樣），加起來就是「三天，一個聖誕」
const { chromium } = require(process.env.PLAYWRIGHT || 'H:/Akai/node_modules/playwright'), fs = require('fs'), path = require('path'), site = path.resolve(__dirname, '../site')
const put = (f, b) => { fs.writeFileSync(path.join(site, f), b); console.log(f, (b.length / 1024).toFixed(0) + ' KB') }

// ---------- 圖示 ----------
const NIGHT = '<linearGradient id="n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1636"/><stop offset="1" stop-color="#2f3f86"/></linearGradient>', DAY = ['#1fa06f', '#4a7bff', '#f0404f']
const star = (cx, cy, r) => { let p = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .47 : r; p += (i ? 'L' : 'M') + (cx + Math.cos(a) * q).toFixed(1) + ' ' + (cy + Math.sin(a) * q).toFixed(1) } return `<path d="${p}Z" fill="#ffc83d" stroke="#ffc83d" stroke-width="14" stroke-linejoin="round"/>` }
const tier = (y, w, h, color, snow) => {
  const t = +(w * .3).toFixed(1), n = v => +v.toFixed(1), leaf = `<path d="M${256 - t} ${y}L${256 + t} ${y}L${256 + w} ${y + h}Q256 ${y + h + 26} ${256 - w} ${y + h}Z" fill="${color}" stroke="${color}" stroke-width="26" stroke-linejoin="round"/>`
  return leaf + (snow ? `<path d="M${n(248 - t)} ${y - 8}L${n(264 + t)} ${y - 8}L${n(290 + t)} ${y + 34}Q${n(256 + t * .5)} ${y + 12} ${n(256 + t * .1)} ${y + 36}Q${n(256 - t * .4)} ${y + 58} ${n(256 - t * .7)} ${y + 30}Q${n(246 - t)} ${y + 22} ${n(226 - t)} ${y + 34}Z" fill="#fff" stroke="#fff" stroke-width="16" stroke-linejoin="round"/>` : '')
}
const TREE = `<rect x="226" y="420" width="60" height="62" rx="12" fill="#8a5630"/>${tier(330, 188, 96, DAY[0], 1)}${tier(226, 148, 92, DAY[1], 1)}${tier(134, 108, 80, DAY[2], 0)}${star(256, 92, 74)}`
// round：圓角；full：滿版（iPhone 和 Android 會自己裁形狀），k 是樹縮小的比例，留安全範圍
const icon = (round, k = 1) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>${NIGHT}</defs><rect width="512" height="512"${round ? ' rx="112"' : ''} fill="url(#n)"/>${k === 1 ? TREE : `<g transform="translate(${n1(256 - 256 * k)} ${n1(256 - 252 * k)}) scale(${k})">${TREE}</g>`}</svg>`
const n1 = v => +v.toFixed(1)
// 16px 的分頁小圖一格一格排，縮圖才不會糊成一團
const px = (c, ...r) => r.map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="1" fill="${c}"/>`).join('')
const TINY = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><defs>${NIGHT}</defs><rect width="16" height="16" rx="3" fill="url(#n)" shape-rendering="auto"/>${px('#ffc83d', [7, 0, 2], [5, 1, 6], [6, 2, 4], [5, 3, 2], [9, 3, 2])}${px(DAY[2], [6, 4, 4], [5, 5, 6], [4, 6, 8])}${px('#fff', [6, 7, 4])}${px(DAY[1], [4, 8, 8], [3, 9, 10])}${px('#fff', [5, 10, 6])}${px(DAY[0], [3, 11, 10], [2, 12, 12], [1, 13, 14])}${px('#a5683a', [7, 14, 2])}</svg>`
// .ico 就是把幾張 PNG 裝在同一個檔案裡
const ico = list => { const h = Buffer.alloc(6 + 16 * list.length); h.writeUInt16LE(1, 2); h.writeUInt16LE(list.length, 4); let at = h.length; list.forEach(([s, b], i) => { const o = 6 + 16 * i; h[o] = s; h[o + 1] = s; h.writeUInt16LE(1, o + 4); h.writeUInt16LE(32, o + 6); h.writeUInt32LE(b.length, o + 8); h.writeUInt32LE(at, o + 12); at += b.length }); return Buffer.concat([h, ...list.map(x => x[1])]) }

;(async () => {
  const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] })
  const q = await b.newPage(), shot = async (svg, s, clear = true) => { await q.setViewportSize({ width: s, height: s }); await q.setContent(`<style>*{margin:0}svg{display:block;width:${s}px;height:${s}px}</style>${svg}`); return q.screenshot({ omitBackground: clear }) }
  put('icon.svg', Buffer.from(icon(true)))
  put('favicon.ico', ico([[16, await shot(TINY, 16)], [32, await shot(icon(true), 32)], [48, await shot(icon(true), 48)]]))
  put('apple-touch-icon.png', await shot(icon(false, .84), 180, false))
  for (const s of [192, 512]) { put(`icon-${s}.png`, await shot(icon(true), s)); put(`icon-${s}-maskable.png`, await shot(icon(false, .68), s, false)) }

  // ---------- LINE、Facebook 分享圖 1200×630：字要大到縮在聊天室裡也看得懂，正面選大合照的角度 ----------
  const ctx = await b.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 }), p = await ctx.newPage(), ANGLE = -.35 + 8 * Math.PI / 6
  await p.goto('http://127.0.0.1:24120/', { waitUntil: 'load' })
  await p.addStyleTag({ content: `.top,.hero .acts,.hero .lead,.skip{display:none!important}.stage{width:1420px!important}.steps{width:1200px}.step{width:1088px!important;margin-left:58px!important}h1{font-size:164px!important;line-height:1.14!important}.hero-in{justify-content:flex-start!important;padding-top:150px!important;max-width:none!important}
.shade{background:linear-gradient(90deg,rgba(7,12,36,.72),rgba(7,12,36,.3) 45%,rgba(7,12,36,0) 60%)!important}.ogb{position:fixed;left:54px;top:36px;display:flex;align-items:center;gap:20px;color:#fff;font:900 46px/1 "Chiron GoRound TC";z-index:9;text-shadow:0 2px 14px #0b1636}.ogb img{width:92px;height:92px}.ogl{position:fixed;left:60px;bottom:40px;color:#fff;font:900 42px/1.3 "Chiron GoRound TC";z-index:9;text-shadow:0 2px 16px #0b1636,0 0 4px #0b1636}` })
  await p.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<div class="ogb"><img src="./img/logo.webp" alt="">石門國小 2026 聖誕節成果</div><div class="ogl">影片、短片、83 張照片</div>')); await p.waitForTimeout(3500)
  await p.evaluate(() => { dispatchEvent(new Event('resize')); const s = window.__site; s.title.rebuild(); s.title.fill(); s.title.stop(); s.tree.resize() }); await p.waitForTimeout(400)
  await p.evaluate(a => { window.__site.tree.still(0, a, 9) }, ANGLE); await p.waitForTimeout(200); await p.evaluate(a => { window.__site.tree.still(0, a, 9) }, ANGLE)
  const big = await p.screenshot(); await q.setViewportSize({ width: 1200, height: 630 }); await q.setContent(`<style>*{margin:0}img{display:block;width:1200px;height:630px}</style><img src="data:image/png;base64,${big.toString('base64')}">`); await q.waitForTimeout(300)
  put('og.jpg', await q.screenshot({ type: 'jpeg', quality: 90 }))
  if (process.argv.includes('--still')) { // 不支援 3D 的裝置改看這張
    await p.setViewportSize({ width: 1600, height: 900 }); await p.addStyleTag({ content: '.stage{width:auto!important}.steps,.ogb,.ogl,.shade,.hills{display:none!important}' }); await p.waitForTimeout(400); await p.evaluate(() => { window.__site.tree.resize(); window.__site.tree.still(0, -.35, 9) }); await p.screenshot({ path: path.join(site, 'tree-still.png') })
  }
  await b.close()
})().catch(e => { console.error('做圖失敗', e.message); process.exit(1) })
