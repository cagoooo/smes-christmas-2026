// 蓋版本：node 工具/蓋版本.cjs（打包.cjs 最後會自動跑，GitHub 部署前也會再跑一次，忘了跑也不會漏掉更新通知）
// 要手動寫的只有 site/version.json 的 version（版本號）和 note（這次更新了什麼，會出現在更新通知裡）
// 網站內容有變才換 build，內容一樣就不動，所以重跑部署不會害訪客一直看到「有新版本」
const fs = require('fs'), path = require('path'), crypto = require('crypto'), site = path.resolve(__dirname, '../site'), URL_ = 'https://cagoooo.github.io/smes-christmas-2026/'
const at = f => path.join(site, f), raw = f => fs.readFileSync(at(f)), read = f => raw(f).toString('utf8'), sha = b => crypto.createHash('sha256').update(b).digest('hex')
const write = (f, s) => { if (read(f) !== s) fs.writeFileSync(at(f), s) }
// 網址後面的 ?v= 換成那個檔案的內容指紋，檔案有變網址就跟著變
const link = f => write(f, read(f).replace(new RegExp(`(["'(](?:\\./|${URL_.replace(/[.]/g, '\\.')})?)([\\w/.-]+)\\?v=[\\w.]*`, 'g'), (all, a, p) => fs.existsSync(at(p)) ? `${a}${p}?v=${sha(raw(p)).slice(0, 8)}` : all))
const list = d => fs.readdirSync(at(d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? list(path.posix.join(d, e.name)) : path.posix.join(d, e.name)).sort()
const BUILD = /(<meta name="build-version" content=")[^"]*/, LINE = /^const INFO = .*$/m

function stamp() {
  const info = JSON.parse(read('version.json')); link('style.css'); link('site.webmanifest'); link('index.html')
  write('index.html', read('index.html').replace(/(<p class="ver">)[^<]*/, `$1v${info.version}`))
  const h = crypto.createHash('sha256').update(info.version + '\n' + info.note)
  for (const f of list('.')) if (f !== 'version.json') h.update('\n' + f + '\n').update(f === 'index.html' ? read(f).replace(BUILD, '$1') : f === 'sw.js' ? read(f).replace(LINE, '') : raw(f))
  const hash = h.digest('hex').slice(0, 16), fresh = hash !== info.hash
  if (fresh) {
    // GitHub 上用提交的時間，同一個提交重跑幾次都一樣
    const when = process.env.CI ? +require('child_process').execSync('git log -1 --format=%ct', { cwd: site }) * 1000 : Date.now()
    const build = new Date(when + 8 * 3600e3).toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15)
    if (build <= info.build) throw Error(`新的建置號 ${build} 沒有比 ${info.build} 新，請檢查電腦時間`)
    Object.assign(info, { build, hash })
  }
  const urls = [...read('index.html').matchAll(/"\.\/((?:style\.css|app\.js)\?v=\w+)"/g), ...read('style.css').matchAll(/url\((fonts\/[\w-]+\.woff2\?v=\w+)\)/g)].map(m => m[1])
  if (urls.length < 6) throw Error('找不到要先裝好的檔案')
  write('index.html', read('index.html').replace(BUILD, `$1${info.build}`))
  write('sw.js', read('sw.js').replace(LINE, () => `const INFO = ${JSON.stringify({ version: info.version, build: info.build, note: info.note })}, FILES = ${JSON.stringify(Object.fromEntries(urls.map(u => ['./' + u, sha(raw(u.split('?')[0]))])))} // 這一行由 工具/蓋版本.cjs 填，不要手改`))
  write('version.json', JSON.stringify({ version: info.version, note: info.note, build: info.build, hash: info.hash }, null, 2) + '\n')
  console.log(`v${info.version}　${info.build}　${fresh ? '內容有變，換了新的建置號' : '內容沒變'}`)
}
module.exports = stamp
if (require.main === module) try { stamp() } catch (e) { console.error('蓋版本失敗：' + e.message); process.exit(1) }
