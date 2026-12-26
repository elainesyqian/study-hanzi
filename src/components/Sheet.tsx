import { useEffect, useRef, type ReactNode } from 'react'

export function Sheet(props: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current!.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-label={props.title}
      onClose={props.onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
    >
      <div className="sheet-body">
        <div className="sheet-head">
          <h2>{props.title}</h2>
          <button className="close" aria-label="Close" onClick={() => ref.current!.close()}>
            ×
          </button>
        </div>
        {props.children}
      </div>
    </dialog>
  )
}
