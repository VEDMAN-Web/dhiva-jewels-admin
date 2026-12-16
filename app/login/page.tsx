'use client'
import { useState, type FormEvent } from 'react'
import { Problem, Text } from '@/components/ui'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function send(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) })
      if (res.ok) {
        window.location.href = '/'
        return
      }
      setError((await res.json()).error)
    } catch {
      setError('No internet connection. Check your connection and try again.')
    }
    setBusy(false)
  }

  return (
    <main className="login">
      <form onSubmit={send}>
        <p className="logo">dhiva</p>
        <h1>Log in to your store</h1>
        <Problem text={error} />
        <Text label="Email" type="email" autoComplete="username" value={email} onChange={setEmail} />
        <Text label="Password" type="password" autoComplete="current-password" value={password} onChange={setPassword} />
        <button type="submit" className="btn gold" disabled={busy || !email || !password}>{busy ? 'Logging in' : 'Log in'}</button>
        <p className="hint">Forgot it? Ask the store owner to set a new password for you under Team.</p>
      </form>
    </main>
  )
}
