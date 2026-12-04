import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo, useState } from 'react'
import { db } from './db'
import { todayKey } from './dates'
import { buildEntryMap, scoreArea, type AreaScore } from './scoring'

/** Re-renders when the calendar day changes (app left open overnight). */
export function useToday() {
  const [t, setT] = useState(todayKey())
  useEffect(() => {
    const id = setInterval(() => setT(todayKey()), 60_000)
    const onVis = () => setT(todayKey())
    document.addEventListener('visibilitychange', onVis)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])
  return t
}

export function useLife() {
  const today = useToday()
  const areas = useLiveQuery(() => db.areas.orderBy('order').toArray(), [])
  const actions = useLiveQuery(() => db.actions.orderBy('order').toArray(), [])
  const entries = useLiveQuery(() => db.entries.toArray(), [])

  return useMemo(() => {
    if (!areas || !actions || !entries) return null
    const activeAreas = areas.filter((a) => !a.archived)
    const activeActions = actions.filter((a) => !a.archived)
    const map = buildEntryMap(entries)
    const scores: AreaScore[] = activeAreas.map((area) => {
      const acts = activeActions.filter((a) => a.areaId === area.id)
      const ids = new Set(acts.map((a) => a.id))
      return scoreArea(area, acts, entries.filter((e) => ids.has(e.actionId)), map, today)
    })
    const totalW = scores.reduce((s, x) => s + x.area.weight, 0) || 1
    const overall = scores.reduce((s, x) => s + x.vitality * x.area.weight, 0) / totalW
    return { today, areas: activeAreas, actions: activeActions, entries, map, scores, overall }
  }, [areas, actions, entries, today])
}

export type Life = NonNullable<ReturnType<typeof useLife>>
