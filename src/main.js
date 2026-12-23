import photos from './photos.json'
import { DAYS, BEST, CHAPTERS, SONGS, GRADES, SHORTS, sec, clock } from './data.js'
import { createTree } from './tree.js'
import { snowTitle } from './snow.js'
import { watchUpdate } from './update.js'
import { lineSite, lineBest, lineDay, lineSong, lineShort } from './share.js'
import { wake, bell, loadBells, music, musicOn, onMusicFail } from './sound.js'

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)]
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); for (const [k, v] of Object.entries(props.data || {})) e.dataset[k] = v; e.append(...kids.filter(k => k != null)); return e }
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
const watch = (yt, s) => `https://www.youtube.com/watch?v=${yt}${s ? `&t=${s}s` : ''}`
const out = a => Object.assign(a, { target: '_blank', rel: 'noopener' })
const BUBBLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2c5.3 0 9.4 3.3 9.4 7.5 0 3.5-3.6 7-9 10.3-.6.4-1.1-.1-1-.7l.3-2.2C6.5 17.6 2.6 14.6 2.6 10.7c0-4.2 4.1-7.5 9.4-7.5Z" fill="currentColor"/></svg>'
const lineBtn = (href, text, label) => { const a = out(el('a', { className: text ? 'send' : 'send only', href })); a.innerHTML = BUBBLE + (text ? `<span>${text}</span>` : ''); if (label) { a.setAttribute('aria-label', label); a.title = label } return a }

// ---------- 孩子在哪一天：年級可以選好幾個，點歌單、短片、照片一起跟著變，下次打開也記得 ----------
const follow = [], KEY = 'smes-christmas-2026-grade', N = ['', '一', '兩', '三']; let kids = []
const kept = () => { try { return (localStorage.getItem(KEY) || '').split(',') } catch { return [] } }
const keep = () => { try { kids.length ? localStorage.setItem(KEY, kids.map(k => k[0]).join(',')) : localStorage.removeItem(KEY) } catch { } }
// 幼兒園、一年級、四年級 → 幼兒園、一、四年級
const join = ks => { const n = ks.filter(k => k[0].endsWith('年級')).map(k => k[0].slice(0, -2)); return [...ks.filter(k => !k[0].endsWith('年級')).map(k => k[0]), ...(n.length ? [n.join('、') + '年級'] : [])].join('、') }
const on = (ks, d) => ks.filter(k => k[1] === d)
// only：從別人傳來的連結打開，先只看那一天
const setKids = (gs, only) => { kids = GRADES.filter(([g]) => gs.includes(g)); const ks = only ? on(kids, only) : kids, days = only ? [only] : [1, 2, 3].filter(d => on(kids, d).length); follow.forEach(f => f(days, ks)) }
follow.push((days, ks) => { $('#findKid').textContent = !ks.length ? '找我的孩子' : `看${ks.length > 2 ? '孩子' : join(ks)}那${N[days.length]}天` })

// ---------- 背景音樂 ----------
const musicBtn = $('#music')
function setMusic(on) { music(on); musicBtn.setAttribute('aria-pressed', on); musicBtn.lastElementChild.textContent = on ? '關音樂' : '放音樂' }
musicBtn.addEventListener('click', () => setMusic(!musicOn())); onMusicFail(() => setMusic(false))
document.addEventListener('visibilitychange', () => { if (document.hidden && musicOn()) setMusic(false) })

// ---------- 聖誕樹與積雪標題 ----------
let tree = null, title = null
const climb = $('#climb'), steps = $$('.step'), stage = $('.stage'), canvas = $('#tree')
function progress() {
  const y = -climb.getBoundingClientRect().top; let top = 0
  for (let i = 0; i < steps.length; i++) { const h = steps[i].offsetHeight; if (y < top + h) return Math.max(0, i + (y - top) / h); top += h }
  return steps.length
}
try { tree = createTree(canvas, photos, { reduced, onPick: id => openViewer(id, photos) }) } catch (e) { console.warn('這台裝置不能顯示 3D 聖誕樹', e); stage.classList.add('flat'); canvas.hidden = true }
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); stage.classList.add('flat') }); canvas.addEventListener('webglcontextrestored', () => stage.classList.remove('flat'))
const onScroll = () => {
  const p = progress(); if (tree) tree.progress = p
  stage.style.setProperty('--shade', Math.max(0, 1 - Math.max(0, p - 2.7) / 1.1).toFixed(3))
  const door = $('#door').getBoundingClientRect(); $('#top').classList.toggle('night', climb.getBoundingClientRect().bottom > 90 || door.top < 60)
}
addEventListener('scroll', onScroll, { passive: true }); onScroll()
new IntersectionObserver(([e]) => { e.isIntersecting ? tree?.start() : tree?.stop() }, { rootMargin: '60px' }).observe(stage)

