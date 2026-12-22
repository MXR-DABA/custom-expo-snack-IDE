import { useEffect, useRef } from 'react'

const RED = 'text-red-700 dark:text-red-300'
const COLORS = { error: RED, warn: 'text-amber-700 dark:text-amber-300' }

// Snack adds lines about its own steps. Students only need the message and the code.
const tidy = (message) =>
  message
    .split('\n')
    .filter((line) => !/^\s*(Evaluating|Loading) /.test(line))
    .join('\n')
    .replace(/\/?module:\/{1,2}/g, '')
    .trim()

export default function Console({ logs, error, files, onClear, onShowError }) {
  const list = useRef(null)
  const errorBox = useRef(null)

  // Scroll to the newest line, or to the top of the error if there is one.
  useEffect(() => {
    const box = list.current
    box.scrollTop = errorBox.current ? errorBox.current.offsetTop - box.offsetTop : box.scrollHeight
  }, [logs, error])

  const [summary, ...details] = error ? tidy(error.message).split('\n') : []
  const errorFile = error?.fileName?.replace(/^.*?:\/{2,3}/, '')

  return (
    <section aria-label="Console" className="flex h-full flex-col">
      <div className="flex items-center justify-between bg-base-200 px-3 py-1">
        <h2 className="font-bold">Console</h2>
        <button className="btn btn-ghost btn-xs" onClick={onClear}>Clear</button>
      </div>

      <div ref={list} className="min-h-0 flex-1 overflow-auto px-3 py-2 font-mono text-sm">
        {logs.length === 0 && !error && <p>Use console.log() to print here.</p>}

        {logs.map((log) => (
          <pre key={log.id} className={`whitespace-pre-wrap ${COLORS[log.type] ?? ''}`}>
            {log.phone && <b>[{log.phone}] </b>}
            {log.message}
          </pre>
        ))}

        {error && (
          <div ref={errorBox} role="alert" className="rounded border-2 border-red-700 p-2 dark:border-red-300">
            <pre className={`font-bold whitespace-pre-wrap ${RED}`}>            {summary.startsWith('Unable to resolve module') && (
              <p className="font-sans">Check the spelling. If it's an npm package, add it under Packages.</p>
            )}</pre>
            {error.lineNumber && files[errorFile] !== undefined && (
              <button
                className="link font-sans font-bold"
                onClick={() => onShowError(errorFile, error.lineNumber, error.columnNumber)}
              >
                Go to {errorFile}, line {error.lineNumber}
              </button>
            )}
            {details.length > 0 && <pre className="mt-2 whitespace-pre-wrap">{details.join('\n').trimEnd()}</pre>}
          </div>
        )}
      </div>
    </section>
  )
}