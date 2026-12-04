import { useState } from 'react'
import { Areas } from './components/Areas'
import { CanvasView } from './components/CanvasView'
import { Onboarding } from './components/Onboarding'
import { Settings } from './components/Settings'
import { Today } from './components/Today'
import { useLife } from './lib/useLife'

type Tab = 'today' | 'canvas' | 'life' | 'settings'

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'today', label: 'Today', icon: '◉' },
  { id: 'canvas', label: 'Canvas', icon: '❀' },
  { id: 'life', label: 'Life', icon: '✦' },
  { id: 'settings', label: 'More', icon: '≡' },
]

export default function App() {
  const life = useLife()
  const [tab, setTab] = useState<Tab>('today')

  if (!life) return <div className="p-10 text-center font-serif text-ink/50">…</div>
  if (!life.areas.length) return <Onboarding />

  return (
    <div className="mx-auto min-h-dvh max-w-md">
      <main className="px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-28">
        {tab === 'today' && <Today life={life} />}
        {tab === 'canvas' && <CanvasView life={life} />}
        {tab === 'life' && <Areas life={life} />}
        {tab === 'settings' && <Settings />}
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-ink/10 bg-paper/90 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto flex max-w-md">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setTab(t.id)
                window.scrollTo({ top: 0 })
              }}
              className={`flex flex-1 flex-col items-center py-2.5 text-xs transition-colors ${tab === t.id ? 'text-ink' : 'text-ink/40'}`}
            >
              <span className="text-lg leading-none">{t.icon}</span>
              <span className="mt-1">{t.label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}
