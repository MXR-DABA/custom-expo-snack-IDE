import { useEffect, useMemo, useState } from 'react'
import { GitFork, PanelLeft, Share2 } from 'lucide-react'
import { Group, Panel, Separator, useDefaultLayout } from 'react-resizable-panels'
import Menu from '@/components/Menu'
import Tabs from '@/components/Tabs'
import TopBar from '@/components/TopBar'
import Console from './Console'
import Editor from './Editor'
import FileList from './FileList'
import Packages from './Packages'
import Phone from './Phone'
import { ShareDialog, ENTRY, STARTER_FILES, STARTER_FOLDERS, clearDraft, makeProjectFiles, saveProject, createProject, forkProject, useAutosave } from '@/features/projects'
import { goHome, goToProject, projectURL } from '@/utils/navigation'
import { ProfileMenu, signIn, signOut } from '@/features/auth'
import { supabase } from '@/lib/supabase'
import { useSaved } from '@/hooks/useSaved'
import { useCompact } from '../hooks/useCompact'
import { useSnack } from '../hooks/useSnack'

// A border you can drag. It also works with the arrow keys, and double-clicking resets it.
function Border({ vertical }) {
  return (
    <Separator
      className={`bg-base-300 transition-colors data-[separator=active]:bg-primary data-[separator=hover]:bg-primary ${vertical ? 'w-px' : 'h-px'}`}
    />
  )
}

const GREEN = 'text-green-700 dark:text-green-300'
const AMBER = 'text-amber-700 dark:text-amber-300'
const RED = 'text-red-700 dark:text-red-300'

const STATUS = {
  browser: [AMBER, '💾 Saved in this browser only'],
  viewing: [AMBER, '👀 View only'],
  saved: [GREEN, '✅ Saved'],
  saving: [AMBER, '⏳ Saving…'],
  failed: [RED, '❌ Not saved. Trying again…'],
  'too-big': [RED, '❌ Too big to save. Make it smaller.'],
  conflict: [RED, '⚠️ Changed in another tab. Refresh to get that version.'],
  gone: [RED, '⚠️ Not saved. This project was deleted, or you signed out.'],
}

// project is null when someone is trying the sandbox without an account.
export default function Sandbox({ user, project, start }) {
  const canEdit = !project || project.isOwner
  const [title, setTitle] = useState(start.title)
  const [files, setFiles] = useState(start.files) // { 'components/Counter.js': 'its code', ... }
  const [folders, setFolders] = useState(start.folders) // ['components', ...]
  const [packages, setPackages] = useState(start.packages) // { dayjs: '1.11.13', ... }
  const [active, setActive] = useState(ENTRY) // the file that's open
  const [editorKey, setEditorKey] = useState(0) // a new key gives us a fresh editor
  const [jumpTo, setJumpTo] = useState(null) // the line to show after clicking an error
  const [viewing, setViewing] = useState(null) // a read-only file: { path, code }
  const [showFiles, setShowFiles] = useSaved('sandbox-show-files', true)
  const [showPackages, setShowPackages] = useSaved('sandbox-show-packages', true)
  const [fullView, setFullView] = useSaved('sandbox-full-view', false)
  const compact = useCompact() // no room for three columns? Then index.css shows only the picked panel
  const [view, setView] = useState('code') // the picked panel. The others keep running.
  const [isShared, setIsShared] = useState(Boolean(project?.isShared))
  const [sharing, setSharing] = useState(false) // is the share box open?
  const [leaving, setLeaving] = useState(null) // 'home' or 'sign-out', once everything is saved
  const [working, setWorking] = useState(false)
  const [problem, setProblem] = useState(null)
  const snack = useSnack(files, packages)

  const content = useMemo(() => ({ files, folders, packages }), [files, folders, packages])
  const cleanTitle = title.trim() || 'Untitled'
  const saveStatus = useAutosave(project, cleanTitle, content, Boolean(leaving))
  const [statusColor, statusText] = STATUS[!project ? 'browser' : project.isOwner ? saveStatus : 'viewing']

  useEffect(() => {
    document.title = `${cleanTitle} · React Native Sandbox`
  }, [cleanTitle])

  // Going home and signing out both wait for the last save.
  useEffect(() => {
    if (!leaving || saveStatus === 'saving') return
    if (leaving === 'home') goHome()
    else if (saveStatus === 'saved' || window.confirm("Your last changes aren't saved. Sign out anyway?")) signOut()
    setLeaving(null) // in case they choose to stay
  }, [leaving, saveStatus])

  // Remember where the borders were dragged, separately for each set of open panels.
  const leftPanels = ['files', 'packages'].filter((id) => compact || (id === 'files' ? showFiles : showPackages))
  const showLeft = leftPanels.length > 0
  const columns = useDefaultLayout({ id: 'sandbox-columns', panelIds: showLeft ? ['left', 'code', 'phone'] : ['code', 'phone'] })
  const leftRows = useDefaultLayout({ id: 'sandbox-left', panelIds: leftPanels })
  const codeRows = useDefaultLayout({ id: 'sandbox-code', panelIds: ['editor', 'console'] })

  const { installed } = snack
  const projectFiles = useMemo(() => makeProjectFiles(files, installed, cleanTitle), [files, installed, cleanTitle])
  
  // What the editor shows: the student's file, or a read-only one.
  const openPath = viewing?.path ?? active
  const readOnly = Boolean(viewing) || !canEdit
  const editorFiles = useMemo(
    () => (viewing ? { ...files, [viewing.path]: projectFiles[viewing.path] ?? viewing.code } : files),
    [files, projectFiles, viewing]
  )

  useEffect(() => {
    if (!project) saveProject({ title, ...content })
  }, [project, title, content])

  // Some packages rely on others. Add those automatically, like npm does.
  const { neededPackages } = snack
  useEffect(() => {
    const needed = Object.entries(neededPackages).map(([name, { wantedVersion }]) => [name, wantedVersion ?? '*'])
    if (needed.length > 0) setPackages((current) => ({ ...Object.fromEntries(needed), ...current }))
  }, [neededPackages])

  async function run(action, message) {
    setWorking(true)
    setProblem(null)
    try {
      await action()
    } catch (error) {
      setProblem(error.code === 'P0001' ? error.message : message)
      setWorking(false)
    }
  }

  const fork = () => run(async () => goToProject(await forkProject(project.id)), "Couldn't fork this. Try again.")

  const saveToAccount = () =>
    run(async () => {
      const id = await createProject(cleanTitle, content)
      clearDraft()
      goToProject(id)
    }, "Couldn't save this. Try again.")

  const signInHere = () => run(signIn, "Couldn't reach the sign-in page.")

  function openFile(path) {
    setView('code')
    setViewing(null)
    setActive(path)
  }

  function viewFile(path, code) {
    setView('code')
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
      <TopBar small={compact} onHome={() => setLeaving('home')}>
        <input
          className="input input-ghost field-sizing-content w-auto max-w-72 min-w-24 text-lg font-semibold"
          aria-label="Project name"
          maxLength={80}
          readOnly={!canEdit}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        <div className={`flex-1 truncate ${compact ? 'min-w-32' : 'min-w-48'}`}>
          <span role="status" className={`font-medium ${problem ? RED : statusColor}`}>{problem ? `❌ ${problem}` : statusText}</span>
          {project && !project.isOwner && <span> · by {project.owner}</span>}
          {project?.forkedFrom && (
            <span> · Forked from <a className="link" href={projectURL(project.forkedFrom.id)}>{project.forkedFrom.title}</a> by {project.forkedFrom.owner}</span>
          )}
        </div>
        {canEdit && <button className="btn btn-ghost" onClick={startOver}>Start over</button>}
        {!compact && <Menu className="btn border-muted bg-base-100" button={<><PanelLeft size={18} aria-hidden="true" /> Panels</>}>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-field px-3 hover:bg-tint">
            <input type="checkbox" className="checkbox checkbox-primary checkbox-sm" checked={showFiles} onChange={() => setShowFiles(!showFiles)} />
            Files
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-field px-3 hover:bg-tint">
            <input type="checkbox" className="checkbox checkbox-primary checkbox-sm" checked={showPackages} onChange={() => setShowPackages(!showPackages)} />
            Packages
          </label>
        </Menu>}
        {project?.isOwner && <button className="btn btn-primary" onClick={() => setSharing(true)}><Share2 size={18} aria-hidden="true" /> Share</button>}
        {project && !project.isOwner && (
          <button className="btn btn-primary" disabled={working} onClick={user ? fork : signInHere}>
            <GitFork size={18} aria-hidden="true" /> {user ? 'Fork' : 'Sign in to fork'}
          </button>
        )}
        {supabase && !project && (
          <button className="btn btn-primary" disabled={working} onClick={user ? saveToAccount : signInHere}>
            {user ? 'Save to my projects' : 'Sign in to save'}
          </button>
        )}
        {supabase && <ProfileMenu user={user} onHome={() => setLeaving('home')} onSignOut={() => setLeaving('sign-out')} />}
      </TopBar>

      {sharing && <ShareDialog id={project.id} isShared={isShared} onChange={setIsShared} onClose={() => setSharing(false)} />}

      {compact && (
        <div className="border-b border-base-300 bg-base-100 p-2">
          <Tabs
            options={{ files: 'Files', code: 'Code', phone: 'Phone', console: snack.error ? 'Console ❌' : 'Console', packages: 'Packages' }}
            value={view}
            onChange={setView}
          />
        </div>
      )}

      <Group className="min-h-0 flex-1" id="sandbox-columns" data-only={compact ? view : undefined} {...columns}>
        {showLeft && (
          <>
            <Panel id="left" defaultSize="240px" minSize="190px" maxSize="40%" groupResizeBehavior="preserve-pixel-size">
              <Group orientation="vertical" id="sandbox-left" {...leftRows}>
                {leftPanels.includes('files') && (
                  <Panel id="files" minSize="120px">
                    <FileList
                      files={files}
                      folders={folders}
                      active={openPath}
                      canEdit={canEdit}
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
                {leftPanels.length === 2 && <Border />}
                {leftPanels.includes('packages') && (
                  <Panel id="packages" defaultSize={leftPanels.length === 2 ? '33.33vh' : '100%'} minSize="120px">
                    <Packages
                      packages={packages}
                      status={snack.packageStatus}
                      bestVersions={snack.bestVersions}
                      canEdit={canEdit}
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
                <h2 className="flex items-center gap-2 border-b border-base-300 px-4 py-3">
                  <span className="truncate font-bold" title={openPath}>{openPath}</span>
                  {readOnly && <span className={`shrink-0 text-sm ${AMBER}`}>🔒 Read only</span>}
                </h2>
                <Editor
                  key={editorKey}
                  path={openPath}
                  files={editorFiles}
                  onChange={editFile}
                  jumpTo={jumpTo}
                  readOnly={readOnly}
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