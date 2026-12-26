import { AGAIN } from './scheduler'
import { dayEnd, dayKey } from './time'
import type { CardRow, DeckRow, ReviewRow, SettingsRow } from './types'

/** How many cards later a card returns after Again. */
export const AGAIN_GAP = 5
/** Of the not-yet-due cards in "Study more", at most 1 in 5 was already finished today. */
const SAME_DAY_SHARE = 5

export interface Today {
  /** Due cards that fit today's limit: unfinished ones first, then most overdue. */
  due: CardRow[]
  /** New cards that fit today's limit. */
  fresh: CardRow[]
  /** Cards finished today, extra study included; one finished twice counts twice. */
  reviewedCount: number
  extraDue: CardRow[]
  extraUpcoming: CardRow[]
  extraSameDay: CardRow[]
  extraReviewCount: number
  /** Every card not started yet, in the order it will be introduced. */
  unseen: CardRow[]
  newSlots: number
}

export function planToday(
  cards: CardRow[],
  decks: DeckRow[],
  reviews: ReviewRow[],
  settings: Pick<SettingsRow, 'totalLimit' | 'newLimit'>,
  now: number,
): Today {
  const end = dayEnd(now)
  const today = dayKey(now)
  const reviewedToday = new Set<string>()
  const countedToday = new Set<string>()
  const introducedToday = new Set<string>()
  let reviewedCount = 0
  for (const r of reviews) {
    if (r.day !== today) continue
    reviewedToday.add(r.cardId)
    if (r.grade !== AGAIN) reviewedCount++
    if (r.extra) continue
    countedToday.add(r.cardId)
    if (r.wasNew) introducedToday.add(r.cardId)
  }

  const isDue = (c: CardRow) => c.srs !== null && c.srs.dueAt < end
  const byDue = (a: CardRow, b: CardRow) => a.srs!.dueAt - b.srs!.dueAt || a.order - b.order
  const unfinishedFirst = (a: CardRow, b: CardRow) =>
    Number(reviewedToday.has(b.id)) - Number(reviewedToday.has(a.id)) || byDue(a, b)

  const allDue = cards.filter(isDue).sort(unfinishedFirst)
  const finished = cards.filter((c) => countedToday.has(c.id) && !isDue(c)).length
  const totalSlots = Math.max(0, settings.totalLimit - finished)
  const due = allDue.slice(0, totalSlots)

  const deckOrder = new Map(decks.map((d) => [d.name, d.order]))
  const unseen = cards
    .filter((c) => c.srs === null)
    .sort((a, b) => deckOrder.get(a.deck)! - deckOrder.get(b.deck)! || a.order - b.order)
  const newSlots = Math.max(
    0,
    Math.min(totalSlots - due.length, settings.newLimit - introducedToday.size),
  )

  const later = cards.filter((c) => c.srs !== null && !isDue(c))
  const extraDue = allDue.slice(due.length)
  const extraUpcoming = later.filter((c) => !reviewedToday.has(c.id)).sort(byDue)
  const extraSameDay = later
    .filter((c) => reviewedToday.has(c.id))
    .sort((a, b) => a.srs!.stability - b.srs!.stability)
    .slice(0, Math.floor(extraUpcoming.length / (SAME_DAY_SHARE - 1)))

  return {
    due,
    fresh: unseen.slice(0, newSlots),
    reviewedCount,
    extraDue,
    extraUpcoming,
    extraSameDay,
    extraReviewCount: extraDue.length + extraUpcoming.length + extraSameDay.length,
    unseen,
    newSlots,
  }
}

/** Cards for one deck: its share of today's due cards, plus its own new cards. */
export function deckPlan(today: Today, deck: string) {
  return {
    due: today.due.filter((c) => c.deck === deck),
    fresh: today.unseen.filter((c) => c.deck === deck).slice(0, today.newSlots),
  }
}

export function pickExtra(today: Today, reviewCount: number, newCount: number) {
  const due = today.extraDue.slice(0, reviewCount)
  const rest = Math.min(reviewCount, today.extraReviewCount) - due.length
  const sameDay = today.extraSameDay.slice(0, Math.floor(rest / SAME_DAY_SHARE))
  const upcoming = today.extraUpcoming.slice(0, rest - sameDay.length)
  return { due: [...due, ...mix(upcoming, sameDay)], fresh: today.unseen.slice(0, newCount) }
}

/** Spreads `b` evenly through `a`, keeping the order within each. */
export function mix<T>(a: T[], b: T[]): T[] {
  const place = (list: T[]) => list.map((item, i) => ({ item, at: (i + 0.5) / list.length }))
  return [...place(a), ...place(b)].sort((x, y) => x.at - y.at).map((x) => x.item)
}

/** The remaining queue after grading its first card. */
export function advance<T>(queue: T[], again: boolean): T[] {
  const [current, ...rest] = queue
  if (again) rest.splice(Math.min(AGAIN_GAP, rest.length), 0, current)
  return rest
}
