// 背景音樂與鈴鐺都是真實錄音，出處寫在 README（Pixabay Content License）
const BGM = ['happy-santa', 'jazzy-holiday-mood', 'christmas-children']
let audio, ready = -1, track = 0, playing = false, timer = 0, failed = () => {}
export const musicOn = () => playing
export const onMusicFail = f => { failed = f }
function fade(to, ms, done) { clearInterval(timer); const from = audio.volume, t0 = performance.now(); timer = setInterval(() => { const p = Math.min(1, (performance.now() - t0) / ms); audio.volume = from + (to - from) * p; if (p === 1) { clearInterval(timer); done?.() } }, 40) }
// 使用者關掉音樂時 play() 會中斷，那不算失敗
const go = () => audio.play().catch(e => { if (playing && e.name !== 'AbortError') failed() })
const cue = () => { audio.src = `./audio/${BGM[track]}.mp3` }
// 快播完時先把下一首抓好，接歌才不會停頓
function warm() { const next = (track + 1) % BGM.length; if (ready !== next && audio.duration - audio.currentTime < 20) { ready = next; fetch(`./audio/${BGM[next]}.mp3`).catch(() => {}) } }
export function music(on) {
  if (on === playing) return; playing = on
  if (!on) { if (document.hidden) { clearInterval(timer); audio.pause() } else fade(0, 450, () => audio.pause()); return }
  if (!audio) { audio = new Audio(); audio.preload = 'auto'; audio.volume = 0; audio.addEventListener('ended', () => { track = (track + 1) % BGM.length; cue(); go() }); audio.addEventListener('timeupdate', warm); cue() } else if (audio.error) cue()
  go(); fade(1, 1200)
}

// 鈴鐺：一個檔案裡排好 Do 到高音 Do，每格 2.4 秒
const SLOT = 2.4
let ctx, out, bells
export function wake() {
  // 沒有音效功能的瀏覽器照樣能開門、敲鈴，只是沒有聲音
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return
  if (!ctx) { ctx = new AC(); out = ctx.createDynamicsCompressor(); out.connect(ctx.destination) }
  if (ctx.state === 'suspended') ctx.resume(); loadBells().catch(() => {})
}
export function loadBells() {
  return bells ??= fetch('./audio/bells.mp3?v=2').then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer() }).then(b => new OfflineAudioContext(1, 1, 44100).decodeAudioData(b)).then(buf => {
    // 各家瀏覽器解出來的開頭空白不一樣長，直接找每一格真正敲下去的位置
    const d = buf.getChannelData(0), R = buf.sampleRate, at = Array.from({ length: 8 }, (_, i) => { const s = i * SLOT * R | 0; let k = s; while (k < s + R * .4 && Math.abs(d[k]) < .02) k++; return Math.max(0, k / R - .003) })
    return { buf, at }
  }).catch(e => { bells = null; throw e })
}
export function bell(i, vol = .8) {
  wake(); if (!ctx) return; const asked = performance.now()
  loadBells().then(({ buf, at }) => { if (performance.now() - asked > 1500) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; g.gain.value = vol; s.connect(g).connect(out); s.start(0, at[i], 2.25) }).catch(() => {})
}
