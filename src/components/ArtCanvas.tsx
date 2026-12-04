import { useEffect, useRef, useState } from 'react'
import { easeOut } from '../art/util'

type Draw = (ctx: CanvasRenderingContext2D, W: number, H: number, t: number, grow: number) => void

/**
 * Responsive, DPR-aware animated canvas. `aspect` = height / width, or `heightFor` for dynamic height.
 * `replayKey` restarts the growth animation when it changes.
 */
export function ArtCanvas({
  draw,
  aspect = 1.25,
  heightFor,
  replayKey,
  className = '',
}: {
  draw: Draw
  aspect?: number
  heightFor?: (w: number) => number
  replayKey?: string
  className?: string
}) {
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const drawRef = useRef(draw)
  drawRef.current = draw
  const [w, setW] = useState(0)

  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(el.clientWidth))
    ro.observe(el)
    setW(el.clientWidth)
    return () => ro.disconnect()
  }, [])

  const h = w ? (heightFor ? heightFor(w) : Math.round(w * aspect)) : 0

  useEffect(() => {
    const c = canvas.current
    if (!c || !w) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    c.width = Math.round(w * dpr)
    c.height = Math.round(h * dpr)
    const ctx = c.getContext('2d')!
    let raf = 0
    const start = performance.now()
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const frame = (now: number) => {
      const t = (now - start) / 1000
      const grow = reduce ? 1 : easeOut(t / 1.8)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      drawRef.current(ctx, w, h, reduce ? 0 : t, grow)
      if (!reduce) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [w, h, replayKey])

  return (
    <div ref={wrap} className={className}>
      <canvas ref={canvas} style={{ width: '100%', height: h, display: 'block' }} />
    </div>
  )
}
