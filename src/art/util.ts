export type RGB = [number, number, number]

export function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const hashString = (s: string) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

export const hex = (c: string): RGB => {
  const n = parseInt(c.replace('#', '').padEnd(6, '0').slice(0, 6), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export const mix = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]

export const css = (c: RGB, alpha = 1) =>
  `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${alpha})`

const luma = (c: RGB) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]

/** Full color at v=1, a soft washed-out grey version at v=0 */
export const vivid = (c: RGB, v: number): RGB => {
  const l = luma(c)
  const muted = mix([l, l, l], [200, 196, 188], 0.35)
  return mix(muted, c, Math.max(0, Math.min(1, v)))
}

export const darken = (c: RGB, t: number): RGB => mix(c, [20, 18, 30], t)
export const lighten = (c: RGB, t: number): RGB => mix(c, [255, 255, 255], t)

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x))
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3)
