import type { ParsedCard } from './csv'
import { db } from './db'
import { review } from './scheduler'
import { dayKey } from './time'
import type { CardRow, Grade } from './types'

/**
 * A file that covers everything already here sets the order. A partial file
 * leaves the existing order alone and adds its new items at the end.
 */
export function mergeOrder(existing: string[], incoming: string[]): string[] {
  const inFile = new Set(incoming)
  if (existing.every((x) => inFile.has(x))) return [...inFile]
  return [...new Set([...existing, ...incoming])]
}

export interface ImportCounts {
  added: number
  updated: number
}

/** Adds new cards and updates the text of existing ones, keeping their progress. */
export function saveCards(parsed: ParsedCard[], fallbackDeck: string): Promise<ImportCounts> {
  return db.transaction('rw', db.cards, db.decks, async () => {
    const existing = new Map((await db.cards.orderBy('id').toArray()).map((c) => [c.id, c]))
    const inOrder = [...existing.values()].sort((a, b) => a.order - b.order).map((c) => c.id)
    const oldDecks = (await db.decks.toArray()).sort((a, b) => a.order - b.order)
    const merged = new Map(existing)

    for (const p of parsed) {
      merged.set(p.id, {
        ...p,
        deck: p.deck || fallbackDeck,
        order: 0,
        srs: existing.get(p.id)?.srs ?? null,
      })
    }
    const order = mergeOrder(inOrder, parsed.map((p) => p.id))
    const rows: CardRow[] = order.map((id, i) => ({ ...merged.get(id)!, order: i }))

    const used = new Set(rows.map((c) => c.deck))
    const deckNames = mergeOrder(
      oldDecks.map((d) => d.name).filter((name) => used.has(name)),
      parsed.map((p) => p.deck || fallbackDeck),
    )
    await db.cards.bulkPut(rows)
    await db.decks.clear()
    await db.decks.bulkPut(deckNames.map((name, i) => ({ name, order: i })))

    const updated = parsed.filter((p) => existing.has(p.id)).length
    return { added: parsed.length - updated, updated }
  })
}

/** Saves the review and the card's new schedule together. */
export function gradeCard(cardId: string, grade: Grade, extra: boolean, at = Date.now()) {
  return db.transaction('rw', db.cards, db.reviews, async () => {
    const card = await db.cards.get(cardId)
    if (!card) throw new Error(`Card ${cardId} no longer exists`)
    await db.reviews.add({
      uid: crypto.randomUUID(),
      cardId,
      at,
      day: dayKey(at),
      grade,
      wasNew: card.srs === null,
      extra,
    })
    await db.cards.update(cardId, { srs: review(cardId, card.srs, grade, at) })
  })
}
