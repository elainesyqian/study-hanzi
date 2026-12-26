import { useState } from 'react'
import { Sheet } from '../components/Sheet'

const REVIEW_AMOUNTS = [0, 5, 10, 20]
const NEW_AMOUNTS = [0, 3, 5, 10]

const best = (amounts: number[], wanted: number, available: number) =>
  Math.max(...amounts.filter((n) => n <= Math.min(wanted, available)))

function Amounts(props: {
  label: string
  amounts: number[]
  available: number
  value: number
  onChange: (n: number) => void
}) {
  return (
    <div role="group" aria-label={props.label}>
      <div className="amounts-head">
        <div>{props.label}</div>
        <div className="muted">{props.available} available</div>
      </div>
      <div className="four">
        {props.amounts.map((n) => (
          <button
            key={n}
            className="amount"
            aria-pressed={n === props.value}
            disabled={n > props.available}
            onClick={() => props.onChange(n)}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  )
}

export function StudyMore(props: {
  reviewsAvailable: number
  newAvailable: number
  onStart: (reviews: number, fresh: number) => void
  onClose: () => void
}) {
  const [reviews, setReviews] = useState(() => best(REVIEW_AMOUNTS, 10, props.reviewsAvailable))
  const [fresh, setFresh] = useState(() => best(NEW_AMOUNTS, 5, props.newAvailable))
  const total = reviews + fresh
  return (
    <Sheet title="Study more" onClose={props.onClose}>
      <Amounts
        label="Review cards"
        amounts={REVIEW_AMOUNTS}
        available={props.reviewsAvailable}
        value={reviews}
        onChange={setReviews}
      />
      <Amounts
        label="New cards"
        amounts={NEW_AMOUNTS}
        available={props.newAvailable}
        value={fresh}
        onChange={setFresh}
      />
      <button className="primary" disabled={total === 0} onClick={() => props.onStart(reviews, fresh)}>
        Start {total} cards
      </button>
    </Sheet>
  )
}