const h1 = $('#title')
Promise.race([document.fonts.load('900 100px "Chiron GoRound TC"', '三天一個聖誕'), new Promise(r => setTimeout(r, 3500))]).then(() => {
  title = snowTitle(h1, { reduced }); new IntersectionObserver(([e]) => { e.isIntersecting ? title.start() : title.stop() }).observe(h1); window.__site.title = title
})
let wide = innerWidth, wait
addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => { tree?.resize(); if (innerWidth !== wide) { wide = innerWidth; title?.rebuild() } onScroll() }, 120) })

// ---------- YouTube：點了才載入 ----------
let api
const loadAPI = () => api ||= new Promise((ok, no) => { if (window.YT?.Player) return ok(window.YT); window.onYouTubeIframeAPIReady = () => ok(window.YT); const s = el('script', { src: 'https://www.youtube.com/iframe_api' }); s.onerror = () => { s.remove(); api = null; no() }; document.head.append(s) })
const players = new Set()
const quiet = me => { if (musicOn()) setMusic(false); for (const p of players) if (p !== me) { p.pauseVideo ? p.pauseVideo() : p.contentWindow?.postMessage('{"event":"command","func":"pauseVideo","args":[]}', '*') } }
// 連不上 YouTube 時給一條路走，不要只剩黑畫面；9 秒還沒好就先出現說明，後來連上了會自己收掉
const loading = () => el('p', { className: 'loading', textContent: '影片載入中' })
function guard(box, yt, t, again) {
  let help = null, over = false
  const show = (say = ['影片還沒出來，', '可能是這裡', '連不上 YouTube']) => { if (over || help) return; help = el('div', { className: 'help' }, el('p', {}, ...say.map(x => el('span', { className: 'nw', textContent: x }))), el('div', { className: 'acts center' }, out(el('a', { className: 'btn gold', href: watch(yt, t), textContent: '到 YouTube 看' })), el('button', { type: 'button', className: 'btn line-btn', textContent: '再試一次', onclick: () => { end(); again() } }))); help.setAttribute('role', 'status'); box.append(help) }
  const timer = setTimeout(show, 9000), end = () => { over = true; clearTimeout(timer); help?.remove(); help = null }
  return { show, end, ok() { clearTimeout(timer); help?.remove(); help = null }, get stuck() { return !!help } }
}
const GONE = ['這支影片', '沒辦法在這裡播放，', '可以到 YouTube 看']
function embed(box, yt, name) {
  const f = el('iframe', { title: name, allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowFullscreen: true, referrerPolicy: 'strict-origin-when-cross-origin', src: `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0&playsinline=1&enablejsapi=1&origin=${location.origin}` })
  quiet(f); players.add(f); box.replaceChildren(loading(), f); f.focus()
  const g = guard(box, yt, 0, () => { players.delete(f); embed(box, yt, name) })
  loadAPI().then(YT => { if (!f.isConnected) return; const p = new YT.Player(f, { events: { onReady: () => { players.delete(f); players.add(p); g.ok() }, onStateChange: e => { if (e.data === 1) { quiet(p); g.ok() } }, onError: () => g.show(GONE) } }) }).catch(() => g.show())
}
// 大精華：燈串跟著播放進度一顆一顆亮
const wire = $('#wire'), bestBox = $('#bestScreen'); let best = null, bestTry = null
CHAPTERS.forEach(([t, name, d, who]) => wire.append(el('li', {}, el('button', { type: 'button', className: `d${d}`, data: { seek: t } }, el('i', { className: 'bulb' }), el('span', {}, el('strong', { textContent: name }), el('small', { textContent: d ? `${DAYS[d].name}，${who}` : who })), el('time', { textContent: clock(t) })))))
const lamps = $$('#wire button')
function glow() { if (!best?.getCurrentTime) return; const t = best.getCurrentTime() + .3; let now = 0; CHAPTERS.forEach(([s], i) => { if (t >= s) now = i; lamps[i].classList.toggle('lit', t >= s) }); lamps.forEach((b, i) => { b.classList.toggle('now', i === now); i === now ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current') }) }
async function playBest(t) {
  (innerHeight < 600 ? bestBox : $('#best')).scrollIntoView({ block: 'start' }) // 手機橫拿時直接對準影片
  if (best) { quiet(best); if ([-1, 5].includes(best.getPlayerState())) best.loadVideoById({ videoId: BEST.yt, startSeconds: t }); else { best.seekTo(t, true); best.playVideo() } return }
  if (bestTry && !bestTry.g.stuck) { bestTry.t = t; return } // 還在載入，記住最後點的那一首
  bestTry?.g.end(); const slot = el('div'), me = bestTry = { t }; bestBox.replaceChildren(loading(), slot); if (musicOn()) setMusic(false)
  me.g = guard(bestBox, BEST.yt, t, () => { bestTry = null; playBest(me.t) })
  try {
    const YT = await loadAPI(); if (bestTry !== me) return
    const p = new YT.Player(slot, { host: 'https://www.youtube-nocookie.com', width: '100%', height: '100%', videoId: BEST.yt, playerVars: { autoplay: 1, rel: 0, playsinline: 1, start: t }, events: { onReady: () => { if (bestTry !== me) return; best = p; players.add(p); me.g.ok(); wire.classList.add('on'); setInterval(glow, 500); if (me.t !== t) p.seekTo(me.t, true) }, onStateChange: e => { if (e.data === 1) { quiet(p); me.g.ok() } }, onError: () => me.g.show(GONE) } })
    p.getIframe?.()?.setAttribute('title', BEST.title)
  } catch { me.g.show() }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-seek]'); if (b) playBest(+b.dataset.seek); const y = e.target.closest('.poster[data-yt]'); if (y) embed(y.parentElement, y.dataset.yt, y.getAttribute('aria-label')) })

// ---------- 三天同步舞：整支先下載好再播，才不會一頓一頓 ----------
{ const box = $('#reel'), v = box.querySelector('video'), btn = $('#reelBtn'), kind = innerWidth <= 760 ? 'tall' : 'wide', save = navigator.connection?.saveData; let want = !reduced && !save, seen = false, loaded = null
  v.poster = `./img/dance-${kind}.webp`
  const load = () => loaded ||= fetch(`./img/dance-${kind}.mp4`).then(r => { if (!r.ok) throw 0; return r.blob() }).then(b => { v.src = URL.createObjectURL(b) }).catch(() => { v.src = `./img/dance-${kind}.mp4` })
  const sync = async () => { if (want && seen) { await load(); if (want && seen) v.play().catch(() => { want = false; label() }) } else v.pause() }
  const label = () => { btn.textContent = want ? '暫停' : '播放' }
  btn.addEventListener('click', () => { want = !want; seen = true; label(); sync() }); label()
  new IntersectionObserver(([e]) => { seen = e.intersectionRatio > .3; sync() }, { threshold: [0, .31] }).observe(box)
  if (want) addEventListener('load', () => new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); load() } }, { rootMargin: '200% 0px' }).observe($('#dance'))) }

