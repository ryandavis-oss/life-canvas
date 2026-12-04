import Dexie, { type EntityTable, type Table } from 'dexie'

export type ElementKind =
  | 'sky'
  | 'tree'
  | 'flowers'
  | 'river'
  | 'tower'
  | 'mountains'
  | 'stars'
  | 'birds'

export const ELEMENTS: { kind: ElementKind; label: string; meaning: string }[] = [
  { kind: 'tree', label: 'Tree', meaning: 'grows taller and fuller' },
  { kind: 'sky', label: 'Sky', meaning: 'clears and brightens as the sun rises' },
  { kind: 'flowers', label: 'Meadow', meaning: 'bursts into bloom' },
  { kind: 'tower', label: 'Tower', meaning: 'rises block by block, its windows lighting up' },
  { kind: 'river', label: 'River', meaning: 'flows wider and brighter' },
  { kind: 'stars', label: 'Night sky', meaning: 'fills with stars' },
  { kind: 'mountains', label: 'Mountain range', meaning: 'rises in color on the horizon' },
  { kind: 'birds', label: 'Flock', meaning: 'takes flight' },
]

export interface LifeArea {
  id: string
  name: string
  vision: string
  color: string
  element: ElementKind
  weight: number
  order: number
  createdAt: string
  archived?: boolean
}

export type ActionType = 'check' | 'count' | 'duration'

export type Rhythm =
  | { kind: 'daily' }
  | { kind: 'weekly'; times: number }
  | { kind: 'days'; days: number[] } // 0 = Sunday

export interface Action {
  id: string
  areaId: string
  name: string
  type: ActionType
  target: number
  unit?: string
  rhythm: Rhythm
  weight: number
  order: number
  createdAt: string
  archived?: boolean
}

export interface Entry {
  actionId: string
  date: string
  value: number
}

export interface DayNote {
  date: string
  text: string
}

export interface Meta {
  key: string
  value: unknown
}

export const db = new Dexie('life-canvas') as Dexie & {
  areas: EntityTable<LifeArea, 'id'>
  actions: EntityTable<Action, 'id'>
  entries: Table<Entry, [string, string]>
  notes: EntityTable<DayNote, 'date'>
  meta: EntityTable<Meta, 'key'>
}

db.version(1).stores({
  areas: 'id, order',
  actions: 'id, areaId, order',
  entries: '[actionId+date], date, actionId',
  notes: 'date',
  meta: 'key',
})

// crypto.randomUUID is unavailable on plain-http LAN addresses, so roll our own.
export const uid = () =>
  Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

export async function setEntry(actionId: string, date: string, value: number) {
  if (value <= 0) await db.entries.delete([actionId, date])
  else await db.entries.put({ actionId, date, value })
}

/** Atomic increment so rapid taps never read a stale value */
export async function bumpEntry(actionId: string, date: string, delta: number) {
  await db.transaction('rw', db.entries, async () => {
    const cur = (await db.entries.get([actionId, date]))?.value ?? 0
    const next = Math.max(0, cur + delta)
    if (next <= 0) await db.entries.delete([actionId, date])
    else await db.entries.put({ actionId, date, value: next })
  })
}

export async function exportAll() {
  return {
    app: 'life-canvas',
    version: 1,
    exportedAt: new Date().toISOString(),
    areas: await db.areas.toArray(),
    actions: await db.actions.toArray(),
    entries: await db.entries.toArray(),
    notes: await db.notes.toArray(),
  }
}

export async function importAll(data: Awaited<ReturnType<typeof exportAll>>) {
  if (data?.app !== 'life-canvas') throw new Error('Not a Life Canvas backup file')
  await db.transaction('rw', [db.areas, db.actions, db.entries, db.notes], async () => {
    await Promise.all([db.areas.clear(), db.actions.clear(), db.entries.clear(), db.notes.clear()])
    await db.areas.bulkPut(data.areas)
    await db.actions.bulkPut(data.actions)
    await db.entries.bulkPut(data.entries)
    await db.notes.bulkPut(data.notes)
  })
}

export async function resetAll() {
  await db.transaction('rw', [db.areas, db.actions, db.entries, db.notes], async () => {
    await Promise.all([db.areas.clear(), db.actions.clear(), db.entries.clear(), db.notes.clear()])
  })
}
