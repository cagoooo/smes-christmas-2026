// 即時 3D 聖誕樹：三天的照片分三圈掛在樹上，鏡頭跟著捲動往上爬，爬到樹頂天就亮了
import tiny from './tiny.json'
import * as T from 'three'

const TAU = Math.PI * 2
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const mix = (a, b, t) => a + (b - a) * t
const ease = t => (t = clamp(t), t * t * (3 - 2 * t))

// 樹的外形
const TOP = 15.5, BASE = 1.7
const radiusAt = y => { const u = (y - BASE) / (TOP - BASE), f = (u * 7) % 1; return (1 - u) ** .92 * 5.9 * (1 - .24 * f) + .12 }

// 三天各一圈（最下面是第一天），同一圈的照片一高一低錯開
const RINGS = [
  { y: 4.05, dy: .62, scale: 1.34 },
  { y: 7.35, dy: .56, scale: 1.12 },
  { y: 10.45, dy: .5, scale: .92 },
]

export function createTree(canvas, photos, { reduced = false, onPick, base = './' } = {}) {
  const small = Math.min(innerWidth, innerHeight) < 700 || (navigator.deviceMemory && navigator.deviceMemory < 4)
  const Q = small
    ? { sprigs: 6200, lights: 900, balls: 110, snow: 650, dpr: 1.6 }
    : { sprigs: 14500, lights: 1700, balls: 190, snow: 1500, dpr: 1.75 }

  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  R.toneMapping = T.ACESFilmicToneMapping
  R.toneMappingExposure = 1.14
  const S = new T.Scene(), C = new T.PerspectiveCamera(38, 1, .1, 420)
  S.fog = new T.FogExp2(0x16224c, .0105)

  let seed = 20261223
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)
  const U = { dawn: { value: 0 }, time: { value: 0 }, lit: { value: 0 }, px: { value: 1 } }

  // 天空：夜晚與早上兩組漸層，用 dawn 混合
  S.add(new T.Mesh(new T.SphereGeometry(190, 40, 24), new T.ShaderMaterial({
    side: T.BackSide, fog: false, depthWrite: false, uniforms: { dawn: U.dawn },
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;uniform float dawn;
      void main(){float h=p.y;
        vec3 n=mix(vec3(.030,.047,.150),vec3(.007,.012,.048),smoothstep(.12,.75,h));
        n=mix(vec3(.185,.105,.190),n,smoothstep(-.02,.26,h));n=mix(vec3(.38,.20,.165),n,smoothstep(-.09,.07,h));
        vec3 d=mix(vec3(.42,.62,.93),vec3(.17,.36,.76),smoothstep(.12,.8,h));
        d=mix(vec3(.98,.72,.55),d,smoothstep(-.02,.34,h));d=mix(vec3(1.,.87,.72),d,smoothstep(-.08,.08,h));
        gl_FragColor=vec4(mix(n,d,dawn),1.);
        #include <colorspace_fragment>
      }`,
  })))

  const dot = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128
    const g = c.getContext('2d'), a = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    a.addColorStop(0, 'rgba(255,255,255,1)'); a.addColorStop(.35, 'rgba(255,255,255,.5)'); a.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = a; g.fillRect(0, 0, 128, 128)
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t
  })()

  // 星星（天亮就淡掉）
  let stars
  { const n = small ? 420 : 800, p = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) { const a = rnd() * TAU, y = .06 + .94 * rnd() ** .8, r = Math.sqrt(1 - y * y); p.set([Math.cos(a) * r * 180, y * 180, Math.sin(a) * r * 180], i * 3) }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3))
    stars = new T.Points(g, new T.PointsMaterial({ size: 1.3, map: dot, transparent: true, opacity: .85, depthWrite: false, fog: false, color: 0xdfe8ff })); S.add(stars) }

  const hemi = new T.HemisphereLight(0x8ea6f0, 0x2a1c3a, 1.25); S.add(hemi)
  const moon = new T.DirectionalLight(0xbfd0ff, 1.5); moon.position.set(-18, 26, 20); S.add(moon)
  const warm = [[6, 2.4, 10, 0xffb060], [-10, 6, 11, 0xff8a5a], [3, 14, 11, 0xffd080]].map(([x, y, z, c]) => { const l = new T.PointLight(c, 0, 32, 1.6); l.position.set(x, y, z); S.add(l); return l })

  // 雪地、遠方小樹林、透著光的小房子
  { const G = new T.PlaneGeometry(260, 260, small ? 90 : 150, small ? 90 : 150), q = G.attributes.position
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), r = Math.hypot(x, y); q.setZ(i, (Math.sin(x * .11 + 1) * Math.cos(y * .09) * 1.1 + Math.sin(x * .31 + y * .23) * .22) * clamp((r - 7) / 22) + Math.max(0, r - 45) * .06 + .5 * Math.exp(-r * r / 14)) }
    G.computeVertexNormals(); const m = new T.Mesh(G, new T.MeshLambertMaterial({ color: 0xe6edff })); m.rotation.x = -Math.PI / 2; S.add(m) }
  { const n = small ? 170 : 330, m = new T.InstancedMesh(new T.ConeGeometry(1, 2.6, 7), new T.MeshLambertMaterial({ color: 0x3a5f74 }), n), o = new T.Object3D()
    for (let i = 0; i < n; i++) { const a = rnd() * TAU, r = 34 + rnd() * 60, s = 2 + rnd() * 3.4; o.position.set(Math.cos(a) * r, s * 1.05 + Math.max(0, r - 45) * .06, Math.sin(a) * r); o.scale.setScalar(s); o.rotation.y = rnd() * 6; o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, new T.Color().setHSL(.56 + rnd() * .05, .32, .34 + rnd() * .24)) }
    S.add(m) }
  const windows = new T.MeshBasicMaterial({ color: new T.Color(1.9, .95, .3), side: 2 })
  for (const [x, z, s, r] of [[19, -25, 1.5, -.5], [-15, -62, 2, .4], [-38, 8, 1.6, 1.4]]) {
    const h = new T.Group(), wall = new T.Mesh(new T.BoxGeometry(5, 3, 4), new T.MeshLambertMaterial({ color: 0x7a5050 })), roof = new T.Mesh(new T.ConeGeometry(4.3, 2.4, 4), new T.MeshLambertMaterial({ color: 0xf1f5ff }))
    wall.position.y = 1.5; roof.position.y = 4.1; roof.rotation.y = Math.PI / 4; h.add(wall, roof)
    for (const [a, b, c, d] of [[-1.3, 1.6, 2.03, 0], [1.3, 1.6, 2.03, 0], [2.53, 1.6, 0, 1.57], [-2.53, 1.6, 0, 1.57]]) { const w = new T.Mesh(new T.PlaneGeometry(1, 1.1), windows); w.position.set(a, b, c); w.rotation.y = d; h.add(w) }
    h.position.set(x, Math.max(0, Math.hypot(x, z) - 45) * .06, z); h.scale.setScalar(s); h.rotation.y = r; S.add(h)
  }

  // 照片的位置先算好，松針、彩球、燈泡都要讓開
  const tree = new T.Group(); S.add(tree)
  const slots = []
  RINGS.forEach((ring, k) => {
    const list = photos.filter(p => p.d === k + 1 && p.tree != null).sort((a, b) => a.tree - b.tree)
    list.forEach((p, i) => {
      const y = ring.y + (i % 2 ? ring.dy : -ring.dy), a = i / list.length * TAU, ratio = p.w / p.h
      const w = (ratio > 1 ? 1.66 : 1.02) * ring.scale, h = w / ratio
      slots.push({ p, a, y, r: radiusAt(y) * 1.02 + .72, w, h, phase: rnd() * TAU })
    })
  })
  const blocked = (x, y, z, wide = 1.1) => {
    const r = Math.hypot(x, z), a = Math.atan2(x, z)
    return slots.some(q => { if (Math.abs(y - q.y) > (q.h * .5 + .2) * wide || r < q.r - .8) return false; let d = Math.abs((a - q.a) % TAU); d = Math.min(d, TAU - d); return d * q.r < (q.w * .5 + .16) * wide })
  }

  // 松枝：一小枝有九根針葉，近看遠看都像真的樹
  { const P = [], N = [], I = [], up = new T.Vector3(0, 1, 0), v = new T.Vector3(), c = new T.Vector3(), M = new T.Matrix4(), quat = new T.Quaternion()
    const needle = (y0, dir, len, wid) => { quat.setFromUnitVectors(up, dir); M.makeRotationFromQuaternion(quat); const k = P.length / 3; for (let j = 0; j < 3; j++) { const a = j / 3 * TAU; c.set(Math.cos(a), .25, Math.sin(a)).applyMatrix4(M).normalize(); v.set(Math.cos(a) * wid, 0, Math.sin(a) * wid).applyMatrix4(M); P.push(v.x, v.y + y0, v.z); N.push(c.x, c.y, c.z); I.push(k + j, k + 3, k + (j + 1) % 3) } v.set(0, len, 0).applyMatrix4(M); P.push(v.x, v.y + y0, v.z); N.push(dir.x, dir.y, dir.z) }
    needle(0, up.clone(), .82, .024)
    for (let i = 0; i < 8; i++) { const a = i * 2.39996, t = .5 + .22 * (i % 3) / 2; needle(.03 + i * .065, new T.Vector3(Math.cos(a) * Math.sin(t), Math.cos(t), Math.sin(a) * Math.sin(t)), .5 - i * .018, .021) }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I)
    const n = Q.sprigs, wide = small ? 1.55 : 1.12, m = new T.InstancedMesh(g, new T.MeshLambertMaterial({ side: T.DoubleSide }), n), o = new T.Object3D(), k = new T.Color(), d = new T.Vector3(), q = new T.Vector3()
    for (let i = 0; i < n; i++) {
      const u = 1 - Math.sqrt(1 - rnd() * .995), y = BASE + u * (TOP - BASE) * .985, a = rnd() * TAU, r = radiusAt(y) * (.6 + .42 * rnd() ** .5), s = (.85 + .7 * rnd()) * (1.3 - .62 * u)
      o.position.set(Math.cos(a) * r, y, Math.sin(a) * r); d.set(Math.cos(a) + (rnd() - .5) * .9, -.26 + (rnd() - .5) * .75 + u * .5, Math.sin(a) + (rnd() - .5) * .9).normalize(); o.quaternion.setFromUnitVectors(up, d); o.rotateY(rnd() * TAU)
      const hide = [.25, .6, 1.02].some(t => (q.copy(o.position).addScaledVector(d, t * s), blocked(q.x, q.y, q.z, 1.16)))
      hide ? o.scale.setScalar(0) : o.scale.set(s * wide, s, s * wide); o.updateMatrix(); m.setMatrixAt(i, o.matrix)
      m.setColorAt(i, rnd() < .1 ? k.setHSL(.42, .2, .5 + rnd() * .24) : k.setHSL(.335 + rnd() * .055, .52, .15 + rnd() * .17))
    }
    tree.add(m)
    const trunk = new T.Mesh(new T.CylinderGeometry(.55, .75, 2.6, 12), new T.MeshLambertMaterial({ color: 0x5a3826 })); trunk.position.y = 1
    const core = new T.Mesh(new T.ConeGeometry(3.7, 12.6, 24), new T.MeshLambertMaterial({ color: 0x1a4433, emissive: 0x06160e })); core.position.y = 7.6; tree.add(trunk, core) }

  // 彩球：反射一個小小的燈光環境
  let balls
  { const pm = new T.PMREMGenerator(R), e = new T.Scene(); e.background = new T.Color(0x10183a)
    for (let i = 0; i < 26; i++) { const c = [[8, 5, 2], [7, 2, 1.4], [2, 4, 9], [9, 8, 6]][i % 4], q = new T.Mesh(new T.PlaneGeometry(2.2, 1.2), new T.MeshBasicMaterial({ color: new T.Color(...c), side: 2 })), a = rnd() * TAU; q.position.set(Math.cos(a) * 9, rnd() * 9 - 3, Math.sin(a) * 9); q.lookAt(0, 0, 0); e.add(q) }
    const env = pm.fromScene(e, .03).texture; pm.dispose()
    balls = new T.InstancedMesh(new T.SphereGeometry(1, small ? 16 : 26, small ? 12 : 18), new T.MeshStandardMaterial({ metalness: .82, roughness: .2, envMap: env, envMapIntensity: 1 }), Q.balls)
    const o = new T.Object3D(), k = new T.Color(), colors = [0xc4202f, 0xe0a83e, 0xeef0f4, 0x1f7a56, 0xc4202f, 0x2f5fd0]
    for (let i = 0; i < Q.balls; i++) { const u = 1 - Math.sqrt(1 - (i + .5) / Q.balls * .97), y = BASE + .2 + u * (TOP - BASE) * .93, a = i * 2.39996 + .5, r = radiusAt(y) * 1.03; o.position.set(Math.cos(a) * r, y - .2, Math.sin(a) * r); o.scale.setScalar(blocked(o.position.x, o.position.y, o.position.z, 1.3) ? 0 : (.2 + .13 * rnd()) * (1 - .45 * u)); o.updateMatrix(); balls.setMatrixAt(i, o.matrix); balls.setColorAt(i, k.set(colors[i % colors.length])) }
    tree.add(balls) }

  // 燈串：由下往上一圈一圈亮起來，光暈直接畫在點上，不用另外做後製
  { const n = Q.lights, pos = [], col = [], dat = [], colors = [[1, .72, .32], [1, .26, .2], [.36, .72, 1], [.45, 1, .5], [1, .82, .5], [1, .45, .75]]
    for (let i = 0; i < n; i++) { const u = i / n, y = BASE + (1 - (1 - u) ** .62) * (TOP - BASE) * .95, a = i * .163 * 2300 / n, r = radiusAt(y) * 1.12 + .08, x = Math.cos(a) * r, z = Math.sin(a) * r, yy = y + Math.sin(i * .8) * .09; if (blocked(x, yy, z)) continue; pos.push(x, yy, z); col.push(...(i % 3 ? colors[0] : colors[(i / 3 | 0) % 6])); dat.push((y - BASE) / (TOP - BASE), rnd() * TAU) }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('tint', new T.Float32BufferAttribute(col, 3)); g.setAttribute('dat', new T.Float32BufferAttribute(dat, 2))
    tree.add(new T.Points(g, new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: U,
      vertexShader: `attribute vec3 tint;attribute vec2 dat;uniform float time,lit,px,dawn;varying vec3 c;varying float b;
        void main(){float on=clamp((lit-dat.x)*16.,0.,1.),tw=.72+.38*sin(time*2.6+dat.y),head=exp(-pow((lit-dat.x)*11.-.5,2.))*step(lit,1.04);
          b=on*tw+head*1.2;c=tint;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(px*(.62+.5*head)/-v.z,150.)*mix(1.,.72,dawn);}`,
      fragmentShader: `varying vec3 c;varying float b;uniform float dawn;
        void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float core=smoothstep(.24,.1,d),halo=pow(1.-d,2.6)*.5*mix(1.,.45,dawn);
          vec3 k=mix(c,vec3(1.,.96,.86),core*.6)*(core*1.25+halo)*b+c*core*.09;gl_FragColor=vec4(k,1.);
          #include <colorspace_fragment>
        }`,
    }))) }

  // 樹頂的星星
  const star = new T.Group(), starMat = new T.MeshStandardMaterial({ color: 0xffc83d, metalness: .3, roughness: .35, emissive: 0xffa51e, emissiveIntensity: 0 })
  const glow = new T.Sprite(new T.SpriteMaterial({ map: dot, color: 0xffc560, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, fog: false }))
  { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .42 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) }
    const m = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .16, bevelEnabled: true, bevelThickness: .14, bevelSize: .07, bevelSegments: 3 }), starMat); m.position.z = -.08; star.add(m, glow); star.position.y = TOP + .75; star.scale.setScalar(1.05); tree.add(star) }

  // 照片吊飾：白框、金色夾子、一小段線
  const hung = [], pickable = []
  { const wire = new T.LineBasicMaterial({ color: 0xffd98a }), clip = new T.MeshLambertMaterial({ color: 0xe0a83e }), paper = new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: .3 }), loader = new T.TextureLoader()
    for (const q of slots) {
      const g = new T.Group(), frame = new T.Mesh(new T.BoxGeometry(q.w + .16, q.h + .32, .035), paper), pic = new T.Mesh(new T.PlaneGeometry(q.w, q.h), new T.MeshBasicMaterial({ color: 0x27304e, toneMapped: false }))
      frame.position.y = -q.h / 2 - .21; pic.position.set(0, -q.h / 2 - .15, .022); pic.userData.id = q.p.id
      const k = new T.Mesh(new T.BoxGeometry(.08, .2, .1), clip); k.position.y = -.06
      g.add(frame, pic, k, new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(0, 0, 0), new T.Vector3(0, .42, -.3)]), wire))
      g.position.set(Math.sin(q.a) * q.r, q.y + q.h * .5 + .15, Math.cos(q.a) * q.r); tree.add(g)
      if (tiny[q.p.id]) loader.load(`data:image/webp;base64,${tiny[q.p.id]}`, t => { if (pic.userData.ready) return t.dispose(); t.colorSpace = T.SRGBColorSpace; pic.material.map = t; pic.material.color.set(0xffffff); pic.material.needsUpdate = true; dirty = true })
      loader.load(`${base}photo/t/${q.p.id}.webp`, t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; pic.material.map?.dispose(); pic.material.map = t; pic.material.color.set(0xffffff); pic.material.needsUpdate = true; pic.userData.ready = true; dirty = true })
      hung.push({ g, pic, q }); pickable.push(pic)
    } }

  // 飄雪：位置在顯示卡上算
  { const n = Q.snow, p = new Float32Array(n * 3), v = new Float32Array(n * 2)
    for (let i = 0; i < n; i++) { p.set([(rnd() - .5) * 56, rnd() * 30, (rnd() - .5) * 56], i * 3); v.set([.8 + rnd() * 1.4, rnd() * TAU], i * 2) }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('v', new T.BufferAttribute(v, 2))
    const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U,
      vertexShader: `attribute vec2 v;uniform float time,px;varying float a;void main(){vec3 q=position;q.x+=sin(time*.7+v.y)*.7;q.z+=cos(time*.6+v.y)*.7;q.y=mod(q.y-time*v.x,30.);vec4 e=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*e;a=smoothstep(1.5,5.,-e.z);gl_PointSize=min(px*.15/-e.z,26.);}`,
      fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(1.,1.,1.,(1.-d)*.95*a);}' }))
    m.frustumCulled = false; S.add(m) }

  // ---------- 鏡頭 ----------
  // 每一站：離樹心多遠、鏡頭高度、看的高度、天亮程度
  let portrait = false, W = 1, H = 1
  const stop = i => {
    const p = portrait
    if (i === 0) return p ? { r: 33, y: 6.4, ly: 10.6, dawn: 0 } : { r: 29, y: 6.4, ly: 9.1, dawn: 0 }
    if (i <= 3) { const g = RINGS[i - 1], r = radiusAt(g.y) + .72; return p ? { r: r + 7.2 * g.scale + 1.1, y: g.y + .9, ly: g.y - .1, dawn: [0, .02, .16][i - 1] } : { r: r + 6.1 * g.scale + .75, y: g.y + .7, ly: g.y, dawn: [0, .02, .16][i - 1] } }
    if (i === 4) return p ? { r: 13, y: 15.2, ly: 15.1, dawn: .62 } : { r: 11, y: 15.4, ly: 14.9, dawn: .62 }
    return p ? { r: 36, y: 12, ly: 9, dawn: 1 } : { r: 30, y: 11, ly: 9.4, dawn: 1 }
  }
  const cam = { r: 34, y: 5, ly: 9, dawn: 0 }
  let progress = 0, spin = 0, spinV = 0, drag = null, running = false, raf = 0, last = 0, t0 = 0, clock = 0, dirty = true, litGoal = reduced ? 1.1 : 0, slow = 0, frames = 0, pixel = 1
  const nightFog = new T.Color(0x16224c), dayFog = new T.Color(0xf4cdb6), hemiN = new T.Color(0x8ea6f0), hemiD = new T.Color(0xcfe0ff), groundN = new T.Color(0x2a1c3a), groundD = new T.Color(0xf6d7c4), moonN = new T.Color(0xbfd0ff), moonD = new T.Color(0xffd9ae)
  const winN = new T.Color(1.9, .95, .3), winD = new T.Color(1.2, .95, .7)

  function resize() {
    const b = canvas.parentElement.getBoundingClientRect(); W = Math.max(1, b.width); H = Math.max(1, b.height); portrait = W / H < .9
    pixel = Math.min(devicePixelRatio || 1, Q.dpr) * (slow > 1 ? .7 : 1); R.setPixelRatio(pixel); R.setSize(W, H, false); C.aspect = W / H
    C.fov = portrait ? 44 : W / H > 2.2 ? 32 : 38
    // 電腦版把樹推到右邊，左邊留給文字；手機把樹往上推，下面留給文字
    U.px.value = H * pixel / (2 * Math.tan(C.fov * Math.PI / 360)); dirty = true
  }
  function place(dt = .017) {
    const p = clamp(progress, 0, 5), i = Math.min(4, Math.floor(p)), f = p - i
    // 每一站先停一下再往上爬
    const e = ease(clamp((f - .28) / .62)), a = stop(i), b = stop(i + 1), k = reduced ? 1 : 1 - Math.exp(-dt * 4.6)
    for (const n of ['r', 'y', 'ly', 'dawn']) cam[n] = mix(cam[n], mix(a[n], b[n], e), k)
    C.position.set(0, cam.y, cam.r); C.lookAt(0, cam.ly, 0)
    const shiftX = portrait ? 0 : -W * .18, shiftY = portrait ? (p < .6 ? mix(-H * .1, H * .13, ease(p / .6)) : H * .13) : 0
    C.setViewOffset(W, H, shiftX, shiftY, W, H); C.updateProjectionMatrix()
    const d = clamp(cam.dawn); U.dawn.value = d
    S.fog.color.copy(nightFog).lerp(dayFog, d); S.fog.density = mix(.0105, .0085, d); stars.material.opacity = .85 * (1 - clamp(d * 1.8)); stars.visible = d < .56
    hemi.color.copy(hemiN).lerp(hemiD, d); hemi.groundColor.copy(groundN).lerp(groundD, d); hemi.intensity = mix(1.3, 2.7, d)
    moon.color.copy(moonN).lerp(moonD, d); moon.intensity = mix(1.5, 2.6, d); windows.color.copy(winN).lerp(winD, d)
  }
  function frame(now) {
    raf = running ? requestAnimationFrame(frame) : 0
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; clock += dt
    // 慢的機器自動降低畫質
    if (++frames > 40 && frames < 400 && slow < 2) { const g = now - t0; t0 = now; if (g > 42) { if ((slow += .04) >= 1.2) { slow = 2; resize() } } } else t0 = now
    U.time.value = clock
    if (!reduced) litGoal = clamp((clock - .5) / 3.2) * 1.12
    U.lit.value = litGoal
    const ringSpeed = progress > .55 && progress < 3.8 ? .105 : .05       // 一圈約一分鐘，每張照片都看得清楚
    if (!drag) { spinV = mix(spinV, 0, .06); spin += (reduced ? 0 : -ringSpeed * dt) + spinV }
    tree.rotation.y = spin; place(dt)
    const lit = clamp(litGoal), dawn = U.dawn.value, on = ease((litGoal - .98) / .12)
    warm.forEach((l, i) => { l.intensity = [17, 20, 13][i] * lit * (1 - .55 * dawn) * (1 + .05 * Math.sin(clock * 2 + i)) })
    balls.material.envMapIntensity = .35 + 1.5 * lit
    starMat.emissiveIntensity = 1.35 * on; glow.material.opacity = .62 * on; const g = 5.4 * on * (1 + .06 * Math.sin(clock * 2.4)); glow.scale.set(g, g, 1); star.rotation.y = -spin + Math.sin(clock * .7) * .35
    for (const h of hung) { const q = h.q, l = h.pic.material.map ? .3 + .7 * clamp((litGoal - (q.y - BASE) / (TOP - BASE)) * 9) : .2; h.g.rotation.set(-.05 + .03 * Math.sin(clock * 1.5 + q.phase), q.a + .06 * Math.sin(clock * 1.1 + q.phase * 2), .045 * Math.sin(clock * 1.3 + q.phase * 3)); h.pic.material.color.setScalar(l) }
    R.render(S, C)
  }
  const api = {
    start() { if (running) return; running = true; last = t0 = performance.now(); raf = requestAnimationFrame(frame) },
    stop() { running = false; cancelAnimationFrame(raf) },
    set progress(v) { progress = v }, get progress() { return progress },
    resize, renderer: R,
    // 拍分享圖用：直接指定時間與角度
    still(p, angle, sec = 9) { api.stop(); progress = p; spin = angle; clock = sec; litGoal = 1.12; for (let i = 0; i < 160; i++) place(); const keep = reduced; reduced = true; frames = 9999; last = performance.now(); litGoal = 1.12; frame(last); reduced = keep },
    // 檢查用：目前正面看得到的照片在畫面上的位置
    spots() { const v = new T.Vector3(); return hung.filter(h => h.pic.getWorldDirection(v).z > .6).map(h => { h.pic.getWorldPosition(v).project(C); return [h.q.p.id, Math.round((v.x + 1) / 2 * W), Math.round((1 - v.y) / 2 * H)] }).filter(([, x, y]) => x > 0 && x < W && y > 0 && y < H) },
    get stats() { return { calls: R.info.render.calls, tris: R.info.render.triangles, pixel, slow, clock, small } },
  }

  // ---------- 拖曳轉動、點照片 ----------
  const ray = new T.Raycaster(), pt = new T.Vector2()
  const hit = e => { const b = canvas.getBoundingClientRect(); pt.set((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); ray.setFromCamera(pt, C); const h = ray.intersectObjects(pickable, false)[0]; return h && h.object.userData.ready && h.object.getWorldDirection(new T.Vector3()).z > .15 ? h.object.userData.id : null }
  canvas.addEventListener('pointerdown', e => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, spin, moved: 0, id: e.pointerId, lx: e.clientX } })
  addEventListener('pointermove', e => {
    if (drag && e.pointerId === drag.id) { const dx = e.clientX - drag.x; drag.moved = Math.max(drag.moved, Math.hypot(dx, e.clientY - drag.y)); if (drag.moved > 6) { const k = 3.6 / Math.max(420, W); spin = drag.spin + dx * k; spinV = (e.clientX - drag.lx) * k * .5; drag.lx = e.clientX; canvas.classList.add('grabbing') } }
    else if (e.pointerType === 'mouse' && e.target === canvas) canvas.classList.toggle('over-photo', !!hit(e))
  })
  const end = e => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; canvas.classList.remove('grabbing'); if (d.moved <= 6 && e.type === 'pointerup' && e.target === canvas) { const id = hit(e); if (id) onPick?.(id) } }
  addEventListener('pointerup', end); addEventListener('pointercancel', end)

  resize(); return api
}
