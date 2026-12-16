'use client'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ask, toast } from '@/components/feedback'
import { api, ApiError } from './api'

export function useLoad<T>(load: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const latest = useRef(0)
  const reload = useCallback(async () => {
    const turn = ++latest.current
    try {
      const fresh = await load()
      if (turn !== latest.current) return
      setData(fresh)
      setError(null)
    } catch (e) {
      if (turn === latest.current) setError((e as Error).message)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useEffect(() => {
    reload()
  }, [reload])
  return { data, setData, error, reload }
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

export function useEditor<T extends object>(path: string | null, blank?: T) {
  const [saved, setSaved] = useState<T | null>(path ? null : blank!)
  const [draft, setDraft] = useState<T | null>(path ? null : blank!)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!path) return
    api<T>(path).then((d) => { setSaved(d); setDraft(d) }, (e) => setLoadError(e.message))
  }, [path])

  const dirty = !same(saved, draft)
  useUnsaved(dirty)

  async function save(send: (draft: T) => Promise<T>) {
    if (!draft || busy) return null
    setBusy(true)
    setErrors({})
    try {
      const fresh = await send(draft)
      setSaved(fresh)
      setDraft(fresh)
      toast('Saved')
      return fresh
    } catch (e) {
      const problem = e as ApiError
      setErrors({ _: problem.message, ...problem.fields })
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return null
    } finally {
      setBusy(false)
    }
  }

  return {
    saved, draft, dirty, busy, errors, loadError, save, setDraft,
    set: (patch: Partial<T>) => setDraft((d) => ({ ...d!, ...patch })),
  }
}

const leaveQuestion = {
  title: 'Leave without saving?',
  text: 'Your last changes are not saved yet. If you leave now they will be lost.',
  yes: 'Leave without saving',
  no: 'Stay here',
  danger: true,
}

export function useUnsaved(dirty: boolean) {
  const router = useRouter()
  const guarded = useRef(false)
  useEffect(() => {
    if (!dirty) return
    let leaving = false

    const closing = (e: BeforeUnloadEvent) => {
      if (!leaving) e.preventDefault()
    }
    const clicking = async (e: MouseEvent) => {
      const link = (e.target as Element).closest?.('a[href]') as HTMLAnchorElement | null
      if (!link || link.target || link.download || e.metaKey || e.ctrlKey || link.getAttribute('href')!.startsWith('#')) return
      e.preventDefault()
      e.stopPropagation()
      if (await ask(leaveQuestion)) {
        leaving = true
        router.push(link.pathname + link.search)
      }
    }
    const goingBack = async () => {
      if (leaving) return
      window.history.pushState(null, '', window.location.href)
      if (await ask(leaveQuestion)) {
        leaving = true
        window.history.go(-2)
      }
    }

    // The extra history step lets the Back button ask first instead of leaving at once.
    if (!guarded.current) window.history.pushState(null, '', window.location.href)
    guarded.current = true
    window.addEventListener('beforeunload', closing)
    window.addEventListener('click', clicking, true)
    window.addEventListener('popstate', goingBack)
    return () => {
      window.removeEventListener('beforeunload', closing)
      window.removeEventListener('click', clicking, true)
      window.removeEventListener('popstate', goingBack)
    }
  }, [dirty, router])
}