// ---------- 點歌單 ----------
{ const table = $('#table'), picked = $('#picked'), box = $('#baubles')
  const head = el('tr', {}, el('th', { className: 'corner', scope: 'col', textContent: '14 首歌和舞' }))
  for (const d of [1, 2, 3]) { const D = DAYS[d]; head.append(el('th', { scope: 'col', className: `d${d}`, data: { c: d } }, out(el('a', { href: watch(D.yt) }, el('img', { src: `./img/cover-d${d}.webp`, alt: '', width: 900, height: 506, loading: 'lazy' }), el('b', { textContent: D.name }), el('span', {}, `${D.date}，`, el('i', { className: 'nw', textContent: D.who })), el('em', { textContent: `${D.len}完整版` }))), lineBtn(lineDay(d), '傳這一天', `把${D.name}傳到 LINE`))) }
  const body = el('tbody')
  for (const [name, who, ...ts] of SONGS) body.append(el('tr', {}, el('th', { scope: 'row' }, name, el('small', { textContent: who })), ...ts.map((t, i) => el('td', { className: `d${i + 1}`, data: { c: i + 1, name: DAYS[i + 1].name } }, ...(t ? [(a => (a.setAttribute('aria-label', `${DAYS[i + 1].name}的${name}，從 ${t} 開始播`), a))(out(el('a', { className: 't', href: watch(DAYS[i + 1].yt, sec(t)), textContent: t }))), lineBtn(lineSong(i + 1, name, t), '', `把${DAYS[i + 1].name}的〈${name}〉傳到 LINE`)] : [el('span', { className: 'none', textContent: '這天沒有' })])))))
  table.append(el('thead', {}, head), body)
  const say = matchMedia('(max-width:760px)').matches ? '還沒選年級，先放第一天的時間' : '還沒選年級，下面三天的時間都可以點'
  GRADES.forEach(([g, d]) => box.append(el('button', { type: 'button', className: `bauble d${d}`, textContent: g.replace('年級', ''), ariaPressed: 'false', ariaLabel: g, data: { d, g } })))
  box.addEventListener('click', e => {
    const b = e.target.closest('.bauble'); if (!b) return; const g = b.dataset.g, all = kids.map(k => k[0])
    if (b.getAttribute('aria-pressed') === 'true') setKids(all.filter(x => x !== g)); else { b.classList.remove('go-swing'); void b.offsetWidth; b.classList.add('go-swing'); setKids([...all, g]) }
    keep()
  })
  follow.push((days, ks) => {
    $$('.bauble').forEach(x => x.setAttribute('aria-pressed', String(ks.some(k => k[0] === x.dataset.g)))); if (days.length) { table.dataset.days = days.join(' '); table.dataset.n = days.length } else { delete table.dataset.days; delete table.dataset.n }
    picked.textContent = !days.length ? say : !ks.length ? `現在看的是${DAYS[days[0]].name}，${DAYS[days[0]].who}` : `${days.map(d => `${join(on(ks, d))}在${DAYS[d].name}`).join('，')}${days.length === 1 ? `，${DAYS[days[0]].date}` : ''}，下面的短片和照片${days.length === 3 ? '三天都有' : `也先放這${N[days.length]}天`}`
  }) }

