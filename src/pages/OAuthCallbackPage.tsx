import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { completeGoogleOAuth } from '../api/client'
import { useAuth } from '../context/AuthContext'
export default function OAuthCallbackPage() {
  const navigate = useNavigate()
  const { signIn } = useAuth()
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    completeGoogleOAuth(window.location.search).then(async (session) => {
      if (!active) return
      await signIn(session, true)
      navigate('/', { replace: true })
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : 'Google sign-in failed.')
    })
    return () => { active = false }
  }, [navigate, signIn])
  const params = new URLSearchParams(window.location.search)
  const providerError = params.get('error_description') || params.get('error')
  return <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-ink px-6 text-chalk">
    <p className="font-mono text-xs tracking-widest text-signal">GOOGLE AUTHENTICATION</p>
    <h1 className="font-display text-2xl">Completing sign-in</h1>
    {!error && !providerError ? <p role="status" className="text-sm text-graphite">Verifying your Google sign-in…</p> : <p role="alert" className="max-w-lg text-center text-sm text-fail">{providerError || error}</p>}
    {(error || providerError) && <Link to="/login" className="text-sm text-signal underline">Return to sign in</Link>}
  </div>
}