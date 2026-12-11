import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { completeGoogleOAuth } from '../api/client'
import { useAuth } from '../context/AuthContext'

// React StrictMode replays effects in development. Share the one-use OAuth
// code exchange across effect setups so the first cleanup cannot consume the
// verifier and leave the second setup with no session.
let oauthCompletion: ReturnType<typeof completeGoogleOAuth> | null = null

function completeOAuthOnce(search: string) {
  if (!oauthCompletion) oauthCompletion = completeGoogleOAuth(search)
  return oauthCompletion
}

export default function OAuthCallbackPage() {
  const navigate = useNavigate()
  const { signIn } = useAuth()
  const [error, setError] = useState('')
  const params = new URLSearchParams(window.location.search)
  const providerError = params.get('error_description') || params.get('error')

  useEffect(() => {
    // OAuth providers return errors in the query string without an auth code.
    // Do not attempt an exchange (or consume the stored verifier) in that case.
    if (providerError) return

    let active = true
    completeOAuthOnce(window.location.search)
      .then(async (session) => {
        if (!active) return
        await signIn(session, true)
        navigate('/', { replace: true })
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Google sign-in failed.')
      })

    return () => { active = false }
  }, [navigate, providerError, signIn])

  const message = providerError || error

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-ink px-6 text-chalk">
      <h1 className="font-display text-2xl">Completing Google sign-in</h1>
      {!message
        ? <p role="status" className="text-sm text-graphite">Verifying your Google sign-in…</p>
        : <p role="alert" className="text-sm text-fail">{message}</p>}
      {message && <Link to="/login" className="text-sm text-signal underline">Return to sign in</Link>}
    </div>
  )
}