// ---------- 直式短片 ----------
for (const s of SHORTS) $('#phones').append(el('article', { className: `phone d${s.d}` }, el('div', { className: 'screen' }, (b => (b.setAttribute('aria-label', `播放短片：${s.title}`), b))(el('button', { type: 'button', className: 'poster', data: { yt: s.yt } }, el('img', { src: `./img/${s.img}.webp`, alt: '', width: 640, height: 1138, loading: 'lazy' }), el('i', { className: 'play' })))), el('h3', { textContent: s.title }), el('p', { textContent: `${s.d ? DAYS[s.d].name : '三天綜合'}，${s.len}` }), lineBtn(lineShort(s), '傳到 LINE', `把短片「${s.title}」傳到 LINE`)))
{ const box = $('#phones'), cards = [...box.children]
  follow.push((days, ks) => {
    const mine = i => days.includes(SHORTS[i].d)
    cards.forEach((c, i) => { const g = join(on(ks, SHORTS[i].d)); c.classList.toggle('mine', mine(i)); c.querySelector('p').textContent = `${SHORTS[i].d ? DAYS[SHORTS[i].d].name : '三天綜合'}，${SHORTS[i].len}${g ? `，${g}在這天` : ''}` })
    // 播放中的短片一搬動就會重頭開始，所以有人在看就不換順序
    if (!box.querySelector('iframe')) { box.append(...cards.filter((c, i) => mine(i)), ...cards.filter((c, i) => !mine(i))); box.scrollLeft = 0 }
  }) }

// ---------- 照片牆 ----------
const mosaic = $('#mosaic'), filters = $('#filters'), more = $('#more'), note = $('#photoNote'), small = matchMedia('(max-width:760px)').matches; let shown = photos
const star = photos.filter(p => p.tree != null), sets = { star, 0: photos, 1: photos.filter(p => p.d === 1), 2: photos.filter(p => p.d === 2), 3: photos.filter(p => p.d === 3) }, cell = {}
$('#photoCount').textContent = photos.length
const caption = p => p.s === '開演前' ? `${DAYS[p.d].name}，開演前` : `${DAYS[p.d].name}，〈${p.s}〉`
photos.forEach(p => { const b = el('button', { type: 'button', data: { id: p.id, d: p.d } }, el('img', { src: `./photo/s/${p.id}.webp`, alt: `${caption(p)}，${p.c}`, width: p.w, height: p.h, loading: 'lazy', decoding: 'async' }), el('span', { textContent: p.c })); b.style.setProperty('--r', (p.w / p.h).toFixed(3)); cell[p.id] = b; mosaic.append(b) })
// 手機先放精選，不然第 24 扇門要滑三十幾個螢幕才到
;[...(small ? [['star', '精選']] : []), [0, '全部'], [1, '第一天'], [2, '第二天'], [3, '第三天']].forEach(([k, n]) => filters.append(el('button', { type: 'button', className: +k ? `d${k}` : '', textContent: `${n} ${sets[k].length}`, data: { k } })))
filters.append(el('button', { type: 'button', className: 'show', textContent: '自動播放', data: { show: 1 } }))
filters.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; if (b.dataset.show) { openViewer(shown[0].id, shown); auto(true); return }
  pick(b.dataset.k)
})
function pick(k, say = '', list = sets[k]) {
  shown = list; note.textContent = say; more.hidden = k !== 'star'; for (const x of filters.querySelectorAll('[data-k]')) x.setAttribute('aria-pressed', String(String(k).split(' ').includes(x.dataset.k)))
  const on = new Set(list); for (const p of photos) cell[p.id].hidden = !on.has(p); mosaic.append(...list.map(p => cell[p.id]))
}
// 看全部：其他照片接在精選後面，不會跳掉正在看的位置
more.append(el('button', { type: 'button', className: 'btn gold', textContent: `看全部 ${photos.length} 張`, onclick: () => { const others = photos.filter(p => p.tree == null); pick(0, '', [...star, ...others]); cell[others[0].id].focus({ preventScroll: true }) } }))
follow.push((days, ks) => { const l = days.flatMap(d => sets[d]); days.length % 3 ? pick(days.join(' '), `先放${days.length === 1 && ks.length ? join(ks) + '在的' : ''}${days.map(d => DAYS[d].name).join('和')}，${l.length} 張`, l) : pick(small ? 'star' : 0) })
mosaic.addEventListener('click', e => { const b = e.target.closest('button'); if (b) openViewer(b.dataset.id, shown) })
// 網路斷了：破圖先藏起來並說明，網路回來自動補上
{ const off = $('#photoOff'), lost = new Set(), retry = () => { for (const i of [...lost]) { lost.delete(i); i.src = i.src } tell(); if (viewer.open && vGone.offsetWidth) show(at) }
  const tell = () => { off.hidden = ![...lost].some(i => mosaic.contains(i)) }
  addEventListener('error', e => { const i = e.target; if (i.tagName === 'IMG' && i !== vImg) { lost.add(i); i.classList.add('gone'); tell() } }, true)
  document.addEventListener('load', e => { const i = e.target; if (i.tagName === 'IMG' && i.classList.contains('gone')) { i.classList.remove('gone'); lost.delete(i); tell() } }, true)
  off.querySelector('button').onclick = retry; addEventListener('online', () => setTimeout(retry, 800)) }

