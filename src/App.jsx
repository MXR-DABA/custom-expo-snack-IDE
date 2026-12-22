import { useEffect, useState } from 'react'
import Console from './Console'
import Editor from './Editor'
import FileList from './FileList'
import Phone from './Phone'
import { ENTRY, STARTER_FILES, STARTER_FOLDERS, loadProject, saveProject } from './project'
import { useSnack } from './useSnack'

export default function App() {
  const [saved] = useState(loadProject)
  const [files, setFiles] = useState(saved.files) // { 'components/Counter.js': 'its code', ... }
  const [folders, setFolders] = useState(saved.folders) // ['components', ...]
  const [active, setActive] = useState(ENTRY) // the file that's open
  const [editorKey, setEditorKey] = useState(0) // a new key gives us a fresh editor
  const [jumpTo, setJumpTo] = useState(null) // the line to show after clicking an error
  const snack = useSnack(files)

  useEffect(() => {
    saveProject({ files, folders })
  }, [files, folders])

  function editFile(path, code) {
    setFiles((current) => ({ ...current, [path]: code }))
  }

  function startOver() {
    if (!window.confirm("Replace everything with the starter project? You can't undo this.")) return
    setFiles(STARTER_FILES)
    setFolders(STARTER_FOLDERS)
    setActive(ENTRY)
    setEditorKey(editorKey + 1)
    setJumpTo(null)
  }

  function showError(path, line, column) {
    setActive(path)
    setJumpTo({ line, column })
  }

  function createFile(path) {
    setFiles({ ...files, [path]: '' })
    setActive(path)
  }

  function renameFile(oldPath, newPath) {
    const { [oldPath]: code, ...others } = files
    setFiles({ ...others, [newPath]: code })
    if (active === oldPath) setActive(newPath)
  }

  function deleteFile(path) {
    if (!window.confirm(`Delete ${path}? You can't undo this.`)) return
    const { [path]: _deleted, ...others } = files
    setFiles(others)
    if (active === path) setActive(ENTRY)
  }

  function createFolder(name) {
    setFolders([...folders, name])
  }

  function renameFolder(oldName, newName) {
    // Every file inside has the folder in its path, so those change too.
    const move = (path) => (path.startsWith(`${oldName}/`) ? newName + path.slice(oldName.length) : path)
    setFolders(folders.map((folder) => (folder === oldName ? newName : folder)))
    setFiles(Object.fromEntries(Object.entries(files).map(([path, code]) => [move(path), code])))
    setActive(move(active))
  }

  function deleteFolder(name) {
    const isInside = (path) => path.startsWith(`${name}/`)
    const count = Object.keys(files).filter(isInside).length
    const warning = count ? ` and the ${count} file${count === 1 ? '' : 's'} inside` : ''
    if (!window.confirm(`Delete ${name}${warning}? You can't undo this.`)) return
    setFolders(folders.filter((folder) => folder !== name))
    setFiles(Object.fromEntries(Object.entries(files).filter(([path]) => !isInside(path))))
    if (isInside(active)) setActive(ENTRY)
  }

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between border-b border-base-300 p-3">
        <h1 className="text-lg font-bold">React Native Sandbox</h1>
        <button className="btn btn-sm" onClick={startOver}>Start over</button>
      </header>

      <main className="flex min-h-0 flex-1">
        <FileList
          files={files}
          folders={folders}
          active={active}
          onOpen={setActive}
          onCreateFile={createFile}
          onCreateFolder={createFolder}
          onRenameFile={renameFile}
          onRenameFolder={renameFolder}
          onDeleteFile={deleteFile}
          onDeleteFolder={deleteFolder}
        />
        <section className="flex min-w-0 flex-1 flex-col">
          <h2 className="p-3 font-bold">{active}</h2>
          <Editor key={editorKey} path={active} files={files} onChange={editFile} jumpTo={jumpTo} />
          <Console logs={snack.logs} error={snack.error} files={files} onClear={snack.clearLogs} onShowError={showError} />
        </section>
        <Phone snack={snack} />
      </main>
    </div>
  )
}