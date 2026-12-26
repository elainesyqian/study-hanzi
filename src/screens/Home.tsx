import { useState } from 'react'
import { GearIcon } from '../components/icons'
import { ImportButton } from '../components/ImportButton'
import type { ImportRequest } from '../components/ImportFlow'
import { Nav } from '../components/Nav'
import { deckPlan, type Today } from '../lib/queue'
import type { DeckRow } from '../lib/types'
import { StudyMore } from './StudyMore'

export function Home(props: {
  decks: DeckRow[]
  today: Today
  /** Set when a newer version of the app is ready to use. */
  onUpdate: (() => void) | null
  onStart: () => void
  onStartDeck: (deck: string) => void
  onStartExtra: (due: number, fresh: number) => void
  onImport: (request: ImportRequest) => void
  onSettings: () => void
  onProgress: () => void
}) {
  const { decks, today } = props
  const [choosing, setChoosing] = useState(false)
  const total = today.due.length + today.fresh.length
  const reviewed = today.reviewedCount

  return (
    <div className="screen">
      <button className="icon-button gear" aria-label="Settings" onClick={props.onSettings}>
        <GearIcon />
      </button>
      <h1>Today</h1>
      <main className="content">
        {props.onUpdate && (
          <button className="secondary update" onClick={props.onUpdate}>
            Update available
          </button>
        )}
        {decks.length === 0 ? (
          <section className="panel done">
            <div className="done-title">No cards yet</div>
            <div className="muted">Import a CSV file to start studying.</div>
            <ImportButton className="primary" onImport={props.onImport} />
          </section>
        ) : total > 0 ? (
          <section className="panel today">
            <div className="today-count">
              <div className="today-number">{total}</div>
              <div>{total === 1 ? 'card' : 'cards'} to review</div>
            </div>
            <div className="muted">
              {today.due.length} due · {today.fresh.length} new
            </div>
            <button className="primary" onClick={props.onStart}>
              Start studying
            </button>
          </section>
        ) : (
          <section className="panel done">
            <div className="done-title">Done for today</div>
            <div className="muted">
              {reviewed === 0
                ? 'No cards are due.'
                : `You reviewed ${reviewed} ${reviewed === 1 ? 'card' : 'cards'}.`}
            </div>
            <button className="secondary" onClick={() => setChoosing(true)}>
              Study more
            </button>
          </section>
        )}
        {decks.length > 0 && (
          <section>
            <h2>Decks</h2>
            <ul className="decks">
              {decks.map(({ name }) => {
                const { due, fresh } = deckPlan(today, name)
                const nothingToStudy = due.length + fresh.length === 0
                return (
                  <li key={name}>
                    <button disabled={nothingToStudy} onClick={() => props.onStartDeck(name)}>
                      <span>{name}</span>
                      <span className="muted">{due.length} due</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        )}
      </main>
      <Nav current="home" onChange={props.onProgress} />
      {choosing && (
        <StudyMore
          reviewsAvailable={today.extraReviewCount}
          newAvailable={today.unseen.length}
          onStart={props.onStartExtra}
          onClose={() => setChoosing(false)}
        />
      )}
    </div>
  )
}
