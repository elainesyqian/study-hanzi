import { decodeCsv, parseCsv, type ParsedCsv } from './csv'
import { getSettings } from './db'

/**
 * Reads the vocabulary file shipped with the app (public/vocabulary.csv).
 * Returns null when it has no cards or hasn't changed since it was last loaded.
 */
export async function readNewVocabulary(): Promise<{ parsed: ParsedCsv; hash: string } | null> {
  const response = await fetch(`${import.meta.env.BASE_URL}vocabulary.csv`)
  if (!response.ok) return null
  const bytes = await response.arrayBuffer()
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  const hash = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
  if ((await getSettings()).vocabularyHash === hash) return null
  const parsed = parseCsv(decodeCsv(bytes))
  return parsed.cards.length || parsed.skipped.length ? { parsed, hash } : null
}
