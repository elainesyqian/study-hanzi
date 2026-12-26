import { describe, expect, it } from 'vitest'
import { advance, deckPlan, mix, pickExtra, planToday } from '../src/lib/queue'
import type { CardRow, ReviewRow } from '../src/lib/types'

const DAY = 864e5
const now = new Date(2026, 2, 10, 12).getTime()
const decks = [{ name: 'A', order: 0 }, { name: 'B', order: 1 }]
const limits = { totalLimit: 20, newLimit: 5 }
let order = 0

const card = (id: string, deck: string, dueInDays: number | null, stability = 5): CardRow => ({
  id, deck, order: order++, hanzi: id, pinyin: '', meaning: '', examples: [],
  srs: dueInDays === null ? null : {
    stability, difficulty: 5, dueAt: now + dueInDays * DAY, lastReviewAt: now, state: 2,
    scheduleStatus: 'review', reps: 1, lapses: 0, scheduledDays: 1, learningStep: 0,
  },
})
const many = (n: number, prefix: string, deck: string, due: number | null) =>
  Array.from({ length: n }, (_, i) => card(`${prefix}${i}`, deck, due))
const review = (cardId: string, changes: Partial<ReviewRow> = {}): ReviewRow => ({
  uid: cardId, cardId, at: now, day: '2026-03-10', grade: 3, wasNew: false, extra: false, ...changes,
})
const ids = (cards: CardRow[]) => cards.map((c) => c.id)

describe('planToday', () => {
  it('gives due cards the total first', () => {
    const t = planToday([...many(30, 'd', 'A', -1), ...many(9, 'n', 'A', null)], decks, [], limits, now)
    expect([t.due.length, t.fresh.length]).toEqual([20, 0])
    expect(t.extraDue.length).toBe(10)
  })
  it('fills leftover spots with new cards up to the new limit', () => {
    const t = planToday([...many(15, 'd', 'A', -1), ...many(9, 'n', 'A', null)], decks, [], limits, now)
    expect([t.due.length, t.fresh.length]).toEqual([15, 5])
    const u = planToday([...many(18, 'd', 'A', -1), ...many(9, 'n', 'A', null)], decks, [], limits, now)
    expect([u.due.length, u.fresh.length]).toEqual([18, 2])
  })
  it('subtracts what was finished and introduced today', () => {
    const cards = [card('x', 'A', 3), card('y', 'A', 3), ...many(30, 'd', 'A', -1), ...many(9, 'n', 'A', null)]
    const t = planToday(cards, decks, [review('x'), review('y', { wasNew: true })], limits, now)
    expect(t.due.length).toBe(18)
    const few = planToday([cards[0], cards[1], ...many(9, 'm', 'A', null)], decks, [review('x'), review('y', { wasNew: true })], limits, now)
    expect(few.fresh.length).toBe(4)
  })
  it('keeps a failed, unfinished card at the front, using one spot', () => {
    const cards = [...many(30, 'd', 'A', -1), card('failed', 'A', 0)]
    const t = planToday(cards, decks, [review('failed', { grade: 1 })], limits, now)
    expect(t.due.length).toBe(20)
    expect(t.due[0].id).toBe('failed')
  })
  it('ignores extra study and earlier days in the limits', () => {
    const cards = [card('x', 'A', 3), card('y', 'A', 3), ...many(30, 'd', 'A', -1)]
    const t = planToday(cards, decks, [review('x', { extra: true }), review('y', { day: '2026-03-09' })], limits, now)
    expect(t.due.length).toBe(20)
    expect(t.reviewedCount).toBe(1)
  })
  it('starts deck B only after every deck A card, unless B is tapped', () => {
    const cards = [...many(9, 'b', 'B', null), ...many(3, 'a', 'A', null)]
    const t = planToday(cards, decks, [], limits, now)
    expect(ids(t.fresh)).toEqual(['a0', 'a1', 'a2', 'b0', 'b1'])
    expect(ids(deckPlan(t, 'B').fresh)).toEqual(['b0', 'b1', 'b2', 'b3', 'b4'])
  })
  it('treats anything due before 4 am tomorrow as due today', () => {
    const t = planToday([card('late', 'A', 15.9 / 24), card('tomorrow', 'A', 16.1 / 24)], decks, [], limits, now)
    expect(ids(t.due)).toEqual(['late'])
  })
})

it('counts every finished card today, but not failed attempts', () => {
  const x = card('x', 'A', 3)
  const reviews = [review('x', { grade: 1 }), review('x'), review('x', { extra: true })]
  expect(planToday([x], decks, reviews, limits, now).reviewedCount).toBe(2)
})

describe('Study more', () => {
  const done = Array.from({ length: 20 }, (_, i) => card(`done${i}`, 'A', 3, i))
  const reviews = done.map((c) => review(c.id))
  it('offers held-back due cards before upcoming ones', () => {
    const cards = [...done, ...many(3, 'held', 'A', -1), ...many(40, 'up', 'A', 5)]
    const t = planToday(cards, decks, reviews, limits, now)
    expect(ids(pickExtra(t, 3, 0).due)).toEqual(['held0', 'held1', 'held2'])
  })
  it('makes at most 1 in 5 a card finished today, weakest first', () => {
    const t = planToday([...done, ...many(40, 'up', 'A', 5)], decks, reviews, limits, now)
    const picked = ids(pickExtra(t, 10, 0).due)
    expect(picked.length).toBe(10)
    expect(picked.filter((id) => id.startsWith('done'))).toEqual(['done0', 'done1'])
  })
  it('can always deliver the number it says is available', () => {
    for (let upcoming = 0; upcoming < 30; upcoming++) {
      const t = planToday([...done, ...many(upcoming, `u${upcoming}-`, 'A', 5)], decks, reviews, limits, now)
      for (let n = 0; n <= t.extraReviewCount; n++) expect(pickExtra(t, n, 0).due.length).toBe(n)
    }
  })
})

describe('session order', () => {
  it('spreads new cards evenly', () => {
    const mixed = mix([...'ddddddddddddddd'], [...'nnnnn']).join('')
    expect(mixed).toMatch(/^(d{1,4}n){5}d{0,4}$/)
    expect(mix([], ['n1', 'n2'])).toEqual(['n1', 'n2'])
  })
  it('brings a failed card back 5 cards later, or last', () => {
    expect(advance([1, 2, 3, 4, 5, 6, 7, 8], true)).toEqual([2, 3, 4, 5, 6, 1, 7, 8])
    expect(advance([1, 2, 3], true)).toEqual([2, 3, 1])
    expect(advance([1], true)).toEqual([1])
    expect(advance([1, 2], false)).toEqual([2])
  })
})
