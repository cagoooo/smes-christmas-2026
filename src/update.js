// 有新版本時提醒訪客，按了「重新整理」才換，不會自己跳掉
// 建置號是「年月日-時分秒」，可以直接比大小，只有比這一頁新才提醒（剛部署完有些主機還會給舊檔）
const BUILD = document.querySelector('meta[name="build-version"]')?.content || '', KEY = 'smes-christmas-2026-update'
const query = new URLSearchParams(location.search), demo = query.has('swdemo'), local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
const newer = b => !!b && !!BUILD && b > BUILD, SW = navigator.serviceWorker
const done = b => { try { return sessionStorage.getItem(KEY) === b } catch { return false } }, mark = b => { try { sessionStorage.setItem(KEY, b) } catch { } }
let reg = null, last = 0, going = false, asked = '', busy = () => false

const box = document.createElement('div'); box.className = 'fresh'; box.setAttribute('role', 'status'); box.hidden = true
function refresh(btn) {
  if (going) return; going = true; btn.textContent = '換新中'; btn.disabled = true
  if (demo) { query.delete('swdemo'); location.replace(location.pathname + (query.size ? '?' + query : '')); return }
  // 按下的這一刻才看新版是不是在等，換手完成就重新整理，手機比較慢，最多等八秒
  if (reg?.waiting) { SW.addEventListener('controllerchange', () => location.reload(), { once: true }); reg.waiting.postMessage({ type: 'SKIP_WAITING' }); setTimeout(() => location.reload(), 8000) } else location.reload()
}
function offer(info) {
  if (going || !demo && (asked === info.build || done(info.build))) return
  if (busy()) { setTimeout(() => offer(info), 4000); return }
  asked = info.build; box.innerHTML = '<img src="./icon-192.png" alt="" width="64" height="64"><p><b>網站更新了</b><span></span></p><button type="button" class="btn gold">重新整理</button><button type="button" class="later">晚點再說</button>'
  box.querySelector('span').textContent = info.note || '重新整理就能看到最新的內容'
  const [go, later] = box.querySelectorAll('button'); go.onclick = () => { mark(info.build); refresh(go) }; later.onclick = () => { mark(info.build); box.hidden = true }; box.hidden = false
}

const ask = w => new Promise(ok => { const c = new MessageChannel(), t = setTimeout(() => ok({}), 1500); c.port1.onmessage = e => { clearTimeout(t); ok(e.data || {}) }; w.postMessage({ type: 'GET_VERSION' }, [c.port2]) })
async function tell() {
  if (going) return
  const w = reg.waiting; if (w) { const i = await ask(w); if (newer(i.build)) offer(i); else if (i.build === BUILD) w.postMessage({ type: 'SKIP_WAITING' }); return } // 這一頁已經是新的，讓它直接接手就好
  if (reg.active) { const i = await ask(reg.active); if (newer(i.build)) offer(i) } // 別的分頁先換了新版
}
async function check() {
  if (going || document.hidden || navigator.onLine === false || Date.now() - last < 60e3) return; last = Date.now()
  if (reg) { await reg.update().catch(() => { }); return tell() }
  // 沒有 Service Worker 的瀏覽器（例如 LINE 裡面打開的）：版本檔和網頁都換好了才提醒
  const get = (u, how) => fetch(u, { cache: how }).then(r => { if (!r.ok) throw 0; return r })
  try { const i = await (await get('./version.json?t=' + last, 'no-store')).json(); if (newer(i.build) && (await (await get('./', 'reload')).text()).includes(`content="${i.build}"`)) offer(i) } catch { }
}
export function watchUpdate(isBusy) {
  busy = isBusy; document.body.append(box)
  if (demo) offer({ build: 'demo', note: '這是更新通知的樣子，正式更新時會寫這次改了什麼' })
  if (local) { SW?.getRegistrations().then(rs => rs.filter(r => r.scope === new URL('./', location.href).href).forEach(r => r.unregister())); return } // 本機預覽不用，避免看到舊檔
  if (!BUILD) return
  const start = async () => {
    if (SW) try {
      reg = await SW.register('./sw.js', { updateViaCache: 'none' }); const see = w => w?.addEventListener('statechange', () => { if (w.state === 'installed' && SW.controller) tell() })
      see(reg.installing); reg.addEventListener('updatefound', () => see(reg.installing)); SW.addEventListener('controllerchange', tell); if (reg.waiting) tell()
    } catch { reg = null }
    setTimeout(check, 5000); setInterval(check, 5 * 60e3); addEventListener('online', check); document.addEventListener('visibilitychange', check); addEventListener('pageshow', e => { if (e.persisted) check() })
  }
  document.readyState === 'complete' ? start() : addEventListener('load', () => setTimeout(start, 1500), { once: true })
}
