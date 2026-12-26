import { DefaultScheduler } from 'ts-fsrs'
import type { Grade, Srs } from './types'

// FSRS-6 plans in whole days, which is what the day-based limits need. FSRS-7
// can bring a passed card back within the hour.
const scheduler = await DefaultScheduler({
  version: 'FSRS-6',
  desiredRetention: 0.9,
  enableShortTerm: false,
  enableFuzz: false,
})

export const AGAIN = 1
export const MASTERED_DAYS = 21

export const isMastered = (srs: Srs | null) => srs !== null && srs.stability >= MASTERED_DAYS

export function review(cardId: string, srs: Srs | null, grade: Grade, at: number): Srs {
  const now = new Date(at)
  const card = srs
    ? {
        ...srs,
        cardId,
        dueAt: new Date(srs.dueAt),
        lastReviewAt: srs.lastReviewAt === null ? null : new Date(srs.lastReviewAt),
      }
    : scheduler.newCard({ now, cardId })
  const next = scheduler.review({ card, grade, now }).card
  return {
    stability: next.stability,
    difficulty: next.difficulty,
    // A failed card stays due today until it is passed.
    dueAt: grade === AGAIN ? at : next.dueAt.getTime(),
    lastReviewAt: at,
    state: next.state,
    scheduleStatus: next.scheduleStatus,
    reps: next.reps,
    lapses: next.lapses,
    scheduledDays: next.scheduledDays,
    learningStep: next.learningStep,
  }
}
