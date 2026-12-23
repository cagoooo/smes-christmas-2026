// 打包：node 工具/打包.cjs（three.js 沿用三天大精華的本機檔，不用另外安裝）
const path = require('path'), fs = require('fs'), root = path.resolve(__dirname, '..'), esbuild = require(process.env.ESBUILD || 'H:/Akai/node_modules/esbuild')
const three = path.resolve(root, '../三天大精華/製作/聖誕樹/vendor/three.module.js')
esbuild.build({ entryPoints: [root + '/src/main.js'], outfile: root + '/site/app.js', bundle: true, minify: true, format: 'iife', target: ['es2020'], alias: { three }, legalComments: 'none', charset: 'utf8', loader: { '.json': 'json' }, banner: { js: '/* three.js 0.187 (MIT) */' } }).then(() => console.log('app.js', (fs.statSync(root + '/site/app.js').size / 1024 | 0) + ' KB')).then(() => require('./蓋版本.cjs')())
const lack = require('./做字型.cjs').missing(); if (lack) { console.error(`字型裡還沒有這些字「${lack}」，請跑 node 工具/做字型.cjs`); process.exitCode = 1 }
