import { db, getSettings } from './db'
import { dayKey } from './time'
import type { CardRow, DeckRow, ReviewRow, SettingsRow } from './types'

interface Backup {
  /** The app's first name, kept so older backups still restore. */
  app: 'yinji'
  version: 1
  exportedAt: number
  cards: CardRow[]
  decks: DeckRow[]
  reviews: ReviewRow[]
  settings: SettingsRow
}

export class RestoreError extends Error {}

export async function createBackup(now = Date.now()): Promise<File> {
  const backup = await db.transaction('r', db.tables, async (): Promise<Backup> => ({
    app: 'yinji',
    version: 1,
    exportedAt: now,
    cards: await db.cards.toArray(),
    decks: await db.decks.toArray(),
    reviews: await db.reviews.toArray(),
    settings: { ...(await getSettings()), lastBackupAt: now },
  }))
  return new File([JSON.stringify(backup)], `study-hanzi-backup-${dayKey(now)}.json`, {
    type: 'application/json',
  })
}

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null
const isNumber = (x: unknown) => typeof x === 'number' && Number.isFinite(x)

const isCard = (c: unknown) =>
  isObject(c) &&
  [c.id, c.hanzi, c.pinyin, c.meaning, c.deck].every((v) => typeof v === 'string') &&
  isNumber(c.order) &&
  Array.isArray(c.examples) &&
  (c.srs === null ||
    (isObject(c.srs) && [c.srs.dueAt, c.srs.stability, c.srs.difficulty].every(isNumber)))

const isReview = (r: unknown) =>
  isObject(r) &&
  [r.uid, r.cardId, r.day].every((v) => typeof v === 'string') &&
  [r.at, r.grade].every(isNumber)

/** Checks the whole file before anything on the phone is touched. */
export function parseBackup(text: string): Backup {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new RestoreError('This file isn’t a study hanzi backup.')
  }
  if (!isObject(data) || data.app !== 'yinji') {
    throw new RestoreError('This file isn’t a study hanzi backup.')
  }
  if (data.version !== 1) {
    throw new RestoreError('This backup was made by a newer version of study hanzi. Update the app first.')
  }
  const { cards, decks, reviews, settings } = data
  const deckNames = new Set(
    Array.isArray(decks) ? decks.map((d) => (isObject(d) && isNumber(d.order) ? d.name : null)) : [],
  )
  const intact =
    isNumber(data.exportedAt) &&
    Array.isArray(cards) &&
    cards.every((c) => isCard(c) && deckNames.has(c.deck)) &&
    !deckNames.has(null) &&
    Array.isArray(reviews) &&
    reviews.every(isReview) &&
    isObject(settings) &&
    isNumber(settings.totalLimit) &&
    isNumber(settings.newLimit)
  if (!intact) throw new RestoreError('This backup is damaged, so nothing was changed.')
  return data as unknown as Backup
}

/** Replaces everything on the phone with the backup, or changes nothing if it fails. */
export function restoreBackup(backup: Backup): Promise<void> {
  return db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((t) => t.clear()))
    await db.cards.bulkAdd(backup.cards)
    await db.decks.bulkAdd(backup.decks)
    await db.reviews.bulkAdd(backup.reviews)
    // Forget the vocabulary fingerprint so cards added since the backup load again.
    await db.settings.add({ ...backup.settings, id: 'app', vocabularyHash: null })
  })
}

/** Opens the share sheet on iPhone, or downloads elsewhere. False if cancelled. */
export async function shareBackup(file: File): Promise<boolean> {
  if (navigator.maxTouchPoints > 0 && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return true
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return false
      throw e
    }
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
  return true
}
