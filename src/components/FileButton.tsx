import { useRef } from 'react'

export function FileButton(props: {
  label: string
  accept: string
  className: string
  onFile: (file: File) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <button className={props.className} onClick={() => input.current!.click()}>
        {props.label}
      </button>
      <input
        ref={input}
        type="file"
        accept={props.accept}
        aria-label={props.label}
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = '' // so the same file can be picked again
          if (file) props.onFile(file)
        }}
      />
    </>
  )
}
