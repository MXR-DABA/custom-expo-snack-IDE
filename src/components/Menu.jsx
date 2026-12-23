import { useEffect, useId, useRef, useState } from 'react'

// A button that opens a small box under it. It closes with Escape, or by clicking somewhere else.
export default function Menu({ button, label, className, children }) {
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  const opener = useRef(null)
  const id = useId()

  useEffect(() => {
    if (!open) return
    const close = () => setOpen(false)
    const closeIfOutside = (event) => !box.current.contains(event.target) && close()
    const closeOnEscape = (event) => {
      if (event.key !== 'Escape') return
      close()
      opener.current.focus()
    }
    document.addEventListener('pointerdown', closeIfOutside)
    document.addEventListener('focusin', closeIfOutside)
    document.addEventListener('keydown', closeOnEscape)
    window.addEventListener('blur', close) // clicking inside the phone
    return () => {
      document.removeEventListener('pointerdown', closeIfOutside)
      document.removeEventListener('focusin', closeIfOutside)
      document.removeEventListener('keydown', closeOnEscape)
      window.removeEventListener('blur', close)
    }
  }, [open])

  // Picking a button closes the box. Checkboxes leave it open.
  function closeAfterChoice(event) {
    if (!event.target.closest('button')) return
    setOpen(false)
    opener.current.focus()
  }

  return (
    <div ref={box} className="relative">
      <button ref={opener} className={className} aria-label={label} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        {button}
      </button>
      <div id={id} hidden={!open} onClick={closeAfterChoice} className="absolute top-full right-0 z-50 mt-2 min-w-56 rounded-box border border-base-300 bg-base-100 p-2 shadow-lg">
        {children}
      </div>
    </div>
  )
}

export function MenuItem({ icon: Icon, children, ...props }) {
  return (
    <button className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-field px-3 text-left hover:bg-tint" {...props}>
      <Icon size={20} className="shrink-0" aria-hidden="true" />
      {children}
    </button>
  )
}