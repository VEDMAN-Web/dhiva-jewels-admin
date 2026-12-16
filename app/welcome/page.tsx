'use client'
import { useState, type FormEvent } from 'react'
import { Problem, Text } from '@/components/ui'

// Opened from a one-time link. The code sits after the # so it never reaches any server log.
export default function Welcome() {
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function send(e: FormEvent) {
    e.preventDefault()
    if (password.length < 10) return setError('Use at least 10 letters or numbers.')
    if (password !== again) return setError('The two passwords are not the same.')
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/api/welcome', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: window.location.hash.slice(1), password }) })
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
        <h1>Choose your password</h1>
        <Problem text={error} />
        <Text label="New password" type="password" autoComplete="new-password" value={password} onChange={setPassword} />
        <Text label="Type it again" type="password" autoComplete="new-password" value={again} onChange={setAgain} />
        <button type="submit" className="btn gold" disabled={busy || !password || !again}>{busy ? 'Saving' : 'Save and open admin'}</button>
        <p className="hint">Use at least 10 letters or numbers. This link works only once.</p>
      </form>
    </main>
  )
}
