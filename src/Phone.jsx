import { useCallback, useEffect, useRef, useState } from 'react'
import { RotateCw } from 'lucide-react'
import QRPanel from './QRPanel'

// The phone is drawn at full size, then shrunk to fit. The app inside still sees 390 x 844.
const WIDTH = 390
const HEIGHT = 844
const BORDER = 12

export default function Phone({ snack }) {
  const { previewRef, previewURL, previewReady, restart, phones, phoneURL, goOnline } = snack
  const box = useRef(null)
  const [scale, setScale] = useState(0.7)
  const [tab, setTab] = useState('preview') // 'preview' or 'qr'

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (width === 0) return // hidden behind the QR code
      setScale(Math.min(1, width / (WIDTH + BORDER * 2), height / (HEIGHT + BORDER * 2)))
    })
    observer.observe(box.current)
    return () => observer.disconnect()
  }, [])

  // Snack sends code to the phone through the iframe's window.
  const connectFrame = useCallback(
    (frame) => {
      previewRef.current = frame?.contentWindow ?? null
    },
    [previewRef]
  )

  function showQR() {
    setTab('qr')
    goOnline() // real phones connect through Expo, so only do this when someone asks
  }

  return (
    <aside className="flex w-88 shrink-0 flex-col gap-3 bg-base-200 p-3">
      <div className="flex items-center justify-between">
        <div className="join">
          <button className={`btn btn-sm join-item ${tab === 'preview' ? 'btn-neutral' : ''}`} aria-pressed={tab === 'preview'} onClick={() => setTab('preview')}>
            Preview
          </button>
          <button className={`btn btn-sm join-item ${tab === 'qr' ? 'btn-neutral' : ''}`} aria-pressed={tab === 'qr'} onClick={showQR}>
            My phone
          </button>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={restart}>
          <RotateCw size={16} /> Restart
        </button>
      </div>

      {tab === 'qr' && <QRPanel url={phoneURL} phones={phones} />}

      {/* Hidden instead of removed, so the app keeps running behind the QR code. */}
      <div ref={box} className={tab === 'preview' ? 'flex min-h-0 flex-1 justify-center overflow-hidden' : 'hidden'}>
        <div style={{ width: (WIDTH + BORDER * 2) * scale }}>
          <div
            className="relative origin-top-left overflow-hidden border-black bg-white"
            style={{
              boxSizing: 'content-box',
              width: WIDTH,
              height: HEIGHT,
              borderWidth: BORDER,
              borderRadius: 52,
              transform: `scale(${scale})`,
            }}
          >
            {previewURL && <iframe ref={connectFrame} title="Your app" src={previewURL} className="h-full w-full" />}
            {!previewReady && (
              <p role="status" className="absolute inset-0 grid place-items-center bg-white text-xl text-black">
                Starting your phone…
              </p>
            )}
          </div>
        </div>
      </div>
    </aside>
  )
}