// 雪會慢慢積在標題的筆畫上，滑鼠或手指一撥就掉下來
export function snowTitle(h1, { reduced = false } = {}) {
  const lines = [...h1.querySelectorAll('.line')], canvas = document.createElement('canvas'), g = canvas.getContext('2d')
  canvas.className = 'snow-title'; canvas.setAttribute('aria-hidden', 'true'); h1.append(canvas)
  // 字和積雪先畫在這張一般畫布上，有變化才重畫：積雪的形狀每一格都不同，直接交給顯示卡畫，顯示卡會把每一格的形狀都留著，停在首頁 40 秒就多佔 1 GB
  const layer = document.createElement('canvas'), s = layer.getContext('2d', { willReadFrequently: true })
  let W = 0, H = 0, D = 1, em = 100, padT = 0, padL = 0, face = null, ledges = [], flakes = [], puffs = [], run = false, raf = 0, last = 0, age = 0, stale = true, painted = 0
  const seedNoise = x => .5 + .5 * Math.sin(x * .137) * Math.cos(x * .061 + 1.7)

  function build() {
    const b = h1.getBoundingClientRect(), cs = getComputedStyle(h1); em = parseFloat(cs.fontSize); padT = Math.round(em * .42); padL = Math.round(em * .14); D = Math.min(2, devicePixelRatio || 1)
    W = Math.ceil(b.width + padL * 2); H = Math.ceil(b.height + padT + em * .12)
    canvas.width = layer.width = W * D; canvas.height = layer.height = H * D; stale = true; canvas.style.cssText = `left:${-padL}px;top:${-padT}px;width:${W}px;height:${H}px`
    // 先在看不見的畫布上寫字，找出每一筆的上緣
    const o = document.createElement('canvas'); o.width = W; o.height = H; const q = o.getContext('2d', { willReadFrequently: true }); q.font = `${cs.fontWeight} ${em}px ${cs.fontFamily}`; q.textBaseline = 'alphabetic'; q.fillStyle = '#000'
    face = document.createElement('canvas'); face.width = W * D; face.height = H * D; const f = face.getContext('2d', { willReadFrequently: true }); f.scale(D, D); f.font = q.font; f.textBaseline = 'alphabetic'
    for (const el of lines) {
      const r = el.getBoundingClientRect(), m = q.measureText(el.textContent), up = m.fontBoundingBoxAscent, down = m.fontBoundingBoxDescent, x = r.left - b.left + padL, y = r.top - b.top + padT + (r.height - up - down) / 2 + up
      q.fillText(el.textContent, x, y)
      const t = y - em * .84, k = f.createLinearGradient(0, t, 0, y + em * .1); k.addColorStop(0, '#ffe08a'); k.addColorStop(.55, '#ffc14d'); k.addColorStop(1, '#f39a3d')
      f.shadowColor = 'rgba(4,8,30,.55)'; f.shadowBlur = em * .16; f.shadowOffsetY = em * .035 * D; f.fillStyle = k; f.fillText(el.textContent, x, y); f.shadowColor = 'transparent'
    }
    const A = q.getImageData(0, 0, W, H).data, on = (x, y) => y >= 0 && y < H && A[(y * W + x) * 4 + 3] > 120, clear = Math.max(5, em * .085), open = []; ledges = []
    for (let x = 0; x < W; x++) {
      const tops = []; let gap = 999
      for (let y = 0; y < H; y++) { if (on(x, y)) { if (gap >= clear) tops.push([y, Math.min(gap, em * .3)]); gap = 0 } else gap++ }
      const used = new Set()
      for (let i = open.length - 1; i >= 0; i--) { const l = open[i], k = tops.findIndex(([y], j) => !used.has(j) && Math.abs(y - l.y[l.y.length - 1]) <= 2.2); if (k < 0) { open.splice(i, 1); continue } used.add(k); l.y.push(tops[k][0]); l.gap.push(tops[k][1]) }
      tops.forEach(([y, gp], j) => { if (!used.has(j)) { const l = { x, y: [y], gap: [gp] }; open.push(l); ledges.push(l) } })
    }
    ledges = ledges.filter(l => l.y.length > em * .07)
    for (const l of ledges) {
      const n = l.y.length; l.h = new Float32Array(n); l.max = new Float32Array(n)
      for (let i = 0; i < n; i++) { const d = Math.min(i + 1, n - i), round = Math.min(1, d / (em * .085)) ** .5; l.max[i] = Math.min(em * .105, l.gap[i] * .55) * round * (.62 + .5 * seedNoise((l.x + i) * 100 / em + l.y[0])) }
      if (reduced) l.h.set(l.max)
    }
  }
  function land(x, y, amount) {
    for (const l of ledges) { const i = Math.round(x - l.x); if (i < 0 || i >= l.y.length) continue; const s = l.y[i] - l.h[i]; if (y >= s - 1 && y <= s + 7) { const w = em * .07; for (let j = Math.max(0, Math.floor(i - w * 2)); j < Math.min(l.h.length, i + w * 2); j++) l.h[j] = Math.min(l.max[j], l.h[j] + amount * Math.exp(-(((j - i) / w) ** 2))); return true } }
    return false
  }
  function brush(x, y, r) {
    let hit = 0
    for (const l of ledges) for (let i = 0; i < l.h.length; i++) { const dx = l.x + i - x, dy = l.y[i] - l.h[i] - y; if (l.h[i] > .6 && dx * dx + dy * dy < r * r) { if (Math.random() < .16 && puffs.length < 260) puffs.push({ x: l.x + i, y: l.y[i] - l.h[i] * Math.random(), vx: (Math.random() - .5) * 60, vy: -Math.random() * 50, r: em * (.008 + Math.random() * .016), a: 1 }); l.h[i] *= .08; hit++ } }
    if (hit) stale = true; return hit
  }
  function paint() {
    s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, layer.width, layer.height); s.drawImage(face, 0, 0); s.scale(D, D)
    for (const [off, col] of [[em * .014, '#b9cdf2'], [0, '#ffffff']]) {
      s.fillStyle = col; s.beginPath()
      for (const l of ledges) { const n = l.h.length; s.moveTo(l.x, l.y[0] + 1.2); for (let i = 0; i < n; i += 2) s.lineTo(l.x + i, l.y[i] - l.h[i] + off); s.lineTo(l.x + n - 1, l.y[n - 1] - l.h[n - 1] + off); for (let i = n - 1; i >= 0; i -= 2) s.lineTo(l.x + i, l.y[i] + Math.min(1.5, l.h[i] * .4) + off); s.closePath() }
      s.fill()
    }
    stale = false; painted = age
  }
  function draw(dt) {
    if (stale) paint()
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); g.drawImage(layer, 0, 0); g.scale(D, D)
    g.fillStyle = '#fff'
    for (const f of flakes) { g.globalAlpha = f.a; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 7); g.fill() }
    for (const p of puffs) { p.vy += 260 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a -= dt * 1.1; if (p.a > 0) { g.globalAlpha = p.a; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill() } }
    puffs = puffs.filter(p => p.a > 0 && p.y < H + 10); g.globalAlpha = 1
  }
  function tick(now) {
    raf = run ? requestAnimationFrame(tick) : 0; const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; age += dt
    const want = Math.round(W / 26); while (flakes.length < want) flakes.push({ x: Math.random() * W, y: age < 1 ? Math.random() * H * .4 : -5, v: em * (.35 + Math.random() * .4), p: Math.random() * 7, r: Math.max(1, em * (.008 + Math.random() * .013)), a: .55 + Math.random() * .45 })
    flakes = flakes.filter(f => { f.y += f.v * dt; f.x += Math.sin(age * 1.4 + f.p) * em * .08 * dt; return f.y < H && f.x > 0 && f.x < W && !land(f.x, f.y, em * .02) })
    let left = 0
    for (const l of ledges) for (let i = 0; i < l.h.length; i++) { const v = seedNoise((l.x + i) * 100 / em * 2.3 + l.y[0] * 3), d = l.max[i] - l.h[i]; l.h[i] += d * dt * (.05 + .16 * v); if (d > left) left = d }   // 大約二十秒積滿
    if (left > .3 && age - painted > .1) stale = true   // 雪長得慢，一秒重畫十次就夠順，積滿了就不用再畫
    draw(dt)
  }
  const api = {
    start() { if (reduced) { stale = true; draw(0); return } if (!run) { run = true; last = performance.now(); raf = requestAnimationFrame(tick) } },
    stop() { run = false; cancelAnimationFrame(raf) },
    rebuild() { build(); draw(0) }, fill() { for (const l of ledges) l.h.set(l.max); stale = true; draw(0) },
  }
  h1.addEventListener('pointermove', e => { const b = canvas.getBoundingClientRect(); brush(e.clientX - b.left, e.clientY - b.top, em * .16) })
  build(); h1.classList.add('snowy'); return api
}
