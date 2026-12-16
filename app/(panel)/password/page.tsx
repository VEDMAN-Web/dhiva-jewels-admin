'use client'
import { useState } from 'react'
import { toast } from '@/components/feedback'
import { Panel, Problem, Text, Top } from '@/components/ui'
import { api, ApiError } from '@/lib/api'

export default function Password() {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [problem, setProblem] = useState<ApiError | null>(null)
  const [busy, setBusy] = useState(false)
  const different = !!again && again !== next

  async function save() {
    setBusy(true)
    setProblem(null)
    try {
      await api('/password', 'POST', { current, next })
      setCurrent('')
      setNext('')
      setAgain('')
      toast('Your password is changed')
    } catch (e) {
      setProblem(e as ApiError)
    }
    setBusy(false)
  }
  return (
    <>
      <Top title="My password"><button type="button" className="btn gold" disabled={busy || !current || !next || again !== next} onClick={save}>Save</button></Top>
      <div className="narrow stack">
        <Problem text={problem?.message} />
        <Panel>
          <Text label="Password now" type="password" autoComplete="current-password" value={current} error={problem?.fields.current} onChange={setCurrent} />
          <Text label="New password" type="password" autoComplete="new-password" value={next} error={problem?.fields.next} onChange={setNext} hint="At least 10 letters or numbers. Four random words are strong and easy to remember." />
          <Text label="New password again" type="password" autoComplete="new-password" value={again} error={different ? 'The two new passwords are not the same' : undefined} onChange={setAgain} />
          <p className="hint">Other phones and computers are logged out when you change it.</p>
        </Panel>
      </div>
    </>
  )
}
