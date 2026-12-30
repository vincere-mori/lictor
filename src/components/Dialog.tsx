import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Icon } from './icons'

export function Dialog({ children, title, close }: { children: ReactNode; title: string; close?: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const label = useId()
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    dialog.querySelector<HTMLInputElement>('[data-focus]')?.focus()
    return () => dialog.close()
  }, [])

  return (
    <dialog ref={ref} aria-labelledby={label} className={close ? 'modal' : 'alarm'}
      onCancel={event => { event.preventDefault(); close?.() }}
      onClick={event => { if (event.target === ref.current) close?.() }}>
      <div className="dialog-body">
        <div className="dialog-head">
          <h2 id={label}>{title}</h2>
          {close && <button className="icon" aria-label="Закрыть" onClick={close}><Icon name="close" /></button>}
        </div>
        {children}
      </div>
    </dialog>
  )
}
