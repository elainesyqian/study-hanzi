import { useState } from 'react'
import { FileButton } from '../components/FileButton'
import { FlameIcon } from '../components/icons'
import { Nav } from '../components/Nav'
import { Sheet } from '../components/Sheet'
import { createBackup, parseBackup, RestoreError, restoreBackup, shareBackup } from '../lib/backup'
import { updateSettings } from '../lib/db'
import { isMastered } from '../lib/scheduler'
import { daysAgo, streak } from '../lib/time'
import type { CardRow, ReviewRow } from '../lib/types'

type Notice =
  | { title: string; message: string }
  | { title: string; backup: ReturnType<typeof parseBackup> }

export function Progress(props: {
  cards: CardRow[]
  reviews: ReviewRow[]
  lastBackupAt: number | null
  now: number
  onRestored: () => void
  onHome: () => void
}) {
  const [notice, setNotice] = useState<Notice | null>(null)
  const learned = props.cards.filter((c) => isMastered(c.srs)).length
  const days = streak(props.reviews.map((r) => r.day), props.now)

  const exportBackup = async () => {
    try {
      const at = Date.now()
      if (await shareBackup(await createBackup(at))) await updateSettings({ lastBackupAt: at })
    } catch (e) {
      console.error(e)
      setNotice({ title: 'Export backup', message: 'The backup couldn’t be saved. Try again.' })
    }
  }

  const readBackup = async (file: File) => {
    try {
      setNotice({ title: 'Replace everything?', backup: parseBackup(await file.text()) })
    } catch (e) {
      const message = e instanceof RestoreError ? e.message : 'This file couldn’t be read.'
      setNotice({ title: 'Restore from file', message })
    }
  }

  const restore = async (backup: ReturnType<typeof parseBackup>) => {
    try {
      await restoreBackup(backup)
      setNotice({ title: 'Backup restored', message: 'Your cards and progress are back.' })
      props.onRestored()
    } catch (e) {
      console.error(e)
      setNotice({
        title: 'Restore from file',
        message: 'The backup couldn’t be restored, so nothing was changed.',
      })
    }
  }

  return (
    <div className="screen">
      <h1>Progress</h1>
      <main className="content">
        <div className="two">
          <div className="panel stat">
            <div className="stat-number">{learned}</div>
            <div className="muted">{learned === 1 ? 'character' : 'characters'} learned</div>
          </div>
          <div className="panel stat">
            <div className="stat-number">
              {days}
              {days > 0 && <FlameIcon />}
            </div>
            <div className="muted">day streak</div>
          </div>
        </div>
        <h2 className="backup-title">Backup</h2>
        <div className="muted">
          {props.lastBackupAt === null
            ? 'Never backed up'
            : `Last backed up ${daysAgo(props.lastBackupAt, props.now)}`}
        </div>
        <div className="two">
          <button className="primary" onClick={exportBackup}>
            Export backup
          </button>
          <FileButton
            label="Restore from file"
            accept=".json,application/json"
            className="secondary"
            onFile={readBackup}
          />
        </div>
      </main>
      <Nav current="progress" onChange={props.onHome} />
      {notice && (
        <Sheet key={notice.title} title={notice.title} onClose={() => setNotice(null)}>
          {'message' in notice ? (
            <p>{notice.message}</p>
          ) : (
            <>
              <p>
                This replaces all cards and progress on this device with the backup from{' '}
                {new Date(notice.backup.exportedAt).toLocaleDateString(undefined, { dateStyle: 'long' })} (
                {notice.backup.cards.length} cards, {notice.backup.reviews.length} reviews). Anything
                newer is lost.
              </p>
              <button className="primary" onClick={() => restore(notice.backup)}>
                Replace everything
              </button>
            </>
          )}
        </Sheet>
      )}
    </div>
  )
}
