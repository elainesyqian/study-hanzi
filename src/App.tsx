import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { ImportFlow, type ImportRequest } from './components/ImportFlow'
import { db, getSettings } from './lib/db'
import { deckPlan, mix, pickExtra, planToday } from './lib/queue'
import { useUpdate } from './lib/updates'
import { readNewVocabulary } from './lib/vocabulary'
import { Home } from './screens/Home'
import { Progress } from './screens/Progress'
import { Settings } from './screens/Settings'
import { Study } from './screens/Study'
import type { CardRow } from './lib/types'

type View =
  | { name: 'home' | 'progress' | 'settings' }
  | { name: 'study'; cards: CardRow[]; extra: boolean }

/** Re-reads the clock when the app comes back to the front, so a new day shows up. */
function useNow() {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const refresh = () => setNow(Date.now())
    const timer = setInterval(refresh, 60_000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  return now
}

export function App() {
  const [view, setView] = useState<View>({ name: 'home' })
  const [importing, setImporting] = useState<ImportRequest | null>(null)
  const now = useNow()
  const update = useUpdate()
  const data = useLiveQuery(async () => ({
    cards: await db.cards.toArray(),
    decks: await db.decks.orderBy('name').toArray(),
    reviews: await db.reviews.toArray(),
    settings: await getSettings(),
  }))

  const loadVocabulary = () =>
    readNewVocabulary().then(
      (found) => found && setImporting({ ...found, source: 'bundled' }),
      (error) => console.error('Could not load the vocabulary file', error),
    )
  useEffect(() => void loadVocabulary(), [])

  if (!data) return null
  const { cards, reviews, settings } = data
  const decks = data.decks.sort((a, b) => a.order - b.order)

  const start = (plan: { due: CardRow[]; fresh: CardRow[] }, extra = false) => {
    const queue = mix(plan.due, plan.fresh)
    if (queue.length) setView({ name: 'study', cards: queue, extra })
  }
  // Counts are recalculated at the moment of tapping, in case the day has changed.
  const plan = () => planToday(cards, decks, reviews, settings, Date.now())

  return (
    <>
      {view.name === 'home' && (
        <Home
          decks={decks}
          today={planToday(cards, decks, reviews, settings, now)}
          onUpdate={update.ready ? update.apply : null}
          onStart={() => start(plan())}
          onStartDeck={(deck) => start(deckPlan(plan(), deck))}
          onStartExtra={(due, fresh) => start(pickExtra(plan(), due, fresh), true)}
          onImport={setImporting}
          onSettings={() => setView({ name: 'settings' })}
          onProgress={() => setView({ name: 'progress' })}
        />
      )}
      {view.name === 'progress' && (
        <Progress
          cards={cards}
          reviews={reviews}
          lastBackupAt={settings.lastBackupAt}
          now={now}
          onRestored={loadVocabulary}
          onHome={() => setView({ name: 'home' })}
        />
      )}
      {view.name === 'settings' && (
        <Settings settings={settings} onClose={() => setView({ name: 'home' })} />
      )}
      {view.name === 'study' && (
        <Study cards={view.cards} extra={view.extra} onClose={() => setView({ name: 'home' })} />
      )}
      {importing && <ImportFlow request={importing} onClose={() => setImporting(null)} />}
    </>
  )
}
