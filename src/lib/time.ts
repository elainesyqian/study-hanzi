export const DAY_START_HOUR = 4

const pad = (n: number) => String(n).padStart(2, '0')

/** Local midnight of the study day containing `at`. */
function studyDate(at: number): Date {
  const d = new Date(at)
  const back = d.getHours() < DAY_START_HOUR ? 1 : 0
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - back)
}

const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const dayKey = (at: number) => toKey(studyDate(at))

/** The moment the study day containing `at` ends. */
export function dayEnd(at: number): number {
  const d = studyDate(at)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, DAY_START_HOUR).getTime()
}

export function previousDay(key: string): string {
  const [y, m, d] = key.split('-').map(Number)
  return toKey(new Date(y, m - 1, d - 1))
}

/** Consecutive study days up to today; today not being studied yet doesn't break it. */
export function streak(days: Iterable<string>, now: number): number {
  const studied = new Set(days)
  let day = dayKey(now)
  if (!studied.has(day)) day = previousDay(day)
  let count = 0
  while (studied.has(day)) {
    count++
    day = previousDay(day)
  }
  return count
}

export function daysAgo(at: number, now: number): string {
  const days = Math.max(0, Math.round((studyDate(now).getTime() - studyDate(at).getTime()) / 864e5))
  return days === 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`
}
