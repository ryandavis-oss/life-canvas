import type { Action, Entry, LifeArea } from './db'
import { addDays, diffDays, weekStart } from './dates'

export type EntryMap = Map<string, number>
export const ek = (actionId: string, date: string) => `${actionId}|${date}`

export function buildEntryMap(entries: Entry[]): EntryMap {
  const m: EntryMap = new Map()
  for (const e of entries) m.set(ek(e.actionId, e.date), e.value)
  return m
}

/** How much of one "occurrence" is expected on this date (weekly goals are spread evenly). */
export function plannedFor(a: Action, date: string): number {
  switch (a.rhythm.kind) {
    case 'daily':
      return 1
    case 'weekly':
      return Math.min(7, a.rhythm.times) / 7
    case 'days':
      return a.rhythm.days.includes(new Date(date + 'T12:00').getDay()) ? 1 : 0
  }
}

export function isScheduled(a: Action, date: string) {
  return a.rhythm.kind !== 'days' || plannedFor(a, date) > 0
}

/** 0..1 completion of a single entry value */
export function progress(a: Action, value: number | undefined): number {
  if (!value) return 0
  if (a.type === 'check') return 1
  return Math.min(1, value / Math.max(1, a.target))
}

export function weekCount(a: Action, date: string, map: EntryMap) {
  const start = weekStart(date)
  let n = 0
  for (let i = 0; i < 7; i++) if (progress(a, map.get(ek(a.id, addDays(start, i)))) > 0) n++
  return n
}

function areaDay(actions: Action[], map: EntryMap, date: string) {
  let plan = 0
  let inv = 0
  for (const a of actions) {
    plan += a.weight * plannedFor(a, date)
    inv += a.weight * progress(a, map.get(ek(a.id, date)))
  }
  return { plan, inv }
}

const HALF_LIFE = 7
const WINDOW = 28

/**
 * Vitality: how well recent days reflect this area's intentions (0..1).
 * Recent days count more (7-day half-life), and one good day helps quickly.
 * Today never counts against you – only for you.
 */
export function vitalityAt(
  area: LifeArea,
  actions: Action[],
  map: EntryMap,
  date: string,
  today: string,
): number {
  const created = area.createdAt
  let num = 0
  let den = 0
  for (let age = 0; age < WINDOW; age++) {
    const d = addDays(date, -age)
    if (d < created) break
    const w = Math.pow(0.5, age / HALF_LIFE)
    let { plan, inv } = areaDay(actions, map, d)
    if (d === today) plan = Math.min(plan, inv)
    num += w * inv
    den += w * plan
  }
  if (den <= 0) return num > 0 ? 1 : 0
  return Math.min(1, num / den)
}

export const STAGES = [
  { at: 0, name: 'Seed' },
  { at: 3, name: 'Sprout' },
  { at: 10, name: 'Seedling' },
  { at: 25, name: 'Sapling' },
  { at: 60, name: 'Growing' },
  { at: 120, name: 'Flourishing' },
  { at: 250, name: 'Ancient' },
]

export function stageFor(growth: number) {
  let i = 0
  while (i + 1 < STAGES.length && growth >= STAGES[i + 1].at) i++
  const next = STAGES[i + 1]
  return { stage: i, name: STAGES[i].name, next: next ? next.at : null }
}

export interface AreaScore {
  area: LifeArea
  actions: Action[]
  vitality: number
  weekAgo: number
  trend: number
  growth: number
  stage: number
  stageName: string
  nextStageAt: number | null
  lastActive: string | null
  daysQuiet: number
}

export function scoreArea(
  area: LifeArea,
  actions: Action[],
  entries: Entry[],
  map: EntryMap,
  today: string,
): AreaScore {
  const byId = new Map(actions.map((a) => [a.id, a]))
  let growth = 0
  let lastActive: string | null = null
  for (const e of entries) {
    const a = byId.get(e.actionId)
    if (!a) continue
    const p = progress(a, e.value)
    if (p <= 0) continue
    growth += a.weight * p
    if (!lastActive || e.date > lastActive) lastActive = e.date
  }
  const vitality = vitalityAt(area, actions, map, today, today)
  const weekAgo = vitalityAt(area, actions, map, addDays(today, -7), today)
  const st = stageFor(growth)
  return {
    area,
    actions,
    vitality,
    weekAgo,
    trend: vitality - weekAgo,
    growth,
    stage: st.stage,
    stageName: st.name,
    nextStageAt: st.next,
    lastActive,
    daysQuiet: lastActive ? diffDays(today, lastActive) : diffDays(today, area.createdAt),
  }
}

/** Per-day fraction invested for an area (for the tapestry) */
export function dayFraction(actions: Action[], map: EntryMap, date: string) {
  const { plan, inv } = areaDay(actions, map, date)
  if (inv <= 0) return 0
  return Math.min(1, plan > 0 ? inv / Math.max(plan, 0.5) : 1)
}
