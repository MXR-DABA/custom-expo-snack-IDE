import { useEffect, useState } from 'react'
import { Copy, GitFork, Link, Plus, Trash2 } from 'lucide-react'
import TopBar from '@/components/TopBar'
import { STARTER, hasDraft, createProject, deleteProject, forkProject, listProjects } from '@/features/projects'
import { goHome, goToProject, projectURL } from '@/utils/navigation'
import { ProfileMenu, SignIn } from '@/features/auth'

const UNITS = [['day', 86400], ['hour', 3600], ['minute', 60]]

function timeAgo(date) {
  const seconds = (Date.now() - new Date(date)) / 1000
  const [unit, size] = UNITS.find(([, size]) => seconds >= size) ?? []
  if (!unit) return 'just now'
  return new Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(-Math.floor(seconds / size), unit)
}

export default function Dashboard({ user }) {
  const [projects, setProjects] = useState(null)
  const [problem, setProblem] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (user) listProjects().then(setProjects, () => setProblem("Couldn't load your projects. Check your internet, then refresh."))
  }, [user])

  if (!user) return <SignIn />

  // Runs one action at a time, and explains if it doesn't work.
  async function run(action, message) {
    setBusy(true)
    setProblem(null)
    try {
      await action()
    } catch (error) {
      setProblem(error.code === 'P0001' ? error.message : message)
    }
    setBusy(false)
  }

  const { title, ...content } = STARTER
  const create = () => run(async () => goToProject(await createProject(title, content)), "Couldn't make a project. Try again.")
  const copy = (id) => run(async () => goToProject(await forkProject(id)), "Couldn't copy that project. Try again.")

  function remove({ id, title }) {
    if (!window.confirm(`Delete "${title}"? You can't undo this.`)) return
    run(async () => {
      await deleteProject(id)
      setProjects((current) => current.filter((project) => project.id !== id))
    }, "Couldn't delete that project. Try again.")
  }

  return (
    <div className="flex min-h-full flex-col bg-base-200">
      <TopBar onHome={goHome}>
        <div className="flex-1" />
        <ProfileMenu user={user} />
      </TopBar>

      <main className="mx-auto w-full max-w-5xl px-6 py-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-bold">My projects</h1>
          <button className="btn btn-primary" disabled={busy} onClick={create}><Plus size={18} aria-hidden="true" /> New project</button>
        </div>

        {problem && <p role="alert" className="mb-6 text-error">⚠️ {problem}</p>}
        {hasDraft() && (
          <p className="mb-6 rounded-box border border-base-300 bg-base-100 p-4">
            💾 There's a project saved only in this browser. <a className="link font-bold" href="?try">Open it</a> to add it to your account.
          </p>
        )}
        {!projects && !problem && <p>Loading…</p>}
        {projects?.length === 0 && (
          <p className="rounded-box border border-dashed border-muted p-12 text-center">
            You don't have any projects yet. Click <b>New project</b> to start one.
          </p>
        )}

        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-4">
          {projects?.map((project) => (
            <li key={project.id} className="flex flex-col rounded-box border border-base-300 bg-base-100 transition-colors hover:border-primary">
              <a className="flex-1 rounded-box p-5" href={projectURL(project.id)}>
                <span className="block truncate text-lg font-bold">{project.title}</span>
                <span className="text-sm text-muted">Edited {timeAgo(project.updated_at)}</span>
              </a>
              <div className="flex items-center gap-3 px-3 pb-3 pl-5 text-sm text-muted">
                {project.is_shared && <span className="flex items-center gap-1"><Link size={14} aria-hidden="true" /> Shared</span>}
                {project.forked_from && <span className="flex items-center gap-1"><GitFork size={14} aria-hidden="true" /> Forked</span>}
                <div className="flex-1" />
                <button className="btn btn-ghost btn-square btn-sm" title="Make a copy" aria-label={`Copy ${project.title}`} disabled={busy} onClick={() => copy(project.id)}>
                  <Copy size={18} />
                </button>
                <button className="btn btn-ghost btn-square btn-sm" title="Delete" aria-label={`Delete ${project.title}`} disabled={busy} onClick={() => remove(project)}>
                  <Trash2 size={18} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </main>
    </div>
  )
}