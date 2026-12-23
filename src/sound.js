// 音樂盒與手搖鈴：旋律都是公版聖誕歌，用瀏覽器即時合成，沒有任何音檔
let ctx, out, wet, master
const freq = m => 440 * 2 ** ((m - 69) / 12)
export function wake() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = .9; const lim = ctx.createDynamicsCompressor(); master.connect(lim).connect(ctx.destination)
    const n = ctx.sampleRate * 2.4, b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2 }
    const v = ctx.createConvolver(); v.buffer = b; wet = ctx.createGain(); wet.gain.value = .34; wet.connect(v).connect(master); out = ctx.createGain(); out.connect(master); out.connect(wet)
  }
  if (ctx.state === 'suspended') ctx.resume(); return ctx
}
// 泛音組合：[倍率, 音量, 衰減秒數]
const BOX = [[1, .5, 1.5], [2, .16, .8], [3.01, .12, .5], [5.4, .05, .18]], BELL = [[.5, .16, 2.6], [1, .5, 2.4], [2.005, .3, 1.5], [3.01, .16, .9], [4.2, .1, .6], [6.8, .05, .25]]
function strike(partials, midi, when, vol, dest) {
  for (const [r, a, d] of partials) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = freq(midi) * r; g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(a * vol, when + .004); g.gain.exponentialRampToValueAtTime(.0001, when + d); o.connect(g).connect(dest); o.start(when); o.stop(when + d + .05) }
}
export const bell = (midi, vol = .55) => { wake(); strike(BELL, midi, ctx.currentTime + .005, vol, out) }

const n = { C: 72, D: 74, E: 76, F: 77, G: 79, A: 81, B: 83 }
const parse = s => s.trim().split(/\s+/).map(t => { const [, k, sh, o, l] = /^([A-GR])(#?)(\d?)[:]?([\d.]*)$/.exec(t); return [k === 'R' ? null : n[k] + (sh ? 1 : 0) + (o ? (o - 5) * 12 : 0), +(l || 1)] })
const chord = { C: [48, 55, 64], F: [53, 60, 65], G: [55, 59, 62], D: [50, 57, 66], A: [57, 60, 64] }
const SONGS = [
  { bpm: 88, bar: 3, mel: 'G4:1.5 A4:.5 G4 E4:3 G4:1.5 A4:.5 G4 E4:3 D5:2 D5 B4:3 C5:2 C5 G4:3 A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3 A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3 D5:2 D5 F5:1.5 D5:.5 B4 C5:3 E5:3 C5 G4 E4 G4:1.5 F4:.5 D4 C4:6', ch: 'C C C C G G C C F F C C F F C C G G C C C G C C' },
  { bpm: 152, bar: 4, mel: 'E E E:2 E E E:2 E G C:1.5 D:.5 E:4 F F F:1.5 F:.5 F E E E:.5 E:.5 E D D E D:2 G:2 E E E:2 E E E:2 E G C:1.5 D:.5 E:4 F F F:1.5 F:.5 F E E E:.5 E:.5 G G F D C:4', ch: 'C C C C F C D G C C C C F C G C' },
  { bpm: 126, bar: 4, mel: 'G:1.5 F:.5 E D C D E C D:.5 E:.5 F:.5 D:.5 E:1.5 D:.5 C B4 C:2 G:1.5 F:.5 E D C D E C D:.5 E:.5 F:.5 D:.5 E:1.5 D:.5 C B4 C:2 D:1.5 E:.5 F D E:1.5 F:.5 G D E:.5 F#:.5 G A:.5 B:.5 C6 B A G:2 G:1.5 F:.5 E D C D E C A:.5 A:.5 A:.5 A:.5 G:1.5 F:.5 E D C:2', ch: 'C C G C C C G C G C G G C C F G' },
].map(s => ({ ...s, mel: parse(s.mel), ch: s.ch.split(' ') }))
let timer = 0, box = null
export const musicOn = () => !!timer
export function music(on) {
  if (!on) { clearInterval(timer); timer = 0; if (box) { const b = box; b.gain.setTargetAtTime(0, ctx.currentTime, .18); setTimeout(() => b.disconnect(), 1400); box = null } return }
  if (timer) return
  wake(); box = ctx.createGain(); box.gain.value = .3; box.connect(out)
  const queue = []; let k = 0, at = ctx.currentTime + .15
  const fill = () => { const s = SONGS[k++ % SONGS.length], beat = 60 / s.bpm; let t = at; for (const [m, l] of s.mel) { if (m != null) queue.push([t, m, .8]); t += l * beat } s.ch.forEach((c, i) => { const v = chord[c], b = at + i * s.bar * beat; queue.push([b, v[0], .34]); for (let j = 1; j < s.bar; j++) queue.push([b + j * beat, v[1 + (j - 1) % 2] + 12, .2]) }); at = t + 1.6; queue.sort((a, b) => a[0] - b[0]) }
  const pump = () => { const now = ctx.currentTime; if (at < now + 4) { if (at < now) at = now + .1; fill() } while (queue.length && queue[0][0] < now + .5) { const [t, m, v] = queue.shift(); if (t >= now - .02) strike(BOX, m, Math.max(t, now), v, box) } }
  pump(); timer = setInterval(pump, 120)
}
