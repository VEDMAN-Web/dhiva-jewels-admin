import { NextRequest, NextResponse } from 'next/server'
import { API_URL, COOKIE, fromThisSite, notFromThisSite } from '@/lib/server'

export async function POST(req: NextRequest) {
  if (!fromThisSite(req)) return notFromThisSite()
  const token = req.cookies.get(COOKIE)?.value
  if (token) {
    await fetch(`${API_URL}/admin/logout`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } }).catch(() => null)
  }
  const out = NextResponse.json({ ok: true })
  out.cookies.delete(COOKIE)
  return out
}
