// 聖誕樹照片的迷你模糊版：node 工具/做縮影.cjs，直接包進程式，網路慢時先看到模糊的照片，不會是灰色空板子
const { execFileSync } = require('child_process'), path = require('path'), fs = require('fs'), root = path.resolve(__dirname, '..'), photos = require(root + '/src/photos.json'), out = {}
for (const p of photos.filter(p => p.tree != null)) out[p.id] = execFileSync('ffmpeg', ['-v', 'error', '-i', `${root}/site/photo/t/${p.id}.webp`, '-vf', 'scale=24:-2:flags=area', '-frames:v', '1', '-c:v', 'libwebp', '-quality', '45', '-map_metadata', '-1', '-f', 'webp', '-']).toString('base64')
fs.writeFileSync(root + '/src/tiny.json', JSON.stringify(out)); console.log(Object.keys(out).length, '張', (fs.statSync(root + '/src/tiny.json').size / 1024).toFixed(1), 'KB')
