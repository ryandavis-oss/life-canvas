import { useRef, useState } from 'react'
import { exportAll, importAll, resetAll } from '../lib/db'
import { loadDemo } from '../lib/demo'
import { todayKey } from '../lib/dates'

export function Settings() {
  const file = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')

  const doExport = async () => {
    const data = await exportAll()
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `life-canvas-backup-${todayKey()}.json`
    a.click()
    URL.revokeObjectURL(a.href)
    setMsg('Backup saved.')
  }

  return (
    <div className="space-y-4">
      <h1 className="font-serif text-2xl">Settings</h1>

      <section className="card space-y-2">
        <h2 className="font-serif text-lg">Put it on your home screen</h2>
        <p className="text-sm text-ink/70">
          <b>iPhone:</b> open this page in Safari, tap Share, then <i>Add to Home Screen</i>.<br />
          <b>Android:</b> open the Chrome menu (⋮), then <i>Install app</i>.
        </p>
      </section>

      <section className="card space-y-3">
        <h2 className="font-serif text-lg">Your data</h2>
        <p className="text-sm text-ink/70">
          Everything stays on this device, in this browser. Nothing is sent anywhere. Save a backup now and then.
        </p>
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" onClick={doExport}>
            Save backup
          </button>
          <button className="chip" onClick={() => file.current?.click()}>
            Restore backup
          </button>
          <input
            ref={file}
            type="file"
            accept="application/json"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0]
              if (!f) return
              try {
                if (!confirm('Replace everything on this device with this backup?')) return
                await importAll(JSON.parse(await f.text()))
                setMsg('Backup restored.')
              } catch (err) {
                setMsg(`Couldn't restore: ${(err as Error).message}`)
              }
            }}
          />
        </div>
        {msg && <p className="text-sm text-ink/70">{msg}</p>}
      </section>

      <section className="card space-y-3">
        <h2 className="font-serif text-lg">Try it out</h2>
        <p className="text-sm text-ink/70">
          Load about 75 days of sample life to see how the picture responds. This <b>replaces</b> your data.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            className="chip"
            onClick={async () => {
              if (confirm('Replace your data with sample data?')) await loadDemo()
            }}
          >
            Load sample life
          </button>
          <button
            className="chip"
            onClick={async () => {
              if (confirm('Erase everything and start over? This cannot be undone.')) await resetAll()
            }}
          >
            Start over
          </button>
        </div>
      </section>

      <p className="pt-4 text-center font-serif text-sm text-ink/50 italic">
        We are the sum total of how we spend our days.
      </p>
    </div>
  )
}
