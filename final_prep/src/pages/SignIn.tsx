import { useState } from 'react'
import { Link } from 'react-router'
import { supabase } from '../lib/supabase'

/** Supabase reports a cancelled or refused sign-in in the URL it returns to. */
function returnedError(): string | null {
  const read = (s: string) => new URLSearchParams(s.slice(1)).get('error_description')
  return read(window.location.search) ?? read(window.location.hash)
}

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
    <main className="sign-in">
      <p className="brand">Testing Final Prep</p>
      <h1>Practise for the Software Testing and Debugging final</h1>
      <p>Answer questions by topic, sit timed mock exams, and see which topics need more work.</p>
      <button className="primary" onClick={signIn}>Sign in with Google</button>
      <p className="muted">Other students cannot see your results. <Link to="/privacy">Privacy policy</Link></p>
      {error && <p role="alert" className="error">Sign-in did not work: {error}</p>}
    </main>
  )
}
