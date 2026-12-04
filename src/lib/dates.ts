export const toKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export const fromKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const todayKey = () => toKey(new Date())

export const addDays = (k: string, n: number) => {
  const d = fromKey(k)
  d.setDate(d.getDate() + n)
  return toKey(d)
}

export const diffDays = (a: string, b: string) =>
  Math.round((fromKey(a).getTime() - fromKey(b).getTime()) / 86400000)

export const weekday = (k: string) => fromKey(k).getDay()

/** Monday of the week containing k */
export const weekStart = (k: string) => addDays(k, -((weekday(k) + 6) % 7))

export const prettyDate = (k: string) =>
  fromKey(k).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })

export const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