const viewer = $('#viewer'), vImg = $('#vImg'), vGone = $('#vGone'); let list = photos, at = 0, timer = 0
function show(i) {
  at = (i + list.length) % list.length; const p = list[at], src = `./photo/l/${p.id}.webp`, im = new Image(); zoom(1); vImg.classList.add('wait'); vGone.hidden = true
  im.onload = () => { if (list[at] === p) { vImg.src = src; vImg.alt = `${caption(p)}，${p.c}`; vImg.classList.remove('wait', 'gone') } }; im.onerror = () => { if (list[at] === p) { vImg.classList.add('gone'); vGone.hidden = false } }; im.src = src
  $('#vText').textContent = p.c; $('#vMeta').textContent = `${caption(p)}，第 ${at + 1} 張，共 ${list.length} 張`
  const a = $('#vLink'); a.hidden = p.t == null; if (p.t != null) { a.href = watch(DAYS[p.d].yt, p.t); a.textContent = `看這一刻的影片 ${clock(p.t)}` }
  new Image().src = `./photo/l/${list[(at + 1) % list.length].id}.webp`
}
function openViewer(id, from) { list = from; show(Math.max(0, from.findIndex(p => p.id === id))); if (!viewer.open) { viewer.showModal(); history.pushState({ photo: 1 }, ''); tree?.stop() } }
// 看大圖時按手機的返回，只關掉照片，不會離開網站
if (history.state?.photo) history.replaceState(null, '')
addEventListener('popstate', e => { if (viewer.open && !e.state?.photo) viewer.close() })
function auto(on) { clearInterval(timer); timer = on ? setInterval(() => show(at + 1), 5000) : 0; const b = $('#vAuto'); b.setAttribute('aria-pressed', String(on)); b.textContent = on ? '停止播放' : '自動播放' }
const step = n => { show(at + n); if (timer) auto(true) }
$('#vPrev').onclick = () => step(-1); $('#vNext').onclick = () => step(1); $('#vClose').onclick = () => viewer.close(); $('#vAuto').onclick = () => auto(!timer); $('#vLink').addEventListener('click', () => auto(false))
vGone.onclick = () => show(at)
viewer.addEventListener('close', () => { auto(false); zoom(1); if (history.state?.photo) history.back(); if (stage.getBoundingClientRect().bottom > 0) tree?.start() })
viewer.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1) })
// 放大照片：兩指撥開、點兩下、滑鼠滾輪或按「放大」，放大後單指拖著看；沒放大時左右滑是換張
const vZoom = $('#vZoom'), Z = { k: 1, x: 0, y: 0 }
function zoom(k, px = innerWidth / 2, py = viewer.clientHeight / 2, fx = px, fy = py, from = Z) {
  k = Math.min(4, k); if (k < 1.06) k = 1
  if (k === 1) { Z.k = 1; Z.x = Z.y = 0 } else {
    // 手指底下的那一點留在手指底下，照片邊緣不拖進畫面裡
    let x = px - (fx - from.x) * k / from.k, y = py - (fy - from.y) * k / from.k; const s = getComputedStyle(vImg), L = parseFloat(s.paddingLeft), T = parseFloat(s.paddingTop), w = vImg.offsetWidth - L - parseFloat(s.paddingRight), h = vImg.offsetHeight - T - parseFloat(s.paddingBottom), r = Math.min(w / (vImg.naturalWidth || 1), h / (vImg.naturalHeight || 1)), iw = vImg.naturalWidth * r, ih = vImg.naturalHeight * r
    const fit = (v, start, size, view) => size * k <= view ? (view - size * k) / 2 - start * k : Math.min(-start * k, Math.max(view - (start + size) * k, v))
    x = fit(x, L + (w - iw) / 2, iw, viewer.clientWidth); y = fit(y, T + (h - ih) / 2, ih, viewer.clientHeight); Object.assign(Z, { k, x, y }); if (timer) auto(false)
  }
  vImg.style.transform = Z.k === 1 ? '' : `translate(${Z.x}px,${Z.y}px) scale(${Z.k})`; viewer.classList.toggle('zoomed', Z.k > 1); vZoom.setAttribute('aria-pressed', String(Z.k > 1)); vZoom.textContent = Z.k > 1 ? '縮小' : '放大'
}
const flip = (x, y) => { vImg.classList.add('ease'); zoom(Z.k > 1 ? 1 : 2.4, x, y) }
vZoom.onclick = () => flip()
{ const pts = new Map(); let s = null, swipe = null, tap = null
  // 每次手指數量改變，就從現在的位置重新起算
  const mark = () => { const [a, b] = pts.values(); s = a && { ...Z, px: b ? (a.x + b.x) / 2 : a.x, py: b ? (a.y + b.y) / 2 : a.y, d: b ? Math.hypot(a.x - b.x, a.y - b.y) : 0, from: { ...Z } } }
  vImg.addEventListener('dragstart', e => e.preventDefault())
  vImg.addEventListener('pointerdown', e => { if (e.button) return; vImg.classList.remove('ease'); vImg.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); swipe = pts.size === 1 && Z.k === 1 ? { x: e.clientX, y: e.clientY } : null; if (pts.size > 1) tap = null; mark() })
  vImg.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p || !s) return; p.x = e.clientX; p.y = e.clientY; const [a, b] = pts.values()
    if (b) zoom(s.k * Math.hypot(a.x - b.x, a.y - b.y) / Math.max(1, s.d), (a.x + b.x) / 2, (a.y + b.y) / 2, s.px, s.py, s.from); else if (Z.k > 1) zoom(Z.k, a.x, a.y, s.px, s.py, s.from) })
  const lift = e => { if (!pts.delete(e.pointerId)) return; const at0 = s; mark(); if (pts.size || e.type !== 'pointerup') { swipe = null; return }
    const dx = e.clientX - (swipe?.x ?? e.clientX), dy = e.clientY - (swipe?.y ?? e.clientY); if (swipe && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) { swipe = null; tap = null; step(dx < 0 ? 1 : -1); return } swipe = null
    if (!at0 || at0.d || Math.hypot(e.clientX - at0.px, e.clientY - at0.py) > 12) { tap = null; return }
    if (tap && e.timeStamp - tap.t < 320 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 36) { tap = null; flip(e.clientX, e.clientY) } else tap = { t: e.timeStamp, x: e.clientX, y: e.clientY } }
  vImg.addEventListener('pointerup', lift); vImg.addEventListener('pointercancel', lift)
  viewer.addEventListener('wheel', e => { e.preventDefault(); vImg.classList.remove('ease'); zoom(Z.k * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0022)), e.clientX, e.clientY) }, { passive: false })
  addEventListener('resize', () => { if (viewer.open) zoom(1) }) }

