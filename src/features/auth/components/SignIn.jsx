import { useState } from 'react'
import { signIn } from '../api/auth'

export default function SignIn() {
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
