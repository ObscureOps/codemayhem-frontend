import { useReducer } from 'react'

type LoginState =
  | { status: 'idle' }
  | { status: 'submitting' }
  | { status: 'error'; message: string }
  | { status: 'success' }

type LoginAction =
  | { type: 'submit' }
  | { type: 'error'; message: string }
  | { type: 'reset' }

function reducer(state: LoginState, action: LoginAction): LoginState {
  switch (action.type) {
    case 'submit': return { status: 'submitting' }
    case 'error': return { status: 'error', message: action.message }
    case 'reset': return { status: 'idle' }
    default: return state
  }
}

export function useLoginFlow() {
  const [state, dispatch] = useReducer(reducer, { status: 'idle' })
  async function submit(_fields?: { email: string; pass: string; rememberMe: boolean }) {
    dispatch({ type: 'submit' })
    dispatch({ type: 'error', message: 'Email/password sign-in is disabled. Use Google OAuth.' })
  }
  return { state, submit, reset: () => dispatch({ type: 'reset' }) }
}
