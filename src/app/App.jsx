import { Suspense, lazy, useEffect, useState } from 'react'
import { Dashboard } from '@/features/dashboard'
import { loadProject, openProject } from '@/features/projects'
import { goHome } from '@/utils/navigation'
import { returnAfterSignIn } from '@/features/auth'
import { supabase } from '@/lib/supabase'

const Sandbox = lazy(() => import('@/features/sandbox')) // the editor is big, so load it only when it's needed

const params = new URLSearchParams(window.location.search)
const projectId = params.get('p')
const trying = params.has('try') || !supabase

function Message({ children }) {
  return <p role="status" className="grid h-full place-items-center p-6 text-lg">{children}</p>
}

export default function App() {
  const [user, setUser] = useState(supabase ? undefined : null) // undefined until we know, null when signed out
  const [project, setProject] = useState(undefined)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    supabase?.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      returnAfterSignIn()
    })
  }, [])

  useEffect(() => {
    if (!projectId || !supabase || user === undefined) return
    openProject(projectId).then(setProject, () => setFailed(true))
  }, [user])

  if (user === undefined) return <Message>Loading…</Message>

  if (projectId && supabase) {
    if (failed) return <Message>⚠️ Couldn't load this project. Check your internet, then refresh.</Message>
    if (project === undefined) return <Message>Loading…</Message>
    if (project === null)
      return (
        <div className="grid h-full place-content-center gap-4 p-6 text-center">
          <h1 className="text-xl font-bold">This project isn't available</h1>
          <p>It may have been deleted, or its owner hasn't shared it.{!user && ' If it’s yours, sign in first.'}</p>
          <button className="btn btn-neutral justify-self-center" onClick={goHome}>Go home</button>
        </div>
      )
  }

  if (projectId || trying)
    return (
      <Suspense fallback={<Message>Loading…</Message>}>
        <Sandbox user={user} project={project ?? null} start={project ? { title: project.title, ...project.content } : loadProject()} />
      </Suspense>
    )

  return <Dashboard user={user} />
}