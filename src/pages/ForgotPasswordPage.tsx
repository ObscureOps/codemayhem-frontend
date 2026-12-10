import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiClient } from '../api/client'
import OtpInput from '../components/OtpInput'

type Phase = 'email' | 'verify' | 'submitting' | 'error'

export default function ForgotPasswordPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [phase, setPhase] = useState<Phase>('email')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function sendCode() {
    if (!email.trim() || busy) return
    setBusy(true)
    setError('')
    try {
      const response = await apiClient.auth.requestOtp({ email })
      if (response.status === 201) {
        setPhase('verify')
      } else if (response.status === 429) {
        setError('Too many code requests. Please wait before trying again.')
      } else {
        setError('Unable to send a verification code to that email address.')
      }
    } catch {
      setError('Unable to reach the authentication service.')
    } finally {
      setBusy(false)
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || otp.length !== 6 || !password || password !== confirmPassword) return
    setBusy(true)
    setPhase('submitting')
    setError('')
    try {
      const response = await apiClient.auth.resetPassword({ email, otp, pass: password })
      if (response.status === 204 || response.status === 200) {
        navigate('/login', {
          replace: true,
          state: { message: 'Password reset. You can now sign in with your new password.' },
        })
        return
      }
      setPhase('verify')
      setError(response.status === 400
        ? 'The verification code is invalid or expired.'
        : 'Unable to reset your password.')
    } catch {
      setPhase('verify')
      setError('Unable to reach the authentication service.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="mb-2 font-mono text-xs tracking-widest text-signal">ACCOUNT RECOVERY</p>
        <h1 className="text-2xl font-semibold text-chalk">Reset your password</h1>
        <p className="mt-2 text-sm leading-6 text-graphite">
          Request a verification code, then choose a new password for your account.
        </p>
      </div>

      {phase === 'email' ? (
        <form className="flex flex-col gap-4" onSubmit={(event) => { event.preventDefault(); void sendCode() }}>
          <label className="flex flex-col gap-2 text-sm text-chalk">
            Email address
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@dcism.org"
              className="w-full border border-graphite bg-transparent px-3 py-2.5 text-sm text-chalk outline-none focus:border-signal"
            />
          </label>
          <button disabled={busy || !email.trim()} className="w-full border border-signal bg-signal py-2.5 font-mono text-sm text-ink disabled:opacity-40">
            {busy ? '[ sending code... ]' : '[ send verification code ]'}
          </button>
        </form>
      ) : (
        <form className="flex flex-col gap-4" onSubmit={submit}>
          <p className="text-xs text-graphite">Verification code sent to {email.trim().toLowerCase()}.</p>
          <OtpInput variant="dark" value={otp} onChange={setOtp} />
          <label className="flex flex-col gap-2 text-sm text-chalk">
            New password
            <input
              type="password"
              autoComplete="new-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full border border-graphite bg-transparent px-3 py-2.5 text-sm text-chalk outline-none focus:border-signal"
            />
          </label>
          <label className="flex flex-col gap-2 text-sm text-chalk">
            Confirm new password
            <input
              type="password"
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="w-full border border-graphite bg-transparent px-3 py-2.5 text-sm text-chalk outline-none focus:border-signal"
            />
          </label>
          {confirmPassword && password !== confirmPassword && (
            <p className="font-mono text-xs text-fail">error: passwords do not match</p>
          )}
          <button disabled={busy || otp.length !== 6 || !password || password !== confirmPassword} className="w-full border border-signal bg-signal py-2.5 font-mono text-sm text-ink disabled:opacity-40">
            {busy ? '[ resetting... ]' : '[ reset password ]'}
          </button>
          <button type="button" disabled={busy} onClick={() => void sendCode()} className="font-mono text-xs text-graphite underline underline-offset-4 hover:text-chalk">
            resend verification code
          </button>
        </form>
      )}

      {error && <p role="alert" className="font-mono text-xs text-fail">error: {error}</p>}
      <p className="text-center text-xs text-graphite"><Link to="/login" className="underline underline-offset-4 hover:text-chalk">return to sign in</Link></p>
    </div>
  )
}
