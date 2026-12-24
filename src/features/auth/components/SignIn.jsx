import { useState } from 'react'
import Logo from '@/components/Logo'
import TopBar from '@/components/TopBar'
import { goHome } from '@/utils/navigation'
import { signIn } from '../api/auth'
import ProfileMenu from './ProfileMenu'

export default function SignIn() {
  const error = new URLSearchParams(window.location.search).get('error')
  const [problem, setProblem] = useState(error ? "Signing in didn't finish. Try again." : null)
  return (
    <div className="flex min-h-full flex-col bg-base-200">
      <TopBar onHome={goHome}><ProfileMenu user={null} /></TopBar>
      <main className="grid flex-1 place-items-center p-6">
        <div className="flex w-full max-w-md flex-col items-center gap-5 rounded-box border border-base-300 bg-base-100 p-10 text-center">
          <Logo className="size-16" />
          <h1 className="text-3xl font-bold">React Native Sandbox</h1>
          <p className="text-muted">Build phone apps in your browser. Sign in to save your projects and share them.</p>
          {problem && <p role="alert" className="text-error">⚠️ {problem}</p>}
          <button className="btn btn-primary btn-lg w-full" onClick={() => signIn().catch(() => setProblem("Couldn't reach the sign-in page."))}>
            Sign in with GitHub
          </button>
          <a className="link" href="?try">Try it without an account</a>
        </div>
      </main>
    </div>
  )
}