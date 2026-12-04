import { useState } from 'react'
import { db, ELEMENTS, uid, type Action, type ElementKind, type LifeArea, type Rhythm } from '../lib/db'
import { DAY_LETTERS } from '../lib/dates'
import { PRESETS, describeRhythm, describeTarget } from '../lib/presets'
import type { Life } from '../lib/useLife'

export function Areas({ life }: { life: Life }) {
  const [open, setOpen] = useState<string | null>(null)
  const unused = PRESETS.filter((p) => !life.areas.some((a) => a.name === p.name))

  const addArea = async (presetKey?: string) => {
    const p = PRESETS.find((x) => x.key === presetKey)
    const id = uid()
    await db.areas.add({
      id,
      name: p?.name ?? 'New area',
      vision: p?.vision ?? 'I am someone who…',
      color: p?.color ?? '#8a6fb0',
      element: p?.element ?? 'flowers',
      weight: 2,
      order: life.areas.length,
      createdAt: life.today,
    })
    if (p)
      await db.actions.bulkAdd(
        p.actions.slice(0, 2).map((a, i) => ({ id: uid(), areaId: id, ...a, weight: 1, order: i, createdAt: life.today })),
      )
    setOpen(id)
  }

  return (
    <div className="space-y-4">
      <header>
        <h1 className="font-serif text-2xl">The life I want</h1>
        <p className="text-sm text-ink/60">Your areas, what each one means to you, and the small actions that build it.</p>
      </header>
      {life.areas.map((a) => (
        <AreaEditor
          key={a.id}
          area={a}
          actions={life.actions.filter((x) => x.areaId === a.id)}
          open={open === a.id}
          onToggle={() => setOpen(open === a.id ? null : a.id)}
          today={life.today}
        />
      ))}
      <div className="card space-y-2">
        <h2 className="font-serif text-lg">Add an area</h2>
        <div className="flex flex-wrap gap-2">
          {unused.map((p) => (
            <button key={p.key} className="chip" onClick={() => addArea(p.key)}>
              + {p.name}
            </button>
          ))}
          <button className="chip" onClick={() => addArea()}>
            + Your own
          </button>
        </div>
      </div>
    </div>
  )
}

function AreaEditor({
  area,
  actions,
  open,
  onToggle,
  today,
}: {
  area: LifeArea
  actions: Action[]
  open: boolean
  onToggle: () => void
  today: string
}) {
  const upd = (patch: Partial<LifeArea>) => db.areas.update(area.id, patch)
  return (
    <section className="card">
      <button className="flex w-full items-center gap-2 text-left" onClick={onToggle}>
        <span className="h-3 w-3 rounded-full" style={{ background: area.color }} />
        <span className="flex-1 font-serif text-lg">{area.name}</span>
        <span className="text-xs text-ink/50">{actions.length} actions</span>
        <span className="text-ink/40">{open ? '▾' : '▸'}</span>
      </button>
      {!open && <p className="mt-1 text-sm text-ink/60 italic">{area.vision}</p>}
      {open && (
        <div className="mt-4 space-y-4">
          <label className="block">
            <span className="label">Name</span>
            <input className="input" defaultValue={area.name} onBlur={(e) => upd({ name: e.target.value || area.name })} />
          </label>
          <label className="block">
            <span className="label">Vision: who you are becoming</span>
            <textarea className="input" defaultValue={area.vision} onBlur={(e) => upd({ vision: e.target.value })} />
          </label>
          <div className="grid grid-cols-[1fr_auto] gap-3">
            <label className="block">
              <span className="label">In the picture, this is…</span>
              <select
                className="input"
                value={area.element}
                onChange={(e) => upd({ element: e.target.value as ElementKind })}
              >
                {ELEMENTS.map((el) => (
                  <option key={el.kind} value={el.kind}>
                    {el.label}: {el.meaning}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label">Color</span>
              <input
                type="color"
                className="h-11 w-14 rounded-lg border border-ink/10 bg-white"
                value={area.color}
                onChange={(e) => upd({ color: e.target.value })}
              />
            </label>
          </div>
          <label className="block">
            <span className="label">How central is this to the life you want? ({area.weight}/5)</span>
            <input
              type="range"
              min={1}
              max={5}
              value={area.weight}
              onChange={(e) => upd({ weight: Number(e.target.value) })}
              className="w-full accent-[#b0703a]"
            />
          </label>

          <div>
            <span className="label">Actions</span>
            <ul className="space-y-2">
              {actions.map((a) => (
                <ActionEditor key={a.id} a={a} />
              ))}
            </ul>
            <button
              className="chip mt-2"
              onClick={() =>
                db.actions.add({
                  id: uid(),
                  areaId: area.id,
                  name: 'New action',
                  type: 'check',
                  target: 1,
                  rhythm: { kind: 'daily' },
                  weight: 1,
                  order: actions.length,
                  createdAt: today,
                })
              }
            >
              + Add action
            </button>
          </div>
          <button
            className="text-sm text-ink/50 underline"
            onClick={() => {
              if (confirm(`Put "${area.name}" away? Its history stays in your backup, but it leaves the picture.`))
                upd({ archived: true })
            }}
          >
            Remove this area
          </button>
        </div>
      )}
    </section>
  )
}

function ActionEditor({ a }: { a: Action }) {
  const [edit, setEdit] = useState(false)
  const upd = (patch: Partial<Action>) => db.actions.update(a.id, patch)
  if (!edit)
    return (
      <li className="flex items-center gap-2 rounded-xl bg-ink/[0.03] px-3 py-2">
        <div className="flex-1">
          <div>{a.name}</div>
          <div className="text-xs text-ink/50">
            {[describeTarget(a), describeRhythm(a.rhythm)].filter(Boolean).join(' · ')}
          </div>
        </div>
        <button className="text-sm text-ink/50" onClick={() => setEdit(true)}>
          Edit
        </button>
      </li>
    )
  const setRhythm = (r: Rhythm) => upd({ rhythm: r })
  return (
    <li className="space-y-2 rounded-xl bg-ink/[0.05] p-3">
      <input className="input" defaultValue={a.name} onBlur={(e) => upd({ name: e.target.value || a.name })} />
      <div className="grid grid-cols-3 gap-2">
        <select className="input" value={a.type} onChange={(e) => upd({ type: e.target.value as Action['type'] })}>
          <option value="check">Yes / no</option>
          <option value="count">Count</option>
          <option value="duration">Minutes</option>
        </select>
        {a.type !== 'check' && (
          <>
            <input
              className="input"
              type="number"
              min={1}
              defaultValue={a.target}
              onBlur={(e) => upd({ target: Math.max(1, Number(e.target.value) || 1) })}
            />
            <input
              className="input"
              placeholder="unit"
              defaultValue={a.unit ?? (a.type === 'duration' ? 'min' : '')}
              onBlur={(e) => upd({ unit: e.target.value })}
            />
          </>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <select
          className="input w-auto"
          value={a.rhythm.kind}
          onChange={(e) => {
            const k = e.target.value
            setRhythm(k === 'daily' ? { kind: 'daily' } : k === 'weekly' ? { kind: 'weekly', times: 3 } : { kind: 'days', days: [1, 3, 5] })
          }}
        >
          <option value="daily">Every day</option>
          <option value="weekly">Times per week</option>
          <option value="days">Specific days</option>
        </select>
        {a.rhythm.kind === 'weekly' && (
          <input
            className="input w-20"
            type="number"
            min={1}
            max={7}
            value={a.rhythm.times}
            onChange={(e) => setRhythm({ kind: 'weekly', times: Math.min(7, Math.max(1, Number(e.target.value) || 1)) })}
          />
        )}
        {a.rhythm.kind === 'days' &&
          DAY_LETTERS.map((l, d) => {
            const days = a.rhythm.kind === 'days' ? a.rhythm.days : []
            const on = days.includes(d)
            return (
              <button
                key={d}
                className={`h-8 w-8 rounded-full text-sm ${on ? 'bg-ink text-paper' : 'bg-ink/10'}`}
                onClick={() => setRhythm({ kind: 'days', days: on ? days.filter((x) => x !== d) : [...days, d].sort() })}
              >
                {l}
              </button>
            )
          })}
      </div>
      <div className="flex justify-between">
        <button className="text-sm text-ink/50 underline" onClick={() => upd({ archived: true })}>
          Remove
        </button>
        <button className="btn-primary px-4 py-1.5 text-sm" onClick={() => setEdit(false)}>
          Done
        </button>
      </div>
    </li>
  )
}
