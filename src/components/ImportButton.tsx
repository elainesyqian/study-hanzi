import { decodeCsv, ImportError, parseCsv } from '../lib/csv'
import { FileButton } from './FileButton'
import type { ImportRequest } from './ImportFlow'

export function ImportButton(props: { className: string; onImport: (r: ImportRequest) => void }) {
  const read = async (file: File) => {
    try {
      const parsed = parseCsv(decodeCsv(await file.arrayBuffer()))
      props.onImport({ parsed, source: 'file' })
    } catch (e) {
      const error = e instanceof ImportError ? e.message : 'This file couldn’t be read.'
      props.onImport({ error })
    }
  }
  return (
    <FileButton
      label="Import cards"
      accept=".csv,text/csv,text/comma-separated-values,text/plain"
      className={props.className}
      onFile={read}
    />
  )
}
