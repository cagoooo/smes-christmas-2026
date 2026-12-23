// 只留用得到的字：node 工具/做字型.cjs（改了文字、打包提醒有新字時再跑一次）
const fs = require('fs'), path = require('path'), crypto = require('crypto'), root = path.resolve(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8')
// 程式裡的註解不會出現在畫面上，不用裝進字型
const seen = f => f.endsWith('.js') ? read(f).replace(/(^|\s)\/\/ .*$/gm, '') : read(f).replace(/<!--[\s\S]*?-->/g, '')
const base = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('') + '，、。！？「」〈〉（）：；～…·－—'
const pickChars = files => [...new Set(base + files.map(seen).join(''))].filter(c => c >= ' ' && !/\p{Extended_Pictographic}|\ufe0f/u.test(c)).sort().join('')
// 每種粗細各一個檔，不用「一個檔包所有粗細」的寫法，舊手機才不會整頁變細字
const FONTS = [{ file: 'round', family: 'Chiron GoRound TC', q: 'Chiron+GoRound+TC:wght@', weights: [500, 700, 900], from: ['site/index.html', 'src/main.js', 'src/data.js', 'src/share.js', 'src/update.js', 'site/version.json', 'src/photos.json'] }, { file: 'hand', family: 'Iansui', q: 'Iansui:wght@', weights: [400], from: ['site/index.html', 'src/photos.json'] }]
const has = f => path.join(root, `工具/字型用字_${f.file}.txt`)
// 給打包用：列出字型裡還沒有的字
exports.missing = () => FONTS.map(f => { const old = new Set(fs.existsSync(has(f)) ? fs.readFileSync(has(f), 'utf8') : ''); return [...pickChars(f.from)].filter(c => !old.has(c)).join('') }).join('')
if (require.main === module) (async () => {
  fs.mkdirSync(path.join(root, 'site/fonts'), { recursive: true }); let css = read('site/style.css'), html = read('site/index.html')
  for (const f of FONTS) { const text = pickChars(f.from); for (const w of f.weights) {
    const name = `${f.file}-${w}`, r = await fetch(`https://fonts.googleapis.com/css2?family=${f.q}${w}&text=${encodeURIComponent(text)}`, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36' } }); if (!r.ok) throw Error(`${name} ${r.status}`)
    const urls = [...new Set([...(await r.text()).matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map(m => m[1]))]; if (urls.length !== 1) throw Error(`${name} 應該只有一個檔，拿到 ${urls.length} 個`)
    const buf = Buffer.from(await (await fetch(urls[0])).arrayBuffer()); if (buf.toString('latin1', 0, 4) !== 'wOF2') throw Error(`${name} 不是字型檔`)
    fs.writeFileSync(path.join(root, `site/fonts/${name}.woff2`), buf); const v = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 8), re = new RegExp(`fonts/${name}\\.woff2(\\?v=\\w+)?`, 'g')
    css = css.replace(re, `fonts/${name}.woff2?v=${v}`); html = html.replace(re, `fonts/${name}.woff2?v=${v}`); console.log(name, [...text].length, '個字', (buf.length / 1024 | 0) + ' KB')
  } fs.writeFileSync(has(f), text) }
  fs.writeFileSync(path.join(root, 'site/style.css'), css); fs.writeFileSync(path.join(root, 'site/index.html'), html)
})().catch(e => { console.error('做字型失敗', e.message); process.exit(1) })
