import { useEffect, useMemo, useState } from 'react'
import { Group, Panel, Separator, useDefaultLayout } from 'react-resizable-panels'
import Console from './Console'
import Editor from './Editor'
import FileList from './FileList'
import Packages from './Packages'
import Phone from './Phone'
import { ENTRY, STARTER_FILES, STARTER_FOLDERS, loadProject, makeProjectFiles, saveProject } from './project'
import { useSaved } from './useSaved'
import { useSnack } from './useSnack'

// A border you can drag. It also works with the arrow keys, and double-clicking resets it.
function Border({ vertical }) {
  return (
    <Separator
      className={`bg-base-300 transition-colors data-[separator=active]:bg-blue-600 data-[separator=hover]:bg-blue-600 ${vertical ? 'w-1' : 'h-1'}`}
    />
  )
}

export default function App() {
  const [saved] = useState(loadProject)
  const [files, setFiles] = useState(saved.files) // { 'components/Counter.js': 'its code', ... }
  const [folders, setFolders] = useState(saved.folders) // ['components', ...]
  const [packages, setPackages] = useState(saved.packages) // { dayjs: '1.11.13', ... }
  const [active, setActive] = useState(ENTRY) // the file that's open
  const [editorKey, setEditorKey] = useState(0) // a new key gives us a fresh editor
  const [jumpTo, setJumpTo] = useState(null) // the line to show after clicking an error
  const [viewing, setViewing] = useState(null) // a read-only file: { path, code }
  const [showFiles, setShowFiles] = useSaved('sandbox-show-files', true)
  const [showPackages, setShowPackages] = useSaved('sandbox-show-packages', true)
  const [fullView, setFullView] = useSaved('sandbox-full-view', false)
  const snack = useSnack(files, packages)

  // Remember where the borders were dragged, separately for each set of open panels.
  const showLeft = showFiles || showPackages
  const columns = useDefaultLayout({ id: 'sandbox-columns', panelIds: showLeft ? ['left', 'code', 'phone'] : ['code', 'phone'] })
  const leftRows = useDefaultLayout({ id: 'sandbox-left', panelIds: ['files', 'packages'].filter((id) => (id === 'files' ? showFiles : showPackages)) })
  const codeRows = useDefaultLayout({ id: 'sandbox-code', panelIds: ['editor', 'console'] })

  const { installed } = snack
  const projectFiles = useMemo(() => makeProjectFiles(files, installed), [files, installed])

  // What the editor shows: the student's file, or a read-only one.
  const openPath = viewing?.path ?? active
  const editorFiles = useMemo(
    () => (viewing ? { ...files, [viewing.path]: projectFiles[viewing.path] ?? viewing.code } : files),
    [files, projectFiles, viewing]
  )

  useEffect(() => {
    saveProject({ files, folders, packages })
  }, [files, folders, packages])

  // Some packages rely on others. Add those automatically, like npm does.
  const { neededPackages } = snack
  useEffect(() => {
    const needed = Object.entries(neededPackages).map(([name, { wantedVersion }]) => [name, wantedVersion ?? '*'])
    if (needed.length > 0) setPackages((current) => ({ ...Object.fromEntries(needed), ...current }))
  }, [neededPackages])

  function openFile(path) {
    setViewing(null)
    setActive(path)
  }

  function viewFile(path, code) {
    setViewing({ path, code })
  }

  function changeView(full) {
    setFullView(full)
    if (!full) setViewing(null)
  }

  function addPackage(name, version) {
    setPackages((current) => ({ ...current, [name]: version }))
  }

  function removePackage(name) {
    setPackages(({ [name]: _removed, ...others }) => others)
  }

  function editFile(path, code) {
    setFiles((current) => ({ ...current, [path]: code }))
  }

  function startOver() {
    if (!window.confirm("Replace everything with the starter project? You can't undo this.")) return
    setFiles(STARTER_FILES)
    setFolders(STARTER_FOLDERS)
    setPackages({})
    openFile(ENTRY)
    setEditorKey(editorKey + 1)
    setJumpTo(null)
  }

  function showError(path, line, column) {
    openFile(path)
    setJumpTo({ line, column })
  }

  function createFile(path) {
    setFiles({ ...files, [path]: '' })
    openFile(path)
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
      <header className="flex items-center gap-2 border-b border-base-300 p-3">
        <h1 className="flex-1 text-lg font-bold">React Native IDE</h1>
        <button className={`btn btn-sm ${showFiles ? 'btn-neutral' : ''}`} aria-pressed={showFiles} onClick={() => setShowFiles(!showFiles)}>
          📁 Files
        </button>
        <button className={`btn btn-sm ${showPackages ? 'btn-neutral' : ''}`} aria-pressed={showPackages} onClick={() => setShowPackages(!showPackages)}>
          📦 Packages
        </button>
        <button className="btn btn-sm" onClick={startOver}>Start over</button>
      </header>

      <Group className="min-h-0 flex-1" id="sandbox-columns" {...columns}>
        {showLeft && (
          <>
            <Panel id="left" defaultSize="240px" minSize="190px" maxSize="40%" groupResizeBehavior="preserve-pixel-size">
              <Group orientation="vertical" id="sandbox-left" {...leftRows}>
                {showFiles && (
                  <Panel id="files" minSize="120px">
                    <FileList
                      files={files}
                      folders={folders}
                      active={openPath}
                      onOpen={openFile}
                      onCreateFile={createFile}
                      onCreateFolder={createFolder}
                      onRenameFile={renameFile}
                      onRenameFolder={renameFolder}
                      onDeleteFile={deleteFile}
                      onDeleteFolder={deleteFolder}
                      fullView={fullView}
                      onChangeView={changeView}
                      projectFiles={projectFiles}
                      installed={installed}
                      onView={viewFile}
                    />
                  </Panel>
                )}
                {showFiles && showPackages && <Border />}
                {showPackages && (
                  <Panel id="packages" defaultSize={showFiles ? '33.33vh' : '100%'} minSize="120px">
                    <Packages
                      packages={packages}
                      status={snack.packageStatus}
                      bestVersions={snack.bestVersions}
                      onAdd={addPackage}
                      onRemove={removePackage}
                    />
                  </Panel>
                )}
              </Group>
            </Panel>
            <Border vertical />
          </>
        )}

        <Panel id="code" minSize="300px">
          <Group orientation="vertical" id="sandbox-code" {...codeRows}>
            <Panel id="editor" minSize="120px">
              <section className="flex h-full flex-col">
                <h2 className="flex items-center gap-2 p-3">
                  <span className="truncate font-bold" title={openPath}>{openPath}</span>
                  {viewing && <span className="shrink-0 text-sm text-amber-700 dark:text-amber-300">🔒 Read only</span>}
                </h2>
                <Editor
                  key={editorKey}
                  path={openPath}
                  files={editorFiles}
                  onChange={editFile}
                  jumpTo={jumpTo}
                  readOnly={Boolean(viewing)}
                />
              </section>
            </Panel>
            <Border />
            <Panel id="console" defaultSize="176px" minSize="80px">
              <Console logs={snack.logs} error={snack.error} files={files} onClear={snack.clearLogs} onShowError={showError} />
            </Panel>
          </Group>
        </Panel>

        <Border vertical />
        <Panel id="phone" defaultSize="352px" minSize="260px" groupResizeBehavior="preserve-pixel-size">
          <Phone snack={snack} />
        </Panel>
      </Group>
    </div>
  )
}