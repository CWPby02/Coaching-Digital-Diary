import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth'
import { auth } from './lib/firebase'

type Props = { children: ReactNode }

export default function FirebaseAuthGate({ children }: Props) {
  const [user, setUser] = useState<User | null>(null)
  const [checking, setChecking] = useState(true)
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => onAuthStateChanged(auth, current => {
    setUser(current)
    setChecking(false)
  }), [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      if (mode === 'register') {
        await createUserWithEmailAndPassword(auth, email.trim(), password)
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password)
      }
    } catch (error) {
      const code = (error as { code?: string }).code ?? ''
      const messages: Record<string, string> = {
        'auth/email-already-in-use': 'This email already has an account. Please sign in.',
        'auth/invalid-credential': 'Email or password is incorrect.',
        'auth/weak-password': 'Use a password with at least 6 characters.',
        'auth/invalid-email': 'Please enter a valid email address.',
        'auth/too-many-requests': 'Too many attempts. Please try again later.',
        'auth/network-request-failed': 'Network error. Check your internet connection.',
      }
      setMessage(messages[code] ?? 'Could not complete this request. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  async function resetPassword() {
    if (!email.trim()) {
      setMessage('Enter your email first, then choose Forgot password.')
      return
    }
    try {
      await sendPasswordResetEmail(auth, email.trim())
      setMessage('Password reset email sent. Check your inbox.')
    } catch {
      setMessage('Could not send reset email. Check the email and try again.')
    }
  }

  if (checking) return <main className="auth-loading">Checking secure sign-in…</main>
  if (user) {
    return <>{children}<button className="auth-signout" onClick={() => signOut(auth)}>Sign out</button></>
  }

  return (
    <main className="auth-screen">
      <section className="auth-card">
        <div className="auth-mark">CD</div>
        <span className="auth-eyebrow">COACHING DIGITAL DIARY</span>
        <h1>{mode === 'login' ? 'Welcome back' : 'Create teacher account'}</h1>
        <p>Sign in to securely access your coaching records.</p>
        <form onSubmit={submit}>
          <label htmlFor="auth-email">Email address</label>
          <input id="auth-email" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required />
          <label htmlFor="auth-password">Password</label>
          <input id="auth-password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={6} value={password} onChange={e => setPassword(e.target.value)} required />
          <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
        </form>
        {message && <p className="auth-message" role="status">{message}</p>}
        <div className="auth-actions">
          {mode === 'login' && <button type="button" onClick={resetPassword}>Forgot password?</button>}
          <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setMessage('') }}>
            {mode === 'login' ? 'Create first teacher account' : 'Already have an account? Sign in'}
          </button>
        </div>
        <small className="auth-safety">Create an account only for the coaching administrator. Do not share the password.</small>
      </section>
    </main>
  )
}
