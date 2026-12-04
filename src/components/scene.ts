import type { Scene } from '../art/garden'
import type { TapDay } from '../art/tapestry'
import { addDays, weekday } from '../lib/dates'
import { dayFraction } from '../lib/scoring'
import type { Life } from '../lib/useLife'

export const SEED = 7331

/** Never fully dead: a dormant area still shows a little life. */
export const display = (v: number) => 0.1 + 0.9 * v

export function gardenScene(life: Life): Scene {
  return {
    seed: SEED,
    overall: display(life.overall),
    areas: life.scores.map((s) => ({
      id: s.area.id,
      element: s.area.element,
      color: s.area.color,
      v: display(s.vitality),
      stage: s.stage,
    })),
  }
}

export function visionScene(
  areas: { id: string; element: Scene['areas'][number]['element']; color: string }[],
): Scene {
  return {
    seed: SEED,
    overall: 1,
    areas: areas.map((a) => ({ id: a.id, element: a.element, color: a.color, v: 1, stage: 6 })),
  }
}

export function tapestryDays(life: Life): TapDay[] {
  if (!life.areas.length) return []
  const first = life.areas.reduce((m, a) => (a.createdAt < m ? a.createdAt : m), life.today)
  const start = first < addDays(life.today, -364) ? addDays(life.today, -364) : first
  const days: TapDay[] = []
  for (let d = start; d <= life.today; d = addDays(d, 1)) {
    days.push({
      date: d,
      weekday: (weekday(d) + 6) % 7,
      isToday: d === life.today,
      threads: life.scores.map((s) => ({
        color: s.area.color,
        amount: d < s.area.createdAt ? 0 : dayFraction(s.actions, life.map, d),
      })),
    })
  }
  return days
}
