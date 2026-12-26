import Papa from 'papaparse'
import type { Example } from './types'

const REQUIRED = ['id', 'hanzi', 'pinyin', 'meaning'] as const

export interface ParsedCard {
  id: string
  hanzi: string
  pinyin: string
  meaning: string
  examples: Example[]
  /** Empty when the file doesn't say; the importer asks for a name. */
  deck: string
}

export interface SkippedRow {
  /** Row number as a spreadsheet shows it (the header is row 1). */
  row: number
  reason: string
}

export interface ParsedCsv {
  cards: ParsedCard[]
  skipped: SkippedRow[]
}

export class ImportError extends Error {}

/** "学生, student; 学校, school" */
export function parseExamples(text: string): Example[] {
  return text
    .split(/[;；]/)
    .map((entry) => {
      const [, word, meaning = ''] = entry.match(/^([^,，]*)(?:[,，](.*))?$/s)!
      return { word: word.trim(), meaning: meaning.trim() }
    })
    .filter((e) => e.word || e.meaning)
}

export function decodeCsv(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    throw new ImportError('This file isn’t saved as UTF-8. Export it again as “CSV UTF-8”.')
  }
}

export function parseCsv(text: string): ParsedCsv {
  const { data } = Papa.parse<string[]>(text.replace(/^\uFEFF/, ''), { skipEmptyLines: false })
  const header = (data[0] ?? []).map((h) => h.trim().toLowerCase())
  const missing = REQUIRED.filter((name) => !header.includes(name))
  if (missing.length) {
    throw new ImportError(`The first row needs these column names: ${missing.join(', ')}.`)
  }

  const cards: ParsedCard[] = []
  const skipped: SkippedRow[] = []
  const seen = new Set<string>()
  data.slice(1).forEach((cells, i) => {
    const row = i + 2
    if (cells.every((c) => !c.trim())) return
    const get = (name: string) => cells[header.indexOf(name)]?.trim() ?? ''
    const skip = (reason: string) => skipped.push({ row, reason })

    if (cells.slice(header.length).some((c) => c.trim())) {
      return skip('Too many columns. Put quotes around text that contains commas.')
    }
    const empty = REQUIRED.filter((name) => !get(name))
    if (empty.length) return skip(`Missing ${empty.join(', ')}.`)
    const id = get('id')
    if (seen.has(id)) return skip(`ID ${id} is already used by an earlier row.`)
    seen.add(id)
    cards.push({
      id,
      hanzi: get('hanzi'),
      pinyin: get('pinyin'),
      meaning: get('meaning'),
      examples: parseExamples(get('examples')),
      deck: get('deck'),
    })
  })
  return { cards, skipped }
}
