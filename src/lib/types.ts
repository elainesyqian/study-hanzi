export interface Example {
  word: string
  meaning: string
}

/** FSRS memory state, with dates as epoch ms so it survives JSON backups. */
export interface Srs {
  stability: number
  difficulty: number
  dueAt: number
  lastReviewAt: number | null
  state: 0 | 1 | 2 | 3
  scheduleStatus: 'new' | 'learning' | 'review'
  reps: number
  lapses: number
  scheduledDays: number
  learningStep: number
}

export interface CardRow {
  id: string
  hanzi: string
  pinyin: string
  meaning: string
  examples: Example[]
  deck: string
  /** Position in the CSV; new cards are introduced in this order within a deck. */
  order: number
  /** null until the card is first graded. */
  srs: Srs | null
}

export interface DeckRow {
  name: string
  order: number
}

export type Grade = 1 | 2 | 3 | 4

export interface ReviewRow {
  /** Unique across devices, so a later merge restore can combine histories. */
  uid: string
  cardId: string
  at: number
  /** Study day (starts 4 am local) as YYYY-MM-DD, fixed at review time. */
  day: string
  grade: Grade
  wasNew: boolean
  /** Studied through "Study more", so it doesn't use the daily limits. */
  extra: boolean
}

export interface SettingsRow {
  id: 'app'
  totalLimit: number
  newLimit: number
  lastBackupAt: number | null
  /** Fingerprint of the bundled vocabulary file that was last loaded. */
  vocabularyHash: string | null
}
