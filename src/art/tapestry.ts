import { css, darken, hex, mix, type RGB } from './util'

export interface TapDay {
  date: string
  weekday: number // 0 = Monday
  isToday: boolean
  threads: { color: string; amount: number }[]
}

export const TAP_PAD = 14

export function tapestryHeight(W: number, days: TapDay[]) {
  if (!days.length) return 120
  const cell = (W - TAP_PAD * 2) / 7
  const rows = Math.ceil((days[0].weekday + days.length) / 7)
  return rows * cell + TAP_PAD * 2
}

/**
 * A woven record of every day: each row is a week, each cell a day,
 * each colored weft thread one life area – brighter the more you invested.
 * It only ever grows.
 */
export function drawTapestry(ctx: CanvasRenderingContext2D, W: number, H: number, days: TapDay[], t: number) {
  const linen: RGB = [238, 230, 214]
  ctx.fillStyle = css([226, 216, 196])
  ctx.fillRect(0, 0, W, H)
  const cell = (W - TAP_PAD * 2) / 7
  const offset = days.length ? days[0].weekday : 0
  days.forEach((d, i) => {
    const slot = i + offset
    const gap = 1.5
    const cx = TAP_PAD + (slot % 7) * cell + gap
    const cy = TAP_PAD + Math.floor(slot / 7) * cell + gap
    const k = Math.max(1, d.threads.length)
    const size = cell - gap * 2
    const band = size / k
    for (let j = 0; j < k; j++) {
      const th = d.threads[j]
      const col = th ? mix(linen, hex(th.color), 0.12 + 0.88 * th.amount) : linen
      ctx.fillStyle = css(th && th.amount === 0 ? linen : col)
      ctx.fillRect(cx, cy + j * band, size, band + 0.5)
      // over-under weave texture
      const step = Math.max(3, size / 9)
      for (let x = 0; x < size; x += step) {
        const over = (Math.floor(x / step) + j) % 2 === 0
        ctx.fillStyle = over ? 'rgba(255,255,255,0.16)' : 'rgba(60,40,20,0.08)'
        ctx.fillRect(cx + x, cy + j * band, step * 0.5, band)
      }
    }
    // warp line separation
    ctx.strokeStyle = 'rgba(90,70,50,0.12)'
    ctx.lineWidth = 1
    ctx.strokeRect(cx + 0.5, cy + 0.5, size - 1, size - 1)
    if (d.isToday) {
      ctx.strokeStyle = css(darken([200, 120, 60], 0.1), 0.6 + 0.4 * Math.sin(t * 2.5))
      ctx.lineWidth = 2.5
      ctx.strokeRect(cx + 1.5, cy + 1.5, size - 3, size - 3)
    }
  })
  // fringe
  ctx.strokeStyle = 'rgba(120,95,70,0.35)'
  ctx.lineWidth = 1
  for (let x = TAP_PAD; x < W - TAP_PAD; x += 4) {
    ctx.beginPath()
    ctx.moveTo(x, H - TAP_PAD)
    ctx.lineTo(x + Math.sin(x) * 1.5, H - 2)
    ctx.stroke()
  }
}
