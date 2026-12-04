import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { bumpEntry, db, setEntry, type Action } from '../lib/db'
import { addDays, prettyDate } from '../lib/dates'
import { describeTarget } from '../lib/presets'
import { ek, isScheduled, progress, weekCount } from '../lib/scoring'
import type { Life } from '../lib/useLife'

export function Today({ life }: { life: Life }) {
  const [date, setDate] = useState(life.today)
  const isToday = date === life.today
  const note = useLiveQuery(() => db.notes.get(date), [date])

  const groups = life.scores
    .map((s) => ({ s, acts: s.actions.filter((a) => isScheduled(a, date)) }))
    .filter((g) => g.acts.length)

  const investedAreas = groups.filter((g) => g.acts.some((a) => progress(a, life.map.get(ek(a.id, date))) > 0)).length

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between">
        <button className="btn-ghost" onClick={() => setDate(addDays(date, -1))} aria-label="Previous day">
          ‹
        </button>
        <div className="text-center">
          <div className="text-xs uppercase tracking-widest text-ink/50">{isToday ? 'Today' : 'Looking back'}</div>
          <div className="font-serif text-xl">{prettyDate(date)}</div>
        </div>
        <button
          className="btn-ghost disabled:opacity-20"
          disabled={isToday}
          onClick={() => setDate(addDays(date, 1))}
          aria-label="Next day"
        >
          ›
        </button>
      </header>

      <p className="text-center text-sm text-ink/70">
        {investedAreas === 0
          ? isToday
            ? 'A fresh page. What will you invest in today?'
            : 'Nothing logged this day. You can fill it in now.'
          : `You've invested in ${investedAreas} of ${groups.length} areas${isToday ? ' today' : ''}. Every one counts.`}
      </p>

      {groups.map(({ s, acts }) => (
        <section key={s.area.id} className="card">
          <div className="mb-3 flex items-center gap-2">
            <span className="h-3 w-3 rounded-full" style={{ background: s.area.color }} />
            <h2 className="font-serif text-lg">{s.area.name}</h2>
          </div>
          <ul className="space-y-2">
            {acts.map((a) => (
              <ActionRow key={a.id} a={a} date={date} life={life} color={s.area.color} />
            ))}
          </ul>
        </section>
      ))}

      <section className="card">
        <h2 className="mb-2 font-serif text-lg">Reflection</h2>
        <textarea
          key={date}
          className="input min-h-20"
          placeholder="One line about today (optional)"
          defaultValue={note?.text ?? ''}
          onBlur={(e) => {
            const text = e.target.value.trim()
            if (text) db.notes.put({ date, text })
            else db.notes.delete(date)
          }}
        />
      </section>
    </div>
  )
}

function ActionRow({ a, date, life, color }: { a: Action; date: string; life: Life; color: string }) {
  const value = life.map.get(ek(a.id, date)) ?? 0
  const p = progress(a, value)
  const done = p >= 1
  const set = (v: number) => setEntry(a.id, date, Math.max(0, v))
  const step = a.type === 'duration' ? 5 : 1
  const wk = a.rhythm.kind === 'weekly' ? weekCount(a, date, life.map) : null

  return (
    <li
      className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors"
      style={{ background: p > 0 ? `${color}1f` : 'rgba(0,0,0,0.03)' }}
    >
      {a.type === 'check' ? (
        <button
          onClick={() => set(done ? 0 : 1)}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-white transition-all active:scale-90"
          style={{ borderColor: color, background: done ? color : 'transparent' }}
          aria-label={done ? `Undo ${a.name}` : `Mark ${a.name} done`}
        >
          {done ? '✓' : ''}
        </button>
      ) : (
        <div className="relative h-8 w-8 shrink-0">
          <svg viewBox="0 0 36 36" className="h-8 w-8 -rotate-90">
            <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(0,0,0,0.1)" strokeWidth="4" />
            {p > 0 && <circle
              cx="18"
              cy="18"
              r="15"
              fill="none"
              stroke={color}
              strokeWidth="4"
              strokeDasharray={`${p * 94.2} 94.2`}
              strokeLinecap="round"
            />}
          </svg>
        </div>
      )}
      <button
        className="min-w-0 flex-1 text-left"
        onClick={() => (a.type === 'check' ? set(done ? 0 : 1) : bumpEntry(a.id, date, step))}
      >
        <div className="truncate">{a.name}</div>
        <div className="text-xs text-ink/50">
          {a.type !== 'check' && `${value} / ${describeTarget(a)}`}
          {wk !== null && `${a.type !== 'check' ? ' · ' : ''}${wk} of ${a.rhythm.kind === 'weekly' ? a.rhythm.times : ''} this week`}
        </div>
      </button>
      {a.type !== 'check' && (
        <div className="flex items-center gap-1">
          <button className="stepper" onClick={() => bumpEntry(a.id, date, -step)} aria-label="Less">
            −
          </button>
          <button className="stepper" onClick={() => bumpEntry(a.id, date, step)} aria-label="More">
            +
          </button>
        </div>
      )}
    </li>
  )
}
