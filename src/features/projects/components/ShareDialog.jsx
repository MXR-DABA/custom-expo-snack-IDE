import { useEffect, useRef, useState } from 'react'
import { projectURL } from '@/utils/navigation'
import { setShared } from '../api/projects'

export default function ShareDialog({ id, isShared, onChange, onClose }) {
  const dialog = useRef(null)
  const link = useRef(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)

  useEffect(() => {
    dialog.current.showModal()
  }, [])

  async function toggle() {
    setBusy(true)
    setMessage(null)
    try {
      await setShared(id, !isShared)
      onChange(!isShared)
    } catch {
      setMessage("⚠️ Couldn't change that. Try again.")
    }
    setBusy(false)
  }

  async function copy() {
    link.current.select()
    try {
      await navigator.clipboard.writeText(projectURL(id))
      setMessage('✅ Copied')
    } catch {
      setMessage('Press Ctrl+C to copy.')
    }
  }

  return (
    <dialog ref={dialog} className="modal" aria-label="Share project" onClose={onClose}>
      <div className="modal-box space-y-4">
        <h2 className="text-lg font-bold">Share project</h2>
        <label className="flex cursor-pointer items-center gap-3">
          <input type="checkbox" className="toggle toggle-primary" checked={isShared} disabled={busy} onChange={toggle} />
          Anyone with the link can view and fork it
        </label>
        {isShared ? (
          <div className="flex gap-2">
            <input ref={link} readOnly className="input flex-1 border-muted" aria-label="Share link" value={projectURL(id)} />
            <button className="btn btn-primary" onClick={copy}>Copy</button>
          </div>
        ) : (
          <p>Right now, only you can open this project.</p>
        )}
        {message && <p role="status">{message}</p>}
        <form method="dialog" className="text-right">
          <button className="btn">Done</button>
        </form>
      </div>
    </dialog>
  )
}