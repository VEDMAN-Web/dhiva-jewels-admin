import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { Shell } from '@/components/Shell'
import { API_URL, COOKIE } from '@/lib/server'

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const token = (await cookies()).get(COOKIE)?.value
  if (!token) redirect('/login')
  const res = await fetch(`${API_URL}/admin/me`, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' }).catch(() => null)
  if (!res || res.status >= 500) {
    return <div className="empty full"><title>Dhiva Admin</title><h1>The store server is not answering</h1><p>Wait a minute, then reload this page. If it keeps happening, the server may be switched off.</p></div>
  }
  if (!res.ok) redirect('/login')
  return <Shell me={await res.json()}>{children}</Shell>
}
