import { useMemo, useState } from 'react'
import { drawGarden } from '../art/garden'
import { db, ELEMENTS, uid, type ElementKind } from '../lib/db'
import { loadDemo } from '../lib/demo'
import { todayKey } from '../lib/dates'
import { PRESETS, describeRhythm, describeTarget, type PresetAction } from '../lib/presets'
import { ArtCanvas } from './ArtCanvas'
import { visionScene } from './scene'

interface DraftArea {
  key: string
  name: string
  vision: string
  color: string
  element: ElementKind
  weight: number
  actions: (PresetAction & { on: boolean })[]
}

const fromPreset = (key: string): DraftArea => {
  const p = PRESETS.find((x) => x.key === key)!
  return { ...p, weight: 3, actions: p.actions.map((a, i) => ({ ...a, on: i < 3 })) }
}

export function Onboarding() {
  const [step, setStep] = useState(0) // 0 intro, 1 choose, 2..n+1 per-area, n+2 reveal
  const [drafts, setDrafts] = useState<DraftArea[]>([])
  const [custom, setCustom] = useState('')

  const toggle = (key: string) =>
    setDrafts((d) => (d.some((x) => x.key === key) ? d.filter((x) => x.key !== key) : [...d, fromPreset(key)]))

  const addCustom = () => {
    const name = custom.trim()
    if (!name) return
    const used = new Set(drafts.map((d) => d.element))
    const el = ELEMENTS.find((e) => !used.has(e.kind))?.kind ?? 'flowers'
    setDrafts((d) => [
      ...d,
      { key: uid(), name, vision: `I am someone who…`, color: '#8a6fb0', element: el, weight: 3, actions: [] },
    ])
    setCustom('')
  }

  const areaIdx = step - 2
  const revealStep = drafts.length + 2
  const update = (i: number, patch: Partial<DraftArea>) =>
    setDrafts((d) => d.map((x, j) => (j === i ? { ...x, ...patch } : x)))

  const scene = useMemo(
    () => visionScene(drafts.map((d) => ({ id: d.key, element: d.element, color: d.color }))),
    [drafts],
  )

  const finish = async () => {
    const today = todayKey()
    await db.transaction('rw', [db.areas, db.actions], async () => {
      for (const [i, d] of drafts.entries()) {
        const id = uid()
        await db.areas.add({
          id,
          name: d.name,
          vision: d.vision,
          color: d.color,
          element: d.element,
          weight: d.weight,
          order: i,
          createdAt: today,
        })
        const acts = d.actions.filter((a) => a.on)
        await db.actions.bulkAdd(
          (acts.length ? acts : [{ name: `Invested in ${d.name.toLowerCase()}`, type: 'check', target: 1, rhythm: { kind: 'daily' } } as PresetAction]).map(
            ({ name, type, target, unit, rhythm }, j) => ({
              id: uid(),
              areaId: id,
              name,
              type,
              target,
              unit,
              rhythm,
              weight: 1,
              order: j,
              createdAt: today,
            }),
          ),
        )
      }
    })
  }

  return (
    <div className="mx-auto max-w-md px-5 pt-[max(2rem,env(safe-area-inset-top))] pb-16">
      {step === 0 && (
        <div className="space-y-6 pt-10 text-center">
          <h1 className="font-serif text-4xl">Life Canvas</h1>
          <p className="font-serif text-lg text-ink/80 italic">
            We are the sum total of how we spend our days.
          </p>
          <p className="text-ink/70">
            Describe the life you want to live. Choose the small, everyday actions that build it. Then watch your days
            paint the picture, one check-in at a time.
          </p>
          <p className="text-sm text-ink/60">No guilt, no streaks to break. Just an honest picture that grows with you.</p>
          <button className="btn-primary w-full" onClick={() => setStep(1)}>
            Begin
          </button>
          <button className="text-sm text-ink/50 underline" onClick={() => loadDemo()}>
            or explore with a sample life first
          </button>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-5">
          <Progress step={1} total={revealStep} />
          <h1 className="font-serif text-2xl">What makes up the life you want?</h1>
          <p className="text-sm text-ink/60">Pick the areas that matter. You can change these any time.</p>
          <div className="grid grid-cols-2 gap-3">
            {PRESETS.map((p) => {
              const on = drafts.some((d) => d.key === p.key)
              return (
                <button
                  key={p.key}
                  onClick={() => toggle(p.key)}
                  className={`rounded-2xl border-2 p-3 text-left transition-all ${on ? 'bg-white shadow' : 'border-transparent bg-ink/5'}`}
                  style={{ borderColor: on ? p.color : undefined }}
                >
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full" style={{ background: p.color }} />
                    <span className="font-serif">{p.name}</span>
                  </div>
                  <div className="mt-1 text-xs text-ink/60">{p.blurb}</div>
                </button>
              )
            })}
          </div>
          {drafts
            .filter((d) => !PRESETS.some((p) => p.key === d.key))
            .map((d) => (
              <div key={d.key} className="chip inline-block">
                {d.name}
              </div>
            ))}
          <div className="flex gap-2">
            <input
              className="input"
              placeholder="Add your own (e.g. Finances)"
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addCustom()}
            />
            <button className="chip" onClick={addCustom}>
              Add
            </button>
          </div>
          <button className="btn-primary w-full" disabled={!drafts.length} onClick={() => setStep(2)}>
            Next
          </button>
        </div>
      )}

      {step >= 2 && step < revealStep && drafts[areaIdx] && (
        <AreaStep
          key={drafts[areaIdx].key}
          d={drafts[areaIdx]}
          onChange={(p) => update(areaIdx, p)}
          progress={<Progress step={step} total={revealStep} />}
          onBack={() => setStep(step - 1)}
          onNext={() => setStep(step + 1)}
        />
      )}

      {step === revealStep && (
        <div className="space-y-5">
          <Progress step={step} total={revealStep} />
          <h1 className="font-serif text-2xl">This is the life you're painting.</h1>
          <div className="overflow-hidden rounded-3xl shadow-lg shadow-ink/10">
            <ArtCanvas draw={(ctx, W, H, t, g) => drawGarden(ctx, W, H, scene, t, g)} />
          </div>
          <ul className="space-y-1 text-sm text-ink/70">
            {drafts.map((d) => {
              const el = ELEMENTS.find((e) => e.kind === d.element)
              return (
                <li key={d.key}>
                  <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />
                  <b>{d.name}</b> is the {el?.label.toLowerCase()}. As you invest, it {el?.meaning}.
                </li>
              )
            })}
          </ul>
          <p className="text-sm text-ink/60">
            Your own picture starts as seeds today. Each day you check in, it grows toward this.
          </p>
          <button className="btn-primary w-full" onClick={finish}>
            Plant it
          </button>
          <button className="w-full text-sm text-ink/50" onClick={() => setStep(step - 1)}>
            Back
          </button>
        </div>
      )}
    </div>
  )
}

