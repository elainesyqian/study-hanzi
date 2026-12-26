import { useRef, useState } from 'react'
import { gradeCard } from '../lib/cards'
import { advance } from '../lib/queue'
import { AGAIN } from '../lib/scheduler'
import type { CardRow, Grade } from '../lib/types'

const GRADES: [Grade, string][] = [
  [1, 'Again'],
  [2, 'Hard'],
  [3, 'Good'],
  [4, 'Easy'],
]
/** Long enough to see the pressed button turn red. */
const PRESS_MS = 140

export function Study(props: { cards: CardRow[]; extra: boolean; onClose: () => void }) {
  const [queue, setQueue] = useState(props.cards)
  const [flipped, setFlipped] = useState(false)
  const [pressed, setPressed] = useState<Grade | null>(null)
  const [failed, setFailed] = useState(false)
  const busy = useRef(false)
  const card = queue[0]
  const total = props.cards.length
  const finished = total - queue.length

  const grade = async (value: Grade) => {
    if (busy.current) return
    busy.current = true
    setPressed(value)
    setFailed(false)
    try {
      await Promise.all([
        gradeCard(card.id, value, props.extra),
        new Promise((done) => setTimeout(done, PRESS_MS)),
      ])
      const rest = advance(queue, value === AGAIN)
      if (!rest.length) return props.onClose()
      setQueue(rest)
      setFlipped(false)
    } catch (e) {
      console.error(e)
      setFailed(true)
    } finally {
      busy.current = false
      setPressed(null)
    }
  }

  return (
    <div className="screen study">
      <div>
        <button className="close" aria-label="Close study session" onClick={props.onClose}>
          ×
        </button>
      </div>
      <div
        className="progress"
        role="progressbar"
        aria-label="Cards finished"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={finished}
      >
        <div style={{ width: `${(finished / total) * 100}%` }} />
      </div>
      <button
        // A new element per turn, so the next answer can't flash during the change.
        key={`${card.id}-${finished}-${queue.length}`}
        className="card"
        aria-label={flipped ? undefined : `${card.hanzi}. Show answer`}
        onClick={() => setFlipped(true)}
      >
        <span className="card-inner">
          <span
            lang="zh-CN"
            className="hanzi"
            style={{ fontSize: Math.min(160, Math.floor(300 / [...card.hanzi].length)) }}
          >
            {card.hanzi}
          </span>
          <span className="answer" data-hidden={!flipped} aria-hidden={!flipped}>
            <span className="pinyin">{card.pinyin}</span>
            <span className="meaning">{card.meaning}</span>
            {card.examples.length > 0 && <span className="rule" />}
            {card.examples.map((e, i) => (
              <span key={i} lang="zh-CN" className="example">
                {[e.word, e.meaning].filter(Boolean).join(' · ')}
              </span>
            ))}
          </span>
        </span>
      </button>
      {failed && (
        <div role="alert" className="error">
          That answer couldn’t be saved. Try again.
        </div>
      )}
      <div className="four grades">
        {flipped &&
          GRADES.map(([value, label]) => (
            <button key={value} data-pressed={pressed === value} onClick={() => grade(value)}>
              {label}
            </button>
          ))}
      </div>
    </div>
  )
}
