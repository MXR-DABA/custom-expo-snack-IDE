import { useState } from 'react'
import { ChevronDown, ChevronRight, File, Folder, Package } from 'lucide-react'

// jsDelivr serves the real files of every npm package, exactly as npm installs them.
const LISTS = 'https://data.jsdelivr.com/v1/packages/npm'
const FILES = 'https://cdn.jsdelivr.net/npm'

const NOT_TEXT = /\.(png|jpe?g|gif|webp|ico|ttf|otf|woff2?|jar|aar|so|a|zip|tgz|gz|wasm|hbc|mp3|mp4|keystore)$/i
const MAX_BYTES = 500_000

async function getJson(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url} answered ${response.status}`)
  return response.json()
}

// Turns a range like ~58.0.26 into one exact version, then lists its files.
async function listFiles(name, range) {
  const { version } = await getJson(`${LISTS}/${name}/resolved?specifier=${encodeURIComponent(range)}`)
  const { files } = await getJson(`${LISTS}/${name}@${version}?structure=tree`)
  return { version, files }
}

async function readFile(name, version, path) {
  const response = await fetch(`${FILES}/${name}@${version}/${encodeURI(path)}`)
  if (!response.ok) throw new Error(`${path} answered ${response.status}`)
  return response.text()
}

const foldersFirst = (a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'directory' ? -1 : 1)

function Row({ icon: Icon, name, open, active, disabled, title, onClick, children }) {
  const Arrow = open ? ChevronDown : ChevronRight
  return (
    <>
      <button
        className={`flex w-full cursor-pointer items-center gap-1 rounded-field py-1 text-left disabled:cursor-default disabled:opacity-60 ${active ? 'bg-tint font-semibold' : 'hover:bg-base-200'}`}
        aria-expanded={open}
        disabled={disabled}
        title={title}
        onClick={onClick}
      >
        {open === undefined ? <span className="w-4 shrink-0" /> : <Arrow size={16} className="shrink-0" />}
        <Icon size={16} className="shrink-0" />
        <span className="truncate">{name}</span>
      </button>
      {open && <div className="ml-2 border-l border-base-300 pl-1">{children}</div>}
    </>
  )
}

function Entry({ entry, path, active, onOpen }) {
  const [open, setOpen] = useState(false)
  const fullPath = path ? `${path}/${entry.name}` : entry.name

  if (entry.type === 'directory')
    return (
      <Row icon={Folder} name={entry.name} open={open} onClick={() => setOpen(!open)}>
        {open &&
          [...entry.files].sort(foldersFirst).map((child) => (
            <Entry key={child.name} entry={child} path={fullPath} active={active} onOpen={onOpen} />
          ))}
      </Row>
    )

  const problem = NOT_TEXT.test(entry.name) ? "This isn't a text file." : entry.size > MAX_BYTES ? 'This file is too big to show.' : undefined
  return (
    <Row
      icon={File}
      name={entry.name}
      active={active.endsWith(`/${fullPath}`)}
      disabled={Boolean(problem)}
      title={problem}
      onClick={() => onOpen(fullPath)}
    />
  )
}

function InstalledPackage({ name, range, active, onView }) {
  const [open, setOpen] = useState(false)
  const [found, setFound] = useState(null) // { version, files } once loaded
  const [problem, setProblem] = useState(null)
  const root = `node_modules/${name}`

  async function toggle() {
    setOpen(!open)
    if (open || found) return
    setProblem(null)
    try {
      setFound(await listFiles(name, range))
    } catch {
      setProblem("Couldn't load these files.")
    }
  }

  async function openFile(path) {
    setProblem(null)
    try {
      onView(`${root}/${path}`, await readFile(name, found.version, path))
    } catch {
      setProblem("Couldn't open that file.")
    }
  }

  return (
    <Row icon={Package} name={name} open={open} onClick={toggle}>
      {problem && <p role="alert" className="text-sm text-red-700 dark:text-red-300">⚠️ {problem}</p>}
      {!found && !problem && <p className="text-sm text-amber-700 dark:text-amber-300">⏳ Loading…</p>}
      {found &&
        [...found.files].sort(foldersFirst).map((entry) => (
          <Entry key={entry.name} entry={entry} path="" active={active.startsWith(`${root}/`) ? active : ''} onOpen={openFile} />
        ))}
    </Row>
  )
}

export default function NodeModules({ installed, active, onView }) {
  const [open, setOpen] = useState(false)
  return (
    <Row icon={Folder} name="node_modules" open={open} onClick={() => setOpen(!open)}>
      {Object.keys(installed).sort().map((name) => (
        // The version is part of the key, so changing it loads the new files.
        <InstalledPackage key={`${name}@${installed[name]}`} name={name} range={installed[name]} active={active} onView={onView} />
      ))}
    </Row>
  )
}