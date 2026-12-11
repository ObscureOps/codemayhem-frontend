import { useState } from 'react'
import { Link } from 'react-router-dom'
import { beginGoogleOAuth } from '../api/client'
export default function LoginPage() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function signIn() {
    if (busy) return
    setBusy(true); setError('')
    try { await beginGoogleOAuth() }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to start Google sign-in.'); setBusy(false) }
  }
  return <div className="flex flex-col gap-5">
    <button type="button" onClick={() => void signIn()} disabled={busy} className="flex w-full items-center justify-center gap-3 border border-signal bg-signal px-4 py-3 font-mono text-sm text-ink hover:bg-transparent hover:text-signal disabled:opacity-60">
      <span aria-hidden="true" className="text-lg font-bold">G</span>{busy ? 'connecting to Google…' : 'Continue with Google'}
    </button>
    {error && <p role="alert" className="font-mono text-xs text-fail">error: {error}</p>}
    <p className="text-center text-xs text-graphite">Email/password and OTP authentication are disabled. CodeMayhem uses Google sign-in.</p>
    <p className="text-center text-xs text-graphite">New here? <Link to="/signup" className="text-signal underline">Create an account</Link></p>
  </div>
}