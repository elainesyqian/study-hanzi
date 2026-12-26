import { describe, expect, it } from 'vitest'
import { dayEnd, dayKey, daysAgo, streak } from '../src/lib/time'

const at = (y: number, m: number, d: number, h: number, min = 0) => new Date(y, m - 1, d, h, min).getTime()

describe('study day', () => {
  it('starts at 4 am local time', () => {
    expect(dayKey(at(2026, 3, 10, 3, 59))).toBe('2026-03-09')
    expect(dayKey(at(2026, 3, 10, 4))).toBe('2026-03-10')
    expect(dayKey(at(2027, 1, 1, 1))).toBe('2026-12-31')
  })
  it('ends at the next 4 am, across a clock change too', () => {
    expect(dayEnd(at(2026, 3, 10, 3))).toBe(at(2026, 3, 10, 4))
    expect(dayEnd(at(2026, 3, 7, 12))).toBe(at(2026, 3, 8, 4))
    expect(dayEnd(at(2026, 11, 1, 5))).toBe(at(2026, 11, 2, 4))
  })
  it('describes past days', () => {
    const now = at(2026, 3, 15, 12)
    expect(daysAgo(at(2026, 3, 15, 5), now)).toBe('today')
    expect(daysAgo(at(2026, 3, 15, 2), now)).toBe('yesterday')
    expect(daysAgo(at(2026, 3, 1, 12), now)).toBe('14 days ago')
  })
})

describe('streak', () => {
  const now = at(2026, 3, 10, 12)
  it('counts back from today', () => expect(streak(['2026-03-08', '2026-03-09', '2026-03-10'], now)).toBe(3))
  it('survives until today is over', () => expect(streak(['2026-03-08', '2026-03-09'], now)).toBe(2))
  it('breaks after a missed day', () => expect(streak(['2026-03-07', '2026-03-08'], now)).toBe(0))
  it('is 0 with no reviews', () => expect(streak([], now)).toBe(0))
})
