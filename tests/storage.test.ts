import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { createBackup, parseBackup, restoreBackup } from '../src/lib/backup'
import { gradeCard, mergeOrder, saveCards } from '../src/lib/cards'
import { parseCsv } from '../src/lib/csv'
import { db, getSettings, updateSettings } from '../src/lib/db'
import { isMastered, review } from '../src/lib/scheduler'
import { dayEnd } from '../src/lib/time'

const now = new Date(2026, 2, 10, 12).getTime()
const DAY = 864e5
const load = (text: string, deck = 'Main') => saveCards(parseCsv(text).cards, deck)
const byOrder = async () => (await db.cards.toArray()).sort((a, b) => a.order - b.order).map((c) => c.id)
const deckNames = async () => (await db.decks.toArray()).sort((a, b) => a.order - b.order).map((d) => d.name)
const dump = () => Promise.all([db.cards, db.decks, db.reviews].map((t) => t.toArray()))

beforeEach(() => Promise.all(db.tables.map((t) => t.clear())))

const H = 'id,hanzi,pinyin,meaning,deck\n'

describe('import', () => {
  it('keeps progress and missing cards on re-import, and updates text and deck', async () => {
    await load(`${H}1,一,yī,one,A\n2,二,èr,two,A`)
    await gradeCard('1', 3, false, now)
    const counts = await load(`${H}1,一,yī,ONE,B\n3,三,sān,three,B`)
    expect(counts).toEqual({ added: 1, updated: 1 })
    const card = (await db.cards.get('1'))!
    expect([card.meaning, card.deck, card.srs?.reps]).toEqual(['ONE', 'B', 1])
    expect(await db.cards.count()).toBe(3)
    expect(await byOrder()).toEqual(['1', '2', '3'])
    expect(await deckNames()).toEqual(['A', 'B'])
  })
  it('follows the CSV order when the file covers everything', async () => {
    await load(`${H}1,一,yī,one,A\n2,二,èr,two,B`)
    await load(`${H}2,二,èr,two,B\n9,九,jiǔ,nine,C\n1,一,yī,one,A`)
    expect(await byOrder()).toEqual(['2', '9', '1'])
    expect(await deckNames()).toEqual(['B', 'C', 'A'])
  })
  it('uses the given deck name only for blank decks, and drops empty decks', async () => {
    await load(`${H}1,一,yī,one,\n2,二,èr,two,A`, 'Mine')
    expect(await deckNames()).toEqual(['Mine', 'A'])
    await load(`${H}1,一,yī,one,A`)
    expect(await deckNames()).toEqual(['A'])
  })
  it('merges order without losing items', () => {
    expect(mergeOrder(['a', 'b'], ['c', 'b'])).toEqual(['a', 'b', 'c'])
    expect(mergeOrder(['a', 'b'], ['b', 'c', 'a'])).toEqual(['b', 'c', 'a'])
  })
})

describe('grading', () => {
  it('saves every press with its study day, and keeps a failed card due today', async () => {
    await load(`${H}1,一,yī,one,A`)
    await gradeCard('1', 1, false, now)
    expect((await db.cards.get('1'))!.srs!.dueAt).toBeLessThan(dayEnd(now))
    await gradeCard('1', 3, false, now + 60_000)
    expect((await db.cards.get('1'))!.srs!.dueAt).toBeGreaterThanOrEqual(dayEnd(now))
    const reviews = (await db.reviews.toArray()).sort((a, b) => a.at - b.at)
    expect(reviews.map((r) => [r.grade, r.wasNew, r.day])).toEqual([
      [1, true, '2026-03-10'],
      [3, false, '2026-03-10'],
    ])
  })
  it('never brings a passed card back the same day', () => {
    for (const first of [null, 1, 2, 3, 4] as const) {
      const srs = first ? review('x', null, first, now) : null
      for (const grade of [2, 3, 4] as const) {
        expect(review('x', srs, grade, now + 60_000).dueAt).toBeGreaterThanOrEqual(dayEnd(now))
      }
    }
  })
  it('counts as mastered after several passes, not one', () => {
    let srs = review('x', null, 3, now)
    expect(isMastered(srs)).toBe(false)
    expect(isMastered(review('x', null, 4, now))).toBe(false)
    for (let i = 0; i < 4; i++) srs = review('x', srs, 3, srs.dueAt)
    expect(isMastered(srs)).toBe(true)
  })
})

describe('backup', () => {
  it('restores exactly what was exported, replacing newer data', async () => {
    await load(`${H}1,一,yī,one,A\n2,二,èr,two,B`)
    await gradeCard('1', 3, false, now)
    await gradeCard('2', 1, true, now + 1)
    await updateSettings({ totalLimit: 45, newLimit: 7, vocabularyHash: 'abc' })
    const before = await dump()
    const file = await createBackup(now)
    expect(file.name).toBe('study-hanzi-backup-2026-03-10.json')

    await load(`${H}3,三,sān,three,C`)
    await gradeCard('1', 1, false, now + DAY)
    await updateSettings({ totalLimit: 5 })
    await restoreBackup(parseBackup(await file.text()))

    expect(await dump()).toEqual(before)
    expect(await getSettings()).toEqual({
      id: 'app', totalLimit: 45, newLimit: 7, lastBackupAt: now, vocabularyHash: null,
    })
  })
  it('refuses files that are not intact backups', async () => {
    await load(`${H}1,一,yī,one,A`)
    const good = JSON.parse(await (await createBackup(now)).text())
    const bad = (changes: object) => () => parseBackup(JSON.stringify({ ...good, ...changes }))
    expect(() => parseBackup('id,hanzi')).toThrow('isn’t a study hanzi backup')
    expect(() => parseBackup('null')).toThrow('isn’t a study hanzi backup')
    expect(bad({ version: 2 })).toThrow('newer version')
    expect(bad({ cards: [{ id: '1' }] })).toThrow('damaged')
    expect(bad({ decks: [] })).toThrow('damaged')
    expect(bad({ reviews: undefined })).toThrow('damaged')
  })
  it('leaves everything in place when a restore fails partway', async () => {
    await load(`${H}1,一,yī,one,A`)
    const backup = parseBackup(await (await createBackup(now)).text())
    const before = await dump()
    await expect(restoreBackup({ ...backup, cards: [...backup.cards, ...backup.cards] })).rejects.toThrow()
    expect(await dump()).toEqual(before)
  })
})
