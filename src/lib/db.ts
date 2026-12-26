import Dexie, { type EntityTable } from 'dexie'
import type { CardRow, DeckRow, ReviewRow, SettingsRow } from './types'

// The app's first name. Renaming the database would hide everyone's saved progress.
export const db = new Dexie('yinji') as Dexie & {
  cards: EntityTable<CardRow, 'id'>
  decks: EntityTable<DeckRow, 'name'>
  reviews: EntityTable<ReviewRow, 'uid'>
  settings: EntityTable<SettingsRow, 'id'>
}

db.version(1).stores({
  cards: 'id, deck',
  decks: 'name',
  reviews: 'uid, cardId, day',
  settings: 'id',
})

export const DEFAULT_SETTINGS: SettingsRow = {
  id: 'app',
  totalLimit: 20,
  newLimit: 5,
  lastBackupAt: null,
  vocabularyHash: null,
}

export const getSettings = async () => (await db.settings.get('app')) ?? DEFAULT_SETTINGS

export const updateSettings = (changes: Partial<Omit<SettingsRow, 'id'>>) =>
  db.transaction('rw', db.settings, async () => {
    await db.settings.put({ ...(await getSettings()), ...changes })
  })
