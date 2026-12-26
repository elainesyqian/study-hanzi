import { useState } from 'react'
import { BackIcon } from '../components/icons'
import { updateSettings } from '../lib/db'
import type { SettingsRow } from '../lib/types'

function Slider(props: {
  label: string
  value: number
  max: number
  step: number
  onChange: (n: number) => void
}) {
  return (
    <label className="slider">
      <span className="slider-head">
        <span>{props.label}</span>
        <span className="slider-value">{props.value}</span>
      </span>
      <input
        type="range"
        min={0}
        max={props.max}
        step={props.step}
        value={props.value}
        style={{ '--filled': `${(props.value / props.max) * 100}%` } as React.CSSProperties}
        onChange={(e) => props.onChange(Number(e.target.value))}
      />
    </label>
  )
}

export function Settings(props: { settings: SettingsRow; onClose: () => void }) {
  const [total, setTotal] = useState(props.settings.totalLimit)
  const [fresh, setFresh] = useState(props.settings.newLimit)

  const save = async () => {
    await updateSettings({ totalLimit: total, newLimit: fresh })
    props.onClose()
  }

  return (
    <div className="screen settings">
      <button className="icon-button back" aria-label="Back to today" onClick={props.onClose}>
        <BackIcon />
      </button>
      <h1>Study settings</h1>
      <main className="content">
        <h2>Daily limits</h2>
        <Slider
          label="Total cards"
          value={total}
          max={100}
          step={5}
          onChange={(n) => {
            setTotal(n)
            setFresh(Math.min(fresh, n))
          }}
        />
        <Slider
          label="New cards"
          value={fresh}
          max={20}
          step={1}
          onChange={(n) => setFresh(Math.min(n, total))}
        />
      </main>
      <button className="primary" onClick={save}>
        Save
      </button>
    </div>
  )
}
