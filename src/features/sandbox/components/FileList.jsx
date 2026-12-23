import { useState } from 'react'
import { FileCode2, FilePlus2, Folder, FolderPlus, Pencil, Trash2 } from 'lucide-react'
import NodeModules from './NodeModules'
import { ENTRY, checkName } from '@/features/projects'

const nameOf = (path) => path.split('/').pop()
const folderOf = (path) => (path.includes('/') ? path.split('/')[0] : '')

function IconButton({ label, icon: Icon, onClick }) {
  return (
    <button className="btn btn-ghost btn-square btn-xs" title={label} aria-label={label} onClick={onClick}>
      <Icon size={15} />
    </button>
  )
}

function NameInput({ kind, start = '', siblings, onSave, onCancel }) {
  const [name, setName] = useState(start)
  const [problem, setProblem] = useState(null)

  function handleKeyDown(event) {
    if (event.key === 'Escape') onCancel()
    if (event.key !== 'Enter') return
    const found = checkName(name.trim(), kind, siblings.filter((other) => other !== start))
    if (found) setProblem(found)
    else onSave(name.trim())
  }

  return (
    <div className="py-1">
      <input
        autoFocus
        className="input input-sm w-full"
        aria-label={kind === 'file' ? 'File name' : 'Folder name'}
        placeholder={kind === 'file' ? 'Button.js' : 'screens'}
        spellCheck={false}
        value={name}
        onChange={(event) => {
          setName(event.target.value)
          setProblem(null)
        }}
        onKeyDown={handleKeyDown}
        onBlur={onCancel}
      />
      {problem && <p role="alert" className="mt-1 text-sm text-error">{problem}</p>}
    </div>
  )
}

export default function FileList({
  files, folders, active, canEdit, onOpen, onCreateFile, onCreateFolder, onRenameFile, onRenameFolder, onDeleteFile, onDeleteFolder, fullView, onChangeView, projectFiles, installed, onView,
}) {
  // What's being typed: { action: 'new-file', folder }, { action: 'new-folder' },
  // { action: 'rename-file', path } or { action: 'rename-folder', folder }
  const [editing, setEditing] = useState({})
  const stopEditing = () => setEditing({})

  const pathsIn = (folder) => Object.keys(files).filter((path) => folderOf(path) === folder).sort()
  const join = (folder, name) => (folder ? `${folder}/${name}` : name)

  function nameInput(kind, start, siblings, save) {
    return (
      <NameInput
        key={`${editing.action}-${start}`}
        kind={kind}
        start={start}
        siblings={siblings}
        onCancel={stopEditing}
        onSave={(name) => {
          stopEditing()
          save(name)
        }}
      />
    )
  }

  function renderFile(path) {
    const name = nameOf(path)
    const folder = folderOf(path)
    if (editing.action === 'rename-file' && editing.path === path)
      return nameInput('file', name, pathsIn(folder).map(nameOf), (newName) => onRenameFile(path, join(folder, newName)))

    return (
      <div key={path} className={`flex items-center rounded ${path === active ? 'bg-base-300 font-bold' : ''}`}>
        <button
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 px-2 py-1 text-left"
          onClick={() => onOpen(path)}
        >
          <FileCode2 size={16} className="shrink-0" />
          <span className="truncate">{name}</span>
        </button>
        {canEdit && path !== ENTRY && (
          <>
            <IconButton label={`Rename ${name}`} icon={Pencil} onClick={() => setEditing({ action: 'rename-file', path })} />
            <IconButton label={`Delete ${name}`} icon={Trash2} onClick={() => onDeleteFile(path)} />
          </>
        )}
      </div>
    )
  }

  function renderFilesIn(folder) {
    return (
      <>
        {editing.action === 'new-file' &&
          editing.folder === folder &&
          nameInput('file', '', [...pathsIn(folder).map(nameOf), ...(folder ? [] : ['package.json'])], (name) => onCreateFile(join(folder, name)))}
        {pathsIn(folder).map(renderFile)}
      </>
    )
  }

  function renderFolder(folder) {
    return (
      <div key={folder} className="mt-2">
        {editing.action === 'rename-folder' && editing.folder === folder ? (
          nameInput('folder', folder, [...folders, 'node_modules'], (newName) => onRenameFolder(folder, newName))
        ) : (
          <div className="flex items-center">
            <p className="flex min-w-0 flex-1 items-center gap-2 px-2 py-1">
              <Folder size={16} className="shrink-0" />
              <span className="truncate">{folder}</span>
            </p>
            {canEdit && (
              <>
                <IconButton label={`New file in ${folder}`} icon={FilePlus2} onClick={() => setEditing({ action: 'new-file', folder })} />
                <IconButton label={`Rename ${folder}`} icon={Pencil} onClick={() => setEditing({ action: 'rename-folder', folder })} />
                <IconButton label={`Delete ${folder}`} icon={Trash2} onClick={() => onDeleteFolder(folder)} />
              </>
            )}
          </div>
        )}
        <div className="pl-4">{renderFilesIn(folder)}</div>
      </div>
    )
  }

  return (
    <nav className="h-full overflow-auto bg-base-200 p-3">
      <div className="mb-2 flex items-center">
        <h2 className="flex-1 font-bold">Files</h2>
        {canEdit && (
          <>
            <IconButton label="New file" icon={FilePlus2} onClick={() => setEditing({ action: 'new-file', folder: '' })} />
            <IconButton label="New folder" icon={FolderPlus} onClick={() => setEditing({ action: 'new-folder' })} />
          </>
        )}
      </div>

      <div className="join mb-2 flex">
        <button className={`btn btn-xs join-item flex-1 ${fullView ? '' : 'btn-neutral'}`} aria-pressed={!fullView} onClick={() => onChangeView(false)}>
          Simple
        </button>
        <button className={`btn btn-xs join-item flex-1 ${fullView ? 'btn-neutral' : ''}`} aria-pressed={fullView} onClick={() => onChangeView(true)}>
          Under the hood
        </button>
      </div>

      {editing.action === 'new-folder' && nameInput('folder', '', [...folders, 'node_modules'], onCreateFolder)}
      {renderFilesIn('')}
      {[...folders].sort().map(renderFolder)}

      {fullView && (
        <div className="mt-2 border-t border-base-300 pt-2">
          {Object.keys(projectFiles).map((path) => (
            <button
              key={path}
              className={`flex w-full cursor-pointer items-center gap-2 rounded px-2 py-1 text-left ${path === active ? 'bg-base-300 font-bold' : ''}`}
              onClick={() => onView(path)}
            >
              <FileCode2 size={16} className="shrink-0" />
              <span className="truncate">{path}</span>
            </button>
          ))}
          <NodeModules installed={installed} active={active} onView={onView} />
        </div>
      )}
    </nav>
  )
}