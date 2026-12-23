import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { isModulePreloaded } from 'snack-sdk'
import { SDK_VERSION } from '../hooks/useSnack'

const GREEN = 'text-green-700 dark:text-green-300'
const AMBER = 'text-amber-700 dark:text-amber-300'
const RED = 'text-red-700 dark:text-red-300'

async function searchNpm(text, signal) {
  const response = await fetch(`https://registry.npmjs.org/-/v1/search?size=6&text=${encodeURIComponent(text)}`, { signal })
  if (!response.ok) throw new Error(`npm answered ${response.status}`)
  const { objects } = await response.json()
  return objects.map(({ package: { name, version, description } }) => ({ name, version, description }))
}

export default function Packages({ packages, status, bestVersions, canEdit, onAdd, onRemove }) {
  const [text, setText] = useState('')
  const [results, setResults] = useState(null) // null until npm answers
  const [failed, setFailed] = useState(false)
  const query = text.trim()

  // Search a moment after the typing stops, and ignore answers to older searches.
  useEffect(() => {
    if (!query) return
    const search = new AbortController()
    const timer = setTimeout(() => {
      searchNpm(query, search.signal)
        .then(setResults)
        .catch(() => !search.signal.aborted && setFailed(true))
    }, 300)
    return () => {
      clearTimeout(timer)
      search.abort()
    }
  }, [query])

  function changeText(newText) {
    setText(newText)
    setResults(null)
    setFailed(false)
  }

  function renderResult({ name, version, description }) {
    const included = isModulePreloaded(name, SDK_VERSION)
    const added = name in packages
    return (
      <li key={name}>
        <button
          className="w-full cursor-pointer rounded px-2 py-1 text-left hover:bg-tint disabled:cursor-default"
          disabled={included || added}
          onClick={() => {
            onAdd(name, bestVersions?.[name] ?? version)
            changeText('')
          }}
        >
          <span className="block font-bold break-words">{name}</span>
          {included && <span className={`text-sm ${GREEN}`}>📦 Already built in. Just import it.</span>}
          {added && <span className={`text-sm ${GREEN}`}>✅ Already added.</span>}
          {!included && !added && <span className="line-clamp-2 text-sm">{description}</span>}
        </button>
      </li>
    )
  }

  function renderPackage(name) {
    // Once it's ready, the handle ends with the exact version, like "dayjs@1.11.23".
    const { handle, error } = status[name] ?? {}
    const version = handle?.split('@').pop()
    return (
      <li key={name} className="py-1 pl-2">
        <div className="flex items-center gap-2">
          <span className="min-w-0 flex-1 truncate" title={name}>{name}</span>
          {!error && version && <span className={`text-sm ${GREEN}`}>✅ {version}</span>}
          {!error && !version && <span className={`text-sm ${AMBER}`}>⏳ Adding…</span>}
          {canEdit && (
            <button className="btn btn-ghost btn-square btn-xs" aria-label={`Remove ${name}`} onClick={() => onRemove(name)}>
              <Trash2 size={15} />
            </button>
          )}
        </div>
        {error && <p role="alert" className={`text-sm ${RED}`}>❌ Couldn't add this. It may not work in Expo Go.</p>}
      </li>
    )
  }

  return (
    <section aria-label="Packages" className="flex h-full flex-col gap-2 bg-base-100 p-3">
      <h2 className="font-bold">Packages</h2>
      {canEdit && (
        <input
          type="search"
          className="input w-full shrink-0 border-muted"
          aria-label="Search npm packages"
          placeholder="Search npm"
          spellCheck={false}
          value={text}
          onChange={(event) => changeText(event.target.value)}
        />
      )}
      <div className="min-h-0 overflow-auto">
        {query && (
          <>
            {failed && <p role="alert" className={RED}>⚠️ Couldn't reach npm. Check your internet.</p>}
            {!failed && !results && <p className={AMBER}>🔎 Searching…</p>}
            {results?.length === 0 && <p className={AMBER}>🤷 No packages found.</p>}
            {results && <ul>{results.map(renderResult)}</ul>}
          </>
        )}
        {!query && <ul>{Object.keys(packages).sort().map(renderPackage)}</ul>}
      </div>
    </section>
  )
}