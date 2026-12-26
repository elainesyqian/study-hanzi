import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { decodeCsv, parseCsv } from '../src/lib/csv'

it('ships a vocabulary file that imports without problems', () => {
  const file = readFileSync('public/vocabulary.csv')
  const { cards, skipped } = parseCsv(decodeCsv(new Uint8Array(file).buffer))
  expect(skipped).toEqual([])
  expect(cards.length).toBe(3000)
  expect([...new Set(cards.map((c) => c.deck))]).toEqual([
    'HSK 1', 'HSK 2', 'HSK 3', 'HSK 4', 'HSK 5', 'HSK 6', 'HSK 7-9',
  ])
  for (const card of cards) {
    expect(card.id).toBe(`char-${card.hanzi}`)
    expect(card.examples.length).toBeLessThanOrEqual(5)
    expect(card.examples.every((e) => e.word.includes(card.hanzi) && e.meaning)).toBe(true)
  }
})

it('keeps cards that sound alike apart', () => {
  const file = readFileSync('public/vocabulary.csv')
  const { cards } = parseCsv(decodeCsv(new Uint8Array(file).buffer))
  const syllables = cards.map((c) =>
    c.pinyin.normalize('NFD').replace(/\p{M}/gu, '').split(' / '),
  )
  syllables.forEach((current, i) => {
    const nearby = syllables.slice(Math.max(0, i - 20), i).flat()
    expect(current.filter((s) => nearby.includes(s)), cards[i].hanzi).toEqual([])
  })
})
