import { db, uid, type Action, type Entry, type LifeArea } from './db'
import { addDays, todayKey } from './dates'
import { PRESETS } from './presets'
import { plannedFor } from './scoring'
import { mulberry32 } from '../art/util'

/**
 * Replaces everything with ~75 days of a plausible life, so the art has something to show:
 * Body ramping up, Spirit steady, Relationships fading lately, Craft growing, Mind patchy, Rest decent.
 */
export async function loadDemo() {
  const rand = mulberry32(42)
  const today = todayKey()
  const start = addDays(today, -75)
  const keys = ['body', 'spirit', 'relationships', 'craft', 'mind', 'rest']
  // probability of doing an action, as a function of p = 0 (start) .. 1 (today)
  const curves: Record<string, (p: number) => number> = {
    body: (p) => 0.25 + 0.6 * p,
    spirit: () => 0.7,
    relationships: (p) => (p < 0.75 ? 0.75 : 0.15),
    craft: (p) => 0.2 + 0.5 * p,
    mind: (p) => 0.45 + 0.25 * Math.sin(p * 9),
    rest: () => 0.6,
  }
  const areas: LifeArea[] = []
  const actions: Action[] = []
  const entries: Entry[] = []
  keys.forEach((k, i) => {
    const p = PRESETS.find((x) => x.key === k)!
    const area: LifeArea = {
      id: uid(),
      name: p.name,
      vision: p.vision,
      color: p.color,
      element: p.element,
      weight: k === 'relationships' || k === 'spirit' ? 3 : 2,
      order: i,
      createdAt: start,
    }
    areas.push(area)
    p.actions.forEach((pa, j) => {
      actions.push({
        id: uid(),
        areaId: area.id,
        ...pa,
        weight: 1,
        order: j,
        createdAt: start,
      })
    })
  })
  for (let d = 0; d <= 75; d++) {
    const date = addDays(start, d)
    if (date === today) continue
    const prog = d / 75
    for (const a of actions) {
      const area = areas.find((x) => x.id === a.areaId)!
      const key = keys[area.order]
      const chance = curves[key](prog) * Math.min(1, plannedFor(a, date) * 1.4)
      if (rand() < chance) {
        const value =
          a.type === 'check' ? 1 : Math.max(1, Math.round(a.target * (0.5 + rand() * 0.7)))
        entries.push({ actionId: a.id, date, value })
      }
    }
  }
  await db.transaction('rw', [db.areas, db.actions, db.entries, db.notes], async () => {
    await Promise.all([db.areas.clear(), db.actions.clear(), db.entries.clear(), db.notes.clear()])
    await db.areas.bulkAdd(areas)
    await db.actions.bulkAdd(actions)
    await db.entries.bulkAdd(entries)
  })
}
