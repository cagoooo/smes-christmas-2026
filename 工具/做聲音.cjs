// 做網站的聲音：node 工具/做聲音.cjs（原始音檔放在 素材/，不進 GitHub，出處見 README）
const { spawnSync, spawn } = require('child_process'), path = require('path'), fs = require('fs'), root = path.resolve(__dirname, '..'), src = f => `${root}/素材/${f}.mp3`, dst = f => `${root}/site/audio/${f}.mp3`
fs.mkdirSync(root + '/site/audio', { recursive: true })
// 背景音樂：只調小音量（約 -20 LUFS，不壓縮）、剪掉尾巴的空白：[檔名, 調整分貝, 結束秒數]
const songs = [['happy-santa', -9.2, 94.2], ['jazzy-holiday-mood', -9.6, 123.4], ['christmas-children', -9.1, 68]]
const jobs = songs.map(([f, db, end]) => new Promise((ok, no) => spawn('ffmpeg', ['-v', 'error', '-y', '-i', src(f), '-t', end, '-af', `volume=${db}dB,afade=t=out:st=${end - .5}:d=0.5`, '-map_metadata', '-1', '-vn', '-ac', '2', '-ar', '44100', '-b:a', '160k', dst(f)], { stdio: 'inherit' }).on('close', c => c ? no(Error(f)) : ok())))
// 鈴鐺：玩具鐵琴 Do 到高音 Do，每 4 秒一下，量到的音高修準後排成每格 2.4 秒
const R = 44100, slot = 2.4, want = [84, 86, 88, 89, 91, 93, 95, 96], got = [84.25, 86.35, 87.95, 89.14, 91.19, 93.49, 95.33, 96.31]
const raw = spawnSync('ffmpeg', ['-v', 'error', '-i', src('toy-glockenspiel'), '-af', 'highpass=f=500', '-ac', '1', '-ar', R, '-f', 'f32le', '-'], { maxBuffer: 1 << 28 }).stdout, a = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), out = new Float32Array(Math.round(slot * R * 8))
want.forEach((w, i) => {
  const rate = 2 ** ((w - got[i]) / 12), from = Math.round((i * 4 - .02) * R), max = Math.max(...Array.from({ length: 60 }, (_, k) => { let m = 0; for (let j = 0; j < R / 100; j++) m = Math.max(m, Math.abs(a[Math.max(0, from) + k * R / 100 + j] || 0)); return m }))
  let on = Math.max(0, from); while (Math.abs(a[on]) < max * .08) on++; on = Math.max(0, on - R * .002 | 0)
  const n = 2.2 * R | 0, note = new Float32Array(n); for (let k = 0; k < n; k++) { const x = on + k * rate, f = x | 0; note[k] = (a[f] || 0) + ((a[f + 1] || 0) - (a[f] || 0)) * (x - f) }
  let e = 0, pk = 0; for (let k = 0; k < R * .5; k++) e += note[k] ** 2; for (const v of note) pk = Math.max(pk, Math.abs(v)); const g = Math.min(.11 / Math.sqrt(e / R / .5), .75 / pk)
  for (let k = 0; k < n; k++) out[Math.round((i * slot + .05) * R) + k] = note[k] * g * Math.min(1, k / 40) * Math.min(1, (n - k) / (R * .9))
  console.log('鈴鐺', i + 1, '起音', (on / R).toFixed(3), '音量', g.toFixed(2), '最大', (pk * g).toFixed(2))
})
spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', R, '-ac', '1', '-i', '-', '-b:a', '96k', '-map_metadata', '-1', dst('bells')], { input: Buffer.from(out.buffer) })
Promise.all(jobs).then(() => fs.readdirSync(root + '/site/audio').forEach(f => console.log(f, (fs.statSync(`${root}/site/audio/${f}`).size / 1024 | 0) + ' KB')))
