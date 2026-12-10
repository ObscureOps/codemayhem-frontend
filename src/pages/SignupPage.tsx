import { Link } from 'react-router-dom'
import LoginPage from './LoginPage'
export default function SignupPage() {
  return <div className="flex flex-col gap-4">
    <p className="text-sm leading-6 text-graphite">Create your CodeMayhem account with Google. PocketBase creates the user record when Google OAuth succeeds.</p>
    <LoginPage />
    <p className="text-center text-xs text-graphite">Already registered? <Link to="/login" className="text-signal underline">Sign in</Link></p>
  </div>
}