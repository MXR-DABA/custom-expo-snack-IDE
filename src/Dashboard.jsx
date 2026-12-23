import { useEffect, useState } from 'react'
import { Copy, Plus, Trash2 } from 'lucide-react'
import { STARTER, hasDraft } from './project'
import { createProject, deleteProject, forkProject, goToProject, listProjects, projectURL, signIn, signOut } from './supabase'

const UNITS = [['day', 86400], ['hour', 3600], ['minute', 60]]

function timeAgo(date) {
  const seconds = (Date.now() - new Date(date)) / 1000
  const [unit, size] = UNITS.find(([, size]) => seconds >= size) ?? []
  if (!unit) return 'just now'
  return new Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(-Math.floor(seconds / size), unit)
}

function SignIn() {
  const error = new URLSearchParams(window.location.search).get('error')
  const [problem, setProblem] = useState(error ? "Signing in didn't finish. Try again." : null)
  return (
    <main className="grid h-full place-content-center gap-4 p-6 text-center">
      <h1 className="text-3xl font-bold">React Native Sandbox</h1>
      <p className="max-w-md">Build phone apps in your browser. Sign in to save your projects and share them.</p>
      {problem && <p role="alert" className="text-red-700 dark:text-red-300">⚠️ {problem}</p>}
      <button className="btn btn-neutral btn-lg" onClick={() => signIn().catch(() => setProblem("Couldn't reach the sign-in page."))}>
        Sign in with GitHub
      </button>
      <a className="link" href="?try">Try it without an account</a>
    </main>
  )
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
    <div className="h-full overflow-auto">
      <header className="flex items-center gap-3 border-b border-base-300 p-3">
        <span className="flex-1 text-lg font-bold">React Native Sandbox</span>
        <img src={user.user_metadata.avatar_url} alt="" className="size-8 rounded-full" />
        <span>{user.user_metadata.user_name}</span>
        <button className="btn btn-sm" onClick={signOut}>Sign out</button>
      </header>

      <main className="mx-auto max-w-4xl p-6">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-bold">My projects</h1>
          <button className="btn btn-neutral" disabled={busy} onClick={create}><Plus size={18} /> New project</button>
        </div>

        {problem && <p role="alert" className="mb-4 text-red-700 dark:text-red-300">⚠️ {problem}</p>}
        {hasDraft() && (
          <p className="mb-4 rounded bg-base-200 p-3">
            💾 There's a project saved only in this browser. <a className="link font-bold" href="?try">Open it</a> to add it to your account.
          </p>
        )}
        {!projects && !problem && <p>Loading…</p>}
        {projects?.length === 0 && <p>You don't have any projects yet. Click <b>New project</b> to start one.</p>}

        <ul className="divide-y divide-base-300">
          {projects?.map((project) => (
            <li key={project.id} className="flex items-center gap-2 py-3">
              <a className="min-w-0 flex-1 rounded p-1 hover:bg-base-200" href={projectURL(project.id)}>
                <span className="block truncate text-lg font-bold">{project.title}</span>
                <span className="text-sm">
                  Edited {timeAgo(project.updated_at)}
                  {project.is_shared && ' · 🔗 Shared'}
                  {project.forked_from && ' · 🍴 Forked'}
                </span>
              </a>
              <button className="btn btn-ghost btn-square btn-sm" title="Make a copy" aria-label={`Copy ${project.title}`} disabled={busy} onClick={() => copy(project.id)}>
                <Copy size={18} />
              </button>
              <button className="btn btn-ghost btn-square btn-sm" title="Delete" aria-label={`Delete ${project.title}`} disabled={busy} onClick={() => remove(project)}>
                <Trash2 size={18} />
              </button>
            </li>
          ))}
        </ul>
      </main>
    </div>
  )
}