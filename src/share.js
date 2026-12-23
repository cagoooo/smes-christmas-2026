// 傳到 LINE：手機跳出選好友的畫面，電腦開 LINE 的分享頁（兩種網址都是 LINE 官方文件的寫法），單張孩子的照片不提供分享
import { DAYS, BEST, sec } from './data.js'
export const SITE = 'https://cagoooo.github.io/smes-christmas-2026/'
const phone = matchMedia('(pointer:coarse)').matches, q = encodeURIComponent
const line = (text, url, more = '') => phone ? `https://line.me/R/share?text=${q(`${text}\n${url}${more}`)}` : `https://social-plugins.line.me/lineit/share?url=${q(url)}&text=${q(text)}`
const rest = d => `\n\n這天的其他影片和照片\n${SITE}?day=${d}`
export const lineSite = () => line('石門國小 2026 聖誕節成果，三天的影片和照片都在這裡', SITE)
export const lineBest = () => line('9 分鐘看完石門國小三天的聖誕趴踢', `https://youtu.be/${BEST.yt}`, `\n\n更多影片和照片\n${SITE}`)
export const lineDay = d => line(`石門國小聖誕趴踢${DAYS[d].name}，${DAYS[d].who}的影片和照片都在這裡`, `${SITE}?day=${d}`)
export const lineSong = (d, name, t) => line(`石門國小聖誕趴踢${DAYS[d].name}的〈${name}〉，點開就從這首開始`, `https://youtu.be/${DAYS[d].yt}?t=${sec(t)}`, rest(d))
export const lineShort = s => line(`${s.title}，石門國小聖誕趴踢${s.d ? DAYS[s.d].name : '三天'}的 ${s.len}短片`, `https://youtu.be/${s.yt}`, s.d ? rest(s.d) : `\n\n更多影片和照片\n${SITE}`)
