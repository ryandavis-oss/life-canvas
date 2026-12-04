import { useMemo, useState } from 'react'
import { drawGarden } from '../art/garden'
import { drawTapestry, tapestryHeight } from '../art/tapestry'
import { ELEMENTS } from '../lib/db'
import type { AreaScore } from '../lib/scoring'
import type { Life } from '../lib/useLife'
import { ArtCanvas } from './ArtCanvas'
import { gardenScene, tapestryDays, visionScene } from './scene'

type Mode = 'now' | 'vision' | 'tapestry'

export function CanvasView({ life }: { life: Life }) {
  const [mode, setMode] = useState<Mode>('now')
  const scene = useMemo(() => gardenScene(life), [life])
  const vision = useMemo(() => visionScene(life.areas), [life.areas])
  const days = useMemo(() => tapestryDays(life), [life])

  const grew = life.scores.filter((s) => s.trend > 0.05)
  const faded = life.scores.filter((s) => s.trend < -0.05)

  return (
    <div className="space-y-5">
      <div className="flex rounded-full bg-ink/5 p-1 text-sm">
        {(
          [
            ['now', 'Your life now'],
            ['vision', 'The vision'],
            ['tapestry', 'Tapestry'],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`flex-1 rounded-full py-2 transition-colors ${mode === m ? 'bg-white shadow-sm' : 'text-ink/60'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-3xl shadow-lg shadow-ink/10">
        {mode === 'now' && (
          <ArtCanvas replayKey="now" draw={(ctx, W, H, t, g) => drawGarden(ctx, W, H, scene, t, g)} />
        )}
        {mode === 'vision' && (
          <ArtCanvas replayKey="vision" draw={(ctx, W, H, t, g) => drawGarden(ctx, W, H, vision, t, g)} />
        )}
        {mode === 'tapestry' && (
          <ArtCanvas
            replayKey="tap"
            heightFor={(w) => tapestryHeight(w, days)}
            draw={(ctx, W, H, t) => drawTapestry(ctx, W, H, days, t)}
          />
        )}
      </div>

      <p className="text-center font-serif text-ink/70 italic">
        {mode === 'now' && 'This is the life your days are painting right now.'}
        {mode === 'vision' && 'This is the life you said you want. Every day you invest, the two grow closer.'}
        {mode === 'tapestry' &&
          `Every day you've lived here, woven in. Each row is a week, each thread is a part of your life. ${days.length} days so far.`}
      </p>

      {mode !== 'tapestry' && (
        <section className="card">
          <div className="flex items-baseline justify-between">
            <h2 className="font-serif text-lg">Alignment</h2>
            <span className="font-serif text-2xl">{Math.round(life.overall * 100)}%</span>
          </div>
          <p className="text-sm text-ink/60">
            How closely the last few weeks match the life you described. Recent days count most, so one good day moves
            it.
          </p>
        </section>
      )}

      <section className="card">
        <h2 className="mb-1 font-serif text-lg">This week</h2>
        {grew.length === 0 && faded.length === 0 ? (
          <p className="text-sm text-ink/70">Steady. Your picture looks about the same as last week.</p>
        ) : (
          <div className="space-y-1 text-sm text-ink/80">
            {grew.length > 0 && <p>🌱 Growing: {grew.map((s) => s.area.name).join(', ')}.</p>}
            {faded.length > 0 && <p>🍂 Getting quieter: {faded.map((s) => s.area.name).join(', ')}.</p>}
          </div>
        )}
      </section>

      <div className="space-y-3">
        {life.scores.map((s) => (
          <AreaCard key={s.area.id} s={s} />
        ))}
      </div>
    </div>
  )
}

function AreaCard({ s }: { s: AreaScore }) {
  const el = ELEMENTS.find((e) => e.kind === s.area.element)
  const pct = Math.round(s.vitality * 100)
  const suggestion = s.actions[0]
  let note: string
  const step = suggestion ? ` One small step: ${suggestion.name.toLowerCase()} today.` : ''
  if (s.vitality < 0.35) {
    note = `${s.daysQuiet >= 3 ? `Quiet for ${s.daysQuiet} days.` : 'This has been quieter lately.'} You said: "${s.area.vision}"${step} It starts growing again right away.`
  } else if (s.trend < -0.05) {
    note = `A little quieter than last week. Your vision: "${s.area.vision}"${step}`
  } else if (s.trend > 0.05) {
    note = `Growing. Your ${el?.label.toLowerCase()} ${el?.meaning}.`
  } else if (s.vitality > 0.75) {
    note = 'Flourishing. This part of your life looks like your vision.'
  } else {
    note = `Steady. Keep tending it and your ${el?.label.toLowerCase()} ${el?.meaning}.`
  }
  return (
    <div className="card">
      <div className="flex items-center gap-2">
        <span className="h-3 w-3 rounded-full" style={{ background: s.area.color }} />
        <h3 className="flex-1 font-serif text-lg">{s.area.name}</h3>
        <span className="rounded-full bg-ink/5 px-2 py-0.5 text-xs text-ink/60">
          {s.stageName} {el?.label.toLowerCase()}
        </span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-ink/10">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: s.area.color }} />
      </div>
      <div className="mt-1 flex justify-between text-xs text-ink/50">
        <span>Vitality {pct}%</span>
        <span>
          {s.trend > 0.02 ? '↗' : s.trend < -0.02 ? '↘' : '→'} {Math.round(s.growth)} invested
          {s.nextStageAt !== null ? ` · next stage at ${s.nextStageAt}` : ''}
        </span>
      </div>
      <p className="mt-2 text-sm text-ink/75">{note}</p>
    </div>
  )
}