// ---------- 第 24 扇門 ----------
{ const door = $('#doorway'), leaf = $('#leaf'), bells = $('#bells'), cheer = $('#cheer'), names = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si', 'Do'], colors = ['#c4202f', '#e0702a', '#e8b21f', '#3d9a4e', '#1b8a86', '#2549ad', '#6a3fa5', '#c4202f']
  // 花圈
  let w = '<svg viewBox="0 0 200 200">'; for (let i = 0; i < 190; i++) { const a = i * 2.39996, r = 78 + (i * 37 % 29) - 14, x = 100 + Math.cos(a) * r, y = 100 + Math.sin(a) * r; w += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="14" ry="5.5" transform="rotate(${(a * 57.3 + 60 + i * 23 % 50).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${['#0c3a2a', '#1f8a62', '#2ea876', '#15573f'][i % 4]}"/>` }
  for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + .3; w += `<circle cx="${(100 + Math.cos(a) * 77).toFixed(1)}" cy="${(100 + Math.sin(a) * 77).toFixed(1)}" r="${i % 2 ? 6 : 4.5}" fill="${i % 3 ? '#e23442' : '#ffd15c'}"/>` }
  w += '<path d="M100 180c-26-22-44-10-34 6 6 9 24 4 34-6Zm0 0c26-22 44-10 34 6-6 9-24 4-34-6Zm-3 2-14 26 13-5 5 12 4-33Zm6 0 14 26-13-5-5 12-4-33Z" fill="#c4202f"/><circle cx="100" cy="180" r="7" fill="#ee4b58"/></svg>'; door.querySelector('.wreath').innerHTML = w
  names.forEach((n, i) => { const b = el('button', { type: 'button', className: 'bell', ariaLabel: `${n}${i === 7 ? '（高音）' : ''}`, data: { i } }); b.innerHTML = `<svg viewBox="0 0 80 92" aria-hidden="true"><path d="M36 4h8v12h-8z" fill="#7c3a18"/><circle cx="40" cy="80" r="8" fill="#7c3a18"/><path d="M40 12c17 0 23 14 24 34 .6 12 4 18 10 24 2 2 .5 6-2.5 6h-63C5.5 76 4 72 6 70c6-6 9.4-12 10-24C17 26 23 12 40 12Z" fill="${colors[i]}"/><path d="M26 24c-5 7-6 18-7 28" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".55"/></svg>${n}`; bells.append(b) })
  const all = [...bells.children]
  const near = new IntersectionObserver(e => { if (e[0].isIntersecting) { near.disconnect(); loadBells().catch(() => {}) } }, { rootMargin: '6000px' }); near.observe(door)
  const tune = [2, 2, 2, 2, 2, 2, 2, 4, 0, 1, 2, 3, 3, 3, 3, 3, 2, 2, 2, 2, 1, 1, 2, 1, 4, 2, 2, 2, 2, 2, 2, 2, 4, 0, 1, 2, 3, 3, 3, 3, 3, 2, 2, 2, 4, 4, 3, 1, 0]; let at = -1
  const mark = () => all.forEach((b, i) => b.classList.toggle('next', at >= 0 && tune[at] === i))
  function hit(i) {
    if (musicOn()) setMusic(false); bell(i); const b = all[i]; b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit')
    if (at < 0) return; if (i !== tune[at]) { cheer.textContent = '敲發亮的那一顆'; return } at++; cheer.textContent = `還有 ${tune.length - at} 下`
    if (at >= tune.length) { at = -1; cheer.textContent = '敲完了！平安夜快樂，聖誕快樂！'; $('#guide').textContent = '再敲一次';[0, 2, 4, 7, 4, 7].forEach((k, n) => setTimeout(() => { bell(k, .5); all[k].classList.remove('hit'); void all[k].offsetWidth; all[k].classList.add('hit') }, 420 + n * 150)) } mark()
  }
  bells.addEventListener('pointerdown', e => { const b = e.target.closest('.bell'); if (b) { e.preventDefault(); hit(+b.dataset.i) } })
  bells.addEventListener('keydown', e => { const b = e.target.closest('.bell'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); hit(+b.dataset.i) } })
  addEventListener('keydown', e => { if (door.classList.contains('open') && !viewer.open && !e.ctrlKey && !e.metaKey && !e.altKey && /^[1-8]$/.test(e.key) && door.getBoundingClientRect().top < innerHeight && door.getBoundingClientRect().bottom > 0) hit(+e.key - 1) })
  $('#guide').onclick = () => { wake(); at = 0; mark(); cheer.textContent = '敲發亮的那一顆' }
  const turn = open => { door.classList.toggle('open', open); leaf.setAttribute('aria-expanded', String(open)); at = -1; mark(); cheer.textContent = '' }
  leaf.onclick = () => { wake();[7, 4, 7].forEach((k, n) => setTimeout(() => bell(k, .45), n * 170)); turn(true); setTimeout(() => $('#guide').focus({ preventScroll: true }), 1300) }
  $('#closeDoor').onclick = () => { turn(false); setTimeout(() => leaf.focus({ preventScroll: true }), 100) }
}

// ---------- 目錄 ----------
{ const nav = $('#nav'), btn = $('#menu'), set = o => { nav.classList.toggle('show', o); btn.setAttribute('aria-expanded', String(o)) }; btn.onclick = () => set(!nav.classList.contains('show')); nav.addEventListener('click', e => { if (e.target.closest('a')) set(false) }); document.addEventListener('click', e => { if (!e.target.closest('.top')) set(false) }); addEventListener('keydown', e => { if (e.key === 'Escape') set(false) })
  const links = [...nav.children], io = new IntersectionObserver(es => [...es].sort((a, b) => a.isIntersecting - b.isIntersecting).forEach(e => { for (const a of links) { const me = a.hash === `#${e.target.id}`; if (e.isIntersecting || me) a.setAttribute('aria-current', String(me && e.isIntersecting)) } }), { rootMargin: '-45% 0px -50% 0px' }); ['climb', 'dance', 'best', 'songs', 'shorts', 'photos', 'thanks', 'door'].forEach(id => io.observe(document.getElementById(id))) }

window.__site = { tree, title }

// ---------- 整個網站和大精華的分享 ----------
$('#bestShare').append(lineBtn(lineBest(), '把大精華傳到 LINE')); $('#siteShare').append(lineBtn(lineSite(), '把網站傳到 LINE'))
// 從別人傳來的 ?day=3 打開：先看那一天，不會蓋掉自己記住的年級
{ const d = +new URLSearchParams(location.search).get('day'); setKids(kept(), DAYS[d] && d ? d : 0); if (DAYS[d] && d && !location.hash) addEventListener('load', () => $('#songs').scrollIntoView({ behavior: 'instant' }), { once: true }) }

// ---------- 有新版本時提醒：正在看大圖或看影片就先不打擾 ----------
watchUpdate(() => { const f = document.activeElement, r = f?.tagName === 'IFRAME' && f.getBoundingClientRect(); return viewer.open || !!document.fullscreenElement || best?.getPlayerState?.() === 1 || !!r && r.bottom > 0 && r.top < innerHeight })
