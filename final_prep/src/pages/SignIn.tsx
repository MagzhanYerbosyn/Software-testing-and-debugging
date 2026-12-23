import { useState } from 'react'
import { Link } from 'react-router'
import RunStrip from '../components/RunStrip'
import type { Outcome } from '../lib/progress'
import { supabase } from '../lib/supabase'

/** Supabase reports a cancelled or refused sign-in in the URL it returns to. */
function returnedError(): string | null {
  const read = (s: string) => new URLSearchParams(s.slice(1)).get('error_description')
  return read(window.location.search) ?? read(window.location.hash)
}

const EXAMPLE = [...'pppfppppfppp'].map((c): Outcome => (c === 'p' ? 'pass' : 'fail'))

export default function SignIn() {
  const [error, setError] = useState(returnedError)

  async function signIn() {
    setError(null)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (error) setError(error.message)
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center px-5 py-12">
      <p className="font-bold">Testing Final Prep</p>
      <h1 className="mt-6 text-4xl leading-tight sm:text-5xl">Find what fails before the final does.</h1>
      <div className="mt-8" aria-hidden><RunStrip results={EXAMPLE} tall /></div>
      <p className="mt-8 max-w-prose text-lg text-muted">
        Practise Software Testing and Debugging by topic, sit timed mock exams, and go back to the questions you got wrong.
      </p>
      <div className="mt-8"><button className="btn btn-primary px-7" onClick={signIn}>Sign in with Google</button></div>
      {error && <p role="alert" className="mt-5 rounded-lg bg-fail-soft px-4 py-3 text-fail">Sign-in did not work: {error}</p>}
      <p className="mt-6 text-sm text-muted">
        Other students cannot see your results. <Link to="/privacy" className="text-link">Privacy policy</Link>
      </p>
    </main>
  )
}