function Progress({ step, total }: { step: number; total: number }) {
  return (
    <div className="h-1 overflow-hidden rounded-full bg-ink/10">
      <div className="h-full bg-ink/60 transition-all" style={{ width: `${(step / total) * 100}%` }} />
    </div>
  )
}

function AreaStep({
  d,
  onChange,
  progress,
  onBack,
  onNext,
}: {
  d: DraftArea
  onChange: (p: Partial<DraftArea>) => void
  progress: React.ReactNode
  onBack: () => void
  onNext: () => void
}) {
  const [newAction, setNewAction] = useState('')
  return (
    <div className="space-y-5">
      {progress}
      <div className="flex items-center gap-2">
        <span className="h-4 w-4 rounded-full" style={{ background: d.color }} />
        <h1 className="font-serif text-2xl">{d.name}</h1>
      </div>
      <label className="block">
        <span className="label">Who are you becoming here?</span>
        <textarea className="input min-h-20" value={d.vision} onChange={(e) => onChange({ vision: e.target.value })} />
      </label>
      <label className="block">
        <span className="label">How central is this to the life you want? ({d.weight}/5)</span>
        <input
          type="range"
          min={1}
          max={5}
          value={d.weight}
          onChange={(e) => onChange({ weight: Number(e.target.value) })}
          className="w-full accent-[#b0703a]"
        />
      </label>
      <div>
        <span className="label">What small actions build this life?</span>
        <ul className="space-y-2">
          {d.actions.map((a, i) => (
            <li key={i}>
              <button
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left ${a.on ? 'bg-white shadow-sm' : 'bg-ink/5 text-ink/50'}`}
                onClick={() => onChange({ actions: d.actions.map((x, j) => (j === i ? { ...x, on: !x.on } : x)) })}
              >
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-full border-2 text-xs text-white"
                  style={{ borderColor: d.color, background: a.on ? d.color : 'transparent' }}
                >
                  {a.on ? '✓' : ''}
                </span>
                <span className="flex-1">{a.name}</span>
                <span className="text-xs text-ink/50">
                  {[describeTarget(a), describeRhythm(a.rhythm)].filter(Boolean).join(' · ')}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-2 flex gap-2">
          <input
            className="input"
            placeholder="Add your own action"
            value={newAction}
            onChange={(e) => setNewAction(e.target.value)}
          />
          <button
            className="chip"
            onClick={() => {
              if (!newAction.trim()) return
              onChange({
                actions: [
                  ...d.actions,
                  { name: newAction.trim(), type: 'check', target: 1, rhythm: { kind: 'daily' }, on: true },
                ],
              })
              setNewAction('')
            }}
          >
            Add
          </button>
        </div>
        <p className="mt-2 text-xs text-ink/50">Fine-tune targets and schedules later in “Life”.</p>
      </div>
      <div className="flex gap-3">
        <button className="chip flex-1" onClick={onBack}>
          Back
        </button>
        <button className="btn-primary flex-[2]" onClick={onNext}>
          Next
        </button>
      </div>
    </div>
  )
}
