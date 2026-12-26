import { useEffect, useRef, useState } from 'react'
import { saveCards, type ImportCounts } from '../lib/cards'
import type { ParsedCsv } from '../lib/csv'
import { db, updateSettings } from '../lib/db'
import { Sheet } from './Sheet'

export type ImportRequest =
  | { error: string }
  | { parsed: ParsedCsv; source: 'file' }
  | { parsed: ParsedCsv; source: 'bundled'; hash: string }

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`

export function ImportFlow({ request, onClose }: { request: ImportRequest; onClose: () => void }) {
  const [result, setResult] = useState<ImportCounts | null>(null)
  const [failed, setFailed] = useState(false)
  const [deck, setDeck] = useState('')
  const [asking, setAsking] = useState(false)
  const started = useRef(false)
  const parsed = 'parsed' in request ? request.parsed : null
  const unnamed = parsed?.cards.filter((c) => !c.deck) ?? []

  const save = async (deckName: string) => {
    if (!parsed || started.current) return
    started.current = true
    try {
      const counts = await saveCards(parsed.cards, deckName)
      if ('hash' in request) await updateSettings({ vocabularyHash: request.hash })
      // Ask the browser not to clear the cards when storage runs low.
      void navigator.storage?.persist?.()
      if ('hash' in request && !parsed.skipped.length) onClose()
      else setResult(counts)
    } catch (e) {
      console.error(e)
      setFailed(true)
    }
  }

  useEffect(() => {
    if (!parsed) return
    if (!unnamed.length) void save('')
    else {
      // If these cards are already in one deck, suggest it, or just use it when
      // the bundled vocabulary is updating itself.
      void db.cards.bulkGet(unnamed.map((c) => c.id)).then((found) => {
        const names = [...new Set(found.flatMap((c) => (c ? [c.deck] : [])))]
        if (names.length === 1 && 'hash' in request) return save(names[0])
        if (names.length === 1) setDeck(names[0])
        setAsking(true)
      })
    }
  }, [])

  if ('error' in request || failed) {
    return (
      <Sheet title="Import cards" onClose={onClose}>
        <p>{'error' in request ? request.error : 'The cards couldn’t be saved. Nothing was changed.'}</p>
      </Sheet>
    )
  }

  if (result) {
    const { skipped } = request.parsed
    return (
      <Sheet title="Import cards" onClose={onClose}>
        <p>
          {count(result.added, 'card')} added, {result.updated} updated
          {skipped.length > 0 && `, ${count(skipped.length, 'row')} skipped`}.
        </p>
        {skipped.length > 0 && (
          <ul className="skipped">
            {skipped.map((s) => (
              <li key={s.row}>
                <span>Row {s.row}</span>
                {s.reason}
              </li>
            ))}
          </ul>
        )}
      </Sheet>
    )
  }

  if (!asking) return null
  return (
    <Sheet title="Name this deck" onClose={onClose}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          if (deck.trim()) void save(deck.trim())
        }}
      >
        <label htmlFor="deck-name" className="muted">
          {count(unnamed.length, 'card')} in this file {unnamed.length === 1 ? 'has' : 'have'} no deck.
        </label>
        <input
          id="deck-name"
          className="text-input"
          value={deck}
          placeholder="Deck name"
          autoComplete="off"
          onChange={(e) => setDeck(e.target.value)}
        />
        <button className="primary" disabled={!deck.trim()}>
          Import
        </button>
      </form>
    </Sheet>
  )
}
