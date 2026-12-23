/* 聖誕成果網站的 Service Worker，只做兩件事：讓網頁打得開、知道什麼時候有新版
 * 1. 新版裝好後先等著，訪客按了「重新整理」才換，看到一半不會突然跳掉
 * 2. 照片、影片、聲音不收進來：家長請我們拿掉的照片，不會還留在別人的手機裡
 * 3. cagoooo.github.io 底下還有很多別的網站，只能清自己開頭的快取 */
const INFO = {"version":"1.4.1","build":"20261223-230659","note":"換上新的聖誕樹圖示，手機橫著拿也更好讀"}, FILES = {"./style.css?v=ada72b3a":"ada72b3ad196b1f2f6cdf8d3c2f2d37a41cfab933132f36cd641d216c927d0c5","./app.js?v=152a11f0":"152a11f017ea4ff56146d2adafcc18d8dd5297e55bc395307ec38e509f0bed9f","./fonts/round-500.woff2?v=7152193b":"7152193b9f14d3e2ac7afa96b3350bcf88f965bfd9fbb50de882c0f6cfbde8e9","./fonts/round-700.woff2?v=584117fb":"584117fb2c3ab4c145b2e9e9bc23d178119ac78783318094957f6d816fa2811a","./fonts/round-900.woff2?v=bf6b2a94":"bf6b2a945456d1371817ebb2f7eb04db2047efc97c01cb241772a812c8ab96c4","./fonts/hand-400.woff2?v=12896c28":"12896c286c8cae4a70d4be315cd9f9d61f371fc0dc8d0a1d5e020ca21c810eaa"} // 這一行由 工具/蓋版本.cjs 填，不要手改

const PREFIX = 'smes-christmas-2026-', CACHE = PREFIX + INFO.build, HOME = new URL('./', self.location).pathname
const hex = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('')

// 剛部署完的十分鐘，GitHub 有些主機還會給舊檔，所以每個檔案都要核對過才算裝好，沒對上就下次再裝，也不會提早跳通知
async function take(cache, url, good) {
  const old = await caches.match(new URL(url, self.location).href)
  if (old && url !== './' && await good(await old.clone().arrayBuffer())) return cache.put(url, old)
  for (const mode of url === './' ? ['reload'] : ['default', 'reload']) {
    const r = await fetch(new Request(url, { cache: mode })); if (!r.ok) continue
    const b = await r.arrayBuffer(); if (await good(b)) return cache.put(url, new Response(b, { headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream' } }))
  }
  throw Error('還沒拿到新版的 ' + url)
}
self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE)
  try { await Promise.all([take(cache, './', b => new TextDecoder().decode(b).includes(`content="${INFO.build}"`)), ...Object.entries(FILES).map(([u, h]) => take(cache, u, async b => await hex(b) === h))]) } catch (err) { await caches.delete(CACHE); throw err }
})()))
self.addEventListener('activate', e => e.waitUntil((async () => {
  await Promise.all((await caches.keys()).filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))); await self.clients.claim()
})()))
self.addEventListener('message', e => { if (e.data?.type === 'SKIP_WAITING') self.skipWaiting(); if (e.data?.type === 'GET_VERSION') e.ports[0]?.postMessage(INFO) })

// 網頁一律先問伺服器有沒有新的，沒網路才用留著的那一份
async function page(url) {
  const saved = async () => (await caches.open(CACHE)).match('./')
  try { const r = await fetch(url, { cache: 'no-cache', credentials: 'same-origin', redirect: 'manual' }); return r.status >= 500 && await saved() || r } catch { return await saved() || Response.error() }
}
// 只接手首頁和 FILES 裡列出的檔案，其他（照片、影片、YouTube、分段下載）全部照原本的方式走
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== self.location.origin || !u.pathname.startsWith(HOME) || r.headers.has('range')) return
  if (r.mode === 'navigate') { if (u.pathname === HOME) e.respondWith(page(u.href)); return }
  const key = './' + u.pathname.slice(HOME.length) + u.search
  if (Object.hasOwn(FILES, key)) e.respondWith(caches.open(CACHE).then(c => c.match(key)).then(hit => hit || fetch(r)))
})
