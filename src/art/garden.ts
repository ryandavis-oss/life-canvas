import { createNoise2D, type NoiseFunction2D } from 'simplex-noise'
import type { ElementKind } from '../lib/db'
import { css, darken, hex, lighten, mix, mulberry32, vivid, type RGB } from './util'

export interface SceneArea {
  id: string
  element: ElementKind
  color: string
  /** 0..1 current vitality (already floored for display) */
  v: number
  /** lifetime growth stage 0..6 – never goes backwards */
  stage: number
}

export interface Scene {
  areas: SceneArea[]
  overall: number
  seed: number
}

const noiseCache = new Map<number, NoiseFunction2D>()
const noiseFor = (seed: number) => {
  let n = noiseCache.get(seed)
  if (!n) {
    n = createNoise2D(mulberry32(seed))
    noiseCache.set(seed, n)
  }
  return n
}

/**
 * Draws the living landscape. `grow` (0..1) animates growth on open; `t` is seconds for motion.
 */
export function drawGarden(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  scene: Scene,
  t: number,
  grow: number,
) {
  const g = (v: number) => v * grow
  const noise = noiseFor(scene.seed)
  const horizon = H * 0.6
  const of = (k: ElementKind) => scene.areas.filter((a) => a.element === k)
  const overall = g(scene.overall)

  // ---------- sky ----------
  const skyArea = of('sky')[0]
  const sv = skyArea ? g(skyArea.v) : overall * 0.8
  const sc = skyArea ? hex(skyArea.color) : ([96, 150, 210] as RGB)
  const skyTop = mix([128, 132, 140], darken(sc, 0.15), sv)
  const skyMid = mix([170, 172, 175], lighten(sc, 0.35), sv)
  const skyLow = mix([196, 194, 188], [255, 211, 160], sv)
  const sky = ctx.createLinearGradient(0, 0, 0, horizon)
  sky.addColorStop(0, css(skyTop))
  sky.addColorStop(0.55, css(skyMid))
  sky.addColorStop(1, css(skyLow))
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, horizon + 2)

  // stars (rest)
  of('stars').forEach((a, slot) => {
    const v = g(a.v)
    const r = mulberry32(scene.seed + 101 + slot * 7)
    const n = Math.round(90 * v)
    const col = lighten(hex(a.color), 0.55)
    // a soft night wash so stars read even in a bright sky
    const wash = ctx.createLinearGradient(0, 0, 0, horizon * 0.7)
    wash.addColorStop(0, css(darken(hex(a.color), 0.55), 0.55 * v))
    wash.addColorStop(1, css(darken(hex(a.color), 0.55), 0))
    ctx.fillStyle = wash
    ctx.fillRect(0, 0, W, horizon * 0.7)
    for (let i = 0; i < 90; i++) {
      const x = r() * W
      const y = r() * horizon * 0.62
      const s = 0.6 + r() * 1.6
      const ph = r() * 6.28
      if (i >= n) continue
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.3 + ph))
      ctx.fillStyle = css(col, tw)
      ctx.beginPath()
      ctx.arc(x, y, s * (W / 400), 0, Math.PI * 2)
      ctx.fill()
    }
  })

  // sun – rises with spirit/overall
  {
    const sunY = horizon - H * 0.04 - H * 0.32 * sv
    const sunX = W * 0.62
    const glowR = H * (0.18 + 0.2 * sv)
    const glow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, glowR)
    const gc = mix([235, 232, 225], [255, 226, 170], sv)
    glow.addColorStop(0, css(gc, 0.25 + 0.5 * sv))
    glow.addColorStop(1, css(gc, 0))
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, W, horizon)
    ctx.fillStyle = css(mix([238, 236, 230], [255, 246, 214], sv), 0.5 + 0.5 * sv)
    ctx.beginPath()
    ctx.arc(sunX, sunY, W * 0.055, 0, Math.PI * 2)
    ctx.fill()
  }

  // overcast clouds when the sky is dim
  {
    const cloudiness = 1 - sv
    const r = mulberry32(scene.seed + 7)
    for (let i = 0; i < 6; i++) {
      const baseX = r() * W * 1.4
      const y = H * (0.08 + r() * 0.3)
      const w = W * (0.25 + r() * 0.3)
      const x = ((baseX + t * (4 + i)) % (W * 1.4)) - W * 0.2
      const alpha = 0.12 + 0.55 * cloudiness * (0.5 + r() * 0.5)
      ctx.fillStyle = css(mix([255, 255, 255], [150, 152, 158], cloudiness), alpha)
      for (let k = 0; k < 5; k++) {
        ctx.beginPath()
        ctx.ellipse(x + (k - 2) * w * 0.18, y + Math.sin(k * 1.7) * w * 0.04, w * 0.2, w * 0.08, 0, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }

  // ---------- mountains (adventure) ----------
  {
    const m = of('mountains')[0]
    const mv = m ? g(m.v) : 0.25
    const mc = m ? hex(m.color) : ([140, 150, 160] as RGB)
    const ridges = [
      { amp: 0.17 + 0.09 * mv, freq: 1.6, off: 0, col: lighten(vivid(mc, mv), 0.35), base: horizon },
      { amp: 0.1 + 0.05 * mv, freq: 2.6, off: 50, col: vivid(mc, mv), base: horizon + 4 },
    ]
    for (const rd of ridges) {
      ctx.fillStyle = css(rd.col)
      ctx.beginPath()
      ctx.moveTo(0, rd.base)
      for (let xi = 0; xi <= W + 4; xi += 4) {
        const x = Math.min(xi, W)
        const n = noise((x / W) * rd.freq + rd.off, rd.off) * 0.7 + noise((x / W) * rd.freq * 3, rd.off + 9) * 0.3
        const y = rd.base - H * rd.amp * (0.55 + 0.45 * n)
        ctx.lineTo(x, y)
      }
      ctx.lineTo(W, rd.base)
      ctx.closePath()
      ctx.fill()
      // snowcaps when thriving
      if (m && mv > 0.55) {
        ctx.save()
        ctx.clip()
        ctx.fillStyle = css([255, 255, 255], (mv - 0.55) * 1.2)
        ctx.fillRect(0, rd.base - H * rd.amp * 1.1, W, H * rd.amp * 0.28)
        ctx.restore()
      }
    }
  }

  // ---------- ground ----------
  {
    const dry: RGB = [200, 186, 146]
    const lush: RGB = [120, 168, 92]
    const top = mix(dry, lush, overall)
    const grd = ctx.createLinearGradient(0, horizon, 0, H)
    grd.addColorStop(0, css(top))
    grd.addColorStop(1, css(darken(top, 0.25)))
    ctx.fillStyle = grd
    ctx.beginPath()
    ctx.moveTo(0, H)
    for (let x = 0; x <= W + 6; x += 6) {
      const xx = Math.min(x, W)
      ctx.lineTo(xx, horizon + H * 0.015 * noise((xx / W) * 2, 30))
    }
    ctx.lineTo(W, H)
    ctx.closePath()
    ctx.fill()
    // grass tufts
    const r = mulberry32(scene.seed + 3)
    ctx.strokeStyle = css(darken(top, 0.25), 0.5)
    ctx.lineWidth = 1
    for (let i = 0; i < 70; i++) {
      const x = r() * W
      const y = horizon + 8 + r() * (H - horizon - 8)
      const s = 3 + ((y - horizon) / (H - horizon)) * 7
      const sway = Math.sin(t * 1.2 + x * 0.05) * 1.5
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.quadraticCurveTo(x - 1, y - s * 0.6, x - 2 + sway, y - s)
      ctx.moveTo(x, y)
      ctx.quadraticCurveTo(x + 1, y - s * 0.6, x + 2 + sway, y - s * 0.9)
      ctx.stroke()
    }
  }

  // ---------- river (mind) ----------
  of('river').forEach((a, slot) => {
    const v = g(a.v)
    const c = hex(a.color)
    const water = v < 0.12 ? ([206, 190, 150] as RGB) : mix([196, 186, 160], lighten(c, 0.1), Math.min(1, v * 1.3))
    const cx = W * (0.5 + slot * 0.2)
    const path = (side: number) => {
      const pts: [number, number][] = []
      for (let y = horizon + 2; y <= H + 2; y += 4) {
        const p = (y - horizon) / (H - horizon)
        const x = cx + Math.sin(p * 5 + slot * 2) * W * 0.1 * p + noise(p * 2, 70 + slot) * W * 0.03
        const w = 1.5 + p * p * (8 + 70 * v)
        pts.push([x + side * w, y])
      }
      return pts
    }
    const L = path(-1)
    const R = path(1).reverse()
    ctx.fillStyle = css(water)
    ctx.beginPath()
    ctx.moveTo(L[0][0], L[0][1])
    for (const [x, y] of [...L, ...R]) ctx.lineTo(x, y)
    ctx.closePath()
    ctx.fill()
    // shimmer
    if (v > 0.25) {
      const r = mulberry32(scene.seed + 55 + slot)
      ctx.strokeStyle = css([255, 255, 255], 0.5 * v)
      ctx.lineWidth = 1.2
      for (let i = 0; i < 18; i++) {
        const k = (r() + t * 0.05 * (0.5 + r())) % 1
        const idx = Math.floor(k * (L.length - 1))
        const [lx, y] = L[idx]
        const rx = R[R.length - 1 - idx][0]
        const x = lx + (rx - lx) * (0.2 + r() * 0.6)
        const len = 2 + k * 10
        ctx.beginPath()
        ctx.moveTo(x - len / 2, y)
        ctx.lineTo(x + len / 2, y)
        ctx.stroke()
      }
    }
  })

  // ---------- tower (craft) ----------
  of('tower').forEach((a, slot) => {
    const v = g(a.v)
    const c = hex(a.color)
    const r = mulberry32(scene.seed + 200 + slot)
    const blocks = Math.max(1, Math.round((2 + a.stage * 2) * Math.min(1, grow * 1.5)))
    const bx = W * (0.83 - slot * 0.16)
    let y = horizon + H * 0.07
    const bh = H * 0.028
    const stone = vivid(c, Math.max(0.15, v))
    for (let i = 0; i < blocks; i++) {
      const bw = W * (0.1 - i * 0.003)
      const shade = 0.9 + r() * 0.15
      ctx.fillStyle = css(mix(darken(stone, 0.15), stone, shade - 0.85))
      ctx.fillRect(bx - bw / 2, y - bh, bw, bh)
      ctx.fillStyle = css(darken(stone, 0.3), 0.6)
      ctx.fillRect(bx - bw / 2, y - 1.5, bw, 1.5)
      // windows
      for (let wdx = -1; wdx <= 1; wdx += 2) {
        const lit = r() < v
        const flick = lit ? 0.75 + 0.25 * Math.sin(t * 3 + i * 2 + wdx) : 1
        ctx.fillStyle = lit ? css([255, 214, 120], flick) : css(darken(stone, 0.45))
        ctx.fillRect(bx + wdx * bw * 0.22 - bw * 0.07, y - bh * 0.75, bw * 0.14, bh * 0.5)
      }
      y -= bh
    }
    // roof
    ctx.fillStyle = css(darken(vivid(c, v), 0.3))
    ctx.beginPath()
    ctx.moveTo(bx - W * 0.06, y)
    ctx.lineTo(bx, y - H * 0.045)
    ctx.lineTo(bx + W * 0.06, y)
    ctx.closePath()
    ctx.fill()
    if (v > 0.65) {
      // flag
      const fy = y - H * 0.045
      ctx.strokeStyle = css([60, 50, 40])
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(bx, fy)
      ctx.lineTo(bx, fy - H * 0.04)
      ctx.stroke()
      ctx.fillStyle = css(lighten(c, 0.1))
      ctx.beginPath()
      const wave = Math.sin(t * 4) * 2
      ctx.moveTo(bx, fy - H * 0.04)
      ctx.lineTo(bx + W * 0.05, fy - H * 0.032 + wave)
      ctx.lineTo(bx, fy - H * 0.024)
      ctx.fill()
    }
  })

  // ---------- tree (body) ----------
  of('tree').forEach((a, slot) => {
    const v = g(a.v)
    const c = hex(a.color)
    const baseX = W * (0.24 + slot * 0.2)
    const baseY = H * 0.86
    const depthMax = 4 + Math.min(3, Math.ceil(a.stage * 0.5))
    const trunk = H * (0.07 + 0.011 * a.stage) * (0.35 + 0.65 * grow)
    const leafCol = mix([196, 140, 80], c, Math.min(1, v * 1.4))
    const leaves: [number, number, number, RGB][] = []
    const r = mulberry32(scene.seed + 300 + slot)
    const bark: RGB = [96, 72, 54]

    const branch = (x: number, y: number, len: number, ang: number, depth: number) => {
      const sway = Math.sin(t * 0.9 + depth * 0.7 + slot) * 0.012 * depth
      const a2 = ang + sway
      const x2 = x + Math.cos(a2) * len
      const y2 = y + Math.sin(a2) * len
      ctx.strokeStyle = css(bark)
      ctx.lineWidth = Math.max(1, (depthMax - depth + 1) * 1.6 * (W / 400))
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x2, y2)
      ctx.stroke()
      if (depth >= depthMax) {
        const n = Math.round(1 + 6 * v)
        for (let i = 0; i < 7; i++) {
          const ox = (r() - 0.5) * W * 0.05
          const oy = (r() - 0.5) * W * 0.05
          const rad = W * (0.012 + 0.012 * v) * (0.6 + r() * 0.6)
          const jit = r()
          if (i < n) leaves.push([x2 + ox, y2 + oy, rad, mix(darken(leafCol, 0.2), lighten(leafCol, 0.15), jit)])
        }
        return
      }
      const spread = 0.35 + r() * 0.25
      branch(x2, y2, len * (0.7 + r() * 0.1), a2 - spread, depth + 1)
      branch(x2, y2, len * (0.7 + r() * 0.1), a2 + spread, depth + 1)
      if (r() < 0.25 && depth > 1) branch(x2, y2, len * 0.6, a2 + (r() - 0.5) * 0.4, depth + 1)
    }
    branch(baseX, baseY, trunk, -Math.PI / 2, 1)
    for (const [x, y, rad, col] of leaves) {
      ctx.fillStyle = css(col, 0.85)
      ctx.beginPath()
      ctx.arc(x, y, rad, 0, Math.PI * 2)
      ctx.fill()
    }
    // fruit when thriving
    if (v > 0.7) {
      const fr = mulberry32(scene.seed + 9)
      for (let i = 0; i < Math.round((v - 0.7) * 30); i++) {
        const leaf = leaves[Math.floor(fr() * leaves.length)]
        if (!leaf) break
        ctx.fillStyle = css([220, 70, 60])
        ctx.beginPath()
        ctx.arc(leaf[0], leaf[1], W * 0.007, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  })

  // ---------- flowers (relationships) ----------
  of('flowers').forEach((a, slot) => {
    const v = g(a.v)
    const c = hex(a.color)
    const r = mulberry32(scene.seed + 400 + slot * 13)
    const count = Math.min(46, 12 + a.stage * 5)
    const items = Array.from({ length: count }, (_, i) => ({
      x: W * (0.03 + r() * 0.94),
      y: H * (0.8 + r() * 0.17),
      rank: r(),
      tint: r(),
      i,
    })).sort((p, q) => p.y - q.y)
    for (const f of items) {
      const depth = (f.y - H * 0.78) / (H * 0.2)
      const size = W * (0.008 + 0.012 * depth)
      const sway = Math.sin(t * 1.4 + f.i) * size * 0.4
      const stemH = size * 3.2
      ctx.strokeStyle = css([80, 120, 70])
      ctx.lineWidth = Math.max(1, size * 0.18)
      ctx.beginPath()
      ctx.moveTo(f.x, f.y)
      ctx.quadraticCurveTo(f.x, f.y - stemH * 0.5, f.x + sway, f.y - stemH)
      ctx.stroke()
      const hx = f.x + sway
      const hy = f.y - stemH
      if (f.rank < v) {
        const petal = mix(c, [255, 255, 255], f.tint * 0.35)
        ctx.fillStyle = css(petal)
        for (let p = 0; p < 5; p++) {
          const ang = (p / 5) * Math.PI * 2 + f.i
          ctx.beginPath()
          ctx.ellipse(hx + Math.cos(ang) * size * 0.6, hy + Math.sin(ang) * size * 0.6, size * 0.55, size * 0.35, ang, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.fillStyle = css([250, 210, 90])
        ctx.beginPath()
        ctx.arc(hx, hy, size * 0.3, 0, Math.PI * 2)
        ctx.fill()
      } else {
        ctx.fillStyle = css(mix([110, 140, 90], c, 0.25))
        ctx.beginPath()
        ctx.ellipse(hx, hy, size * 0.25, size * 0.4, 0, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  })

  // ---------- birds (play) ----------
  of('birds').forEach((a, slot) => {
    const v = g(a.v)
    const n = Math.round(10 * v)
    const r = mulberry32(scene.seed + 500 + slot)
    ctx.strokeStyle = css(darken(hex(a.color), 0.2))
    ctx.lineWidth = 1.6 * (W / 400)
    for (let i = 0; i < 10; i++) {
      const speed = 12 + r() * 18
      const off = r() * (W + 80)
      const y0 = H * (0.1 + r() * 0.3)
      const ph = r() * 6
      if (i >= n) continue
      const x = ((off + t * speed) % (W + 80)) - 40
      const y = y0 + Math.sin(t * 0.8 + ph) * 6
      const s = W * 0.018
      const flap = Math.sin(t * 6 + ph) * s * 0.45
      ctx.beginPath()
      ctx.moveTo(x - s, y - flap)
      ctx.quadraticCurveTo(x - s * 0.4, y - s * 0.2, x, y)
      ctx.quadraticCurveTo(x + s * 0.4, y - s * 0.2, x + s, y - flap)
      ctx.stroke()
    }
  })

  // ---------- vignette / paper ----------
  const vg = ctx.createRadialGradient(W / 2, H * 0.55, H * 0.3, W / 2, H * 0.55, H * 0.85)
  vg.addColorStop(0, 'rgba(0,0,0,0)')
  vg.addColorStop(1, 'rgba(40,30,20,0.22)')
  ctx.fillStyle = vg
  ctx.fillRect(0, 0, W, H)
}
