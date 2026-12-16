import { NextRequest, NextResponse } from 'next/server'
import { API_URL, COOKIE, cookieOptions, fromThisSite, notFromThisSite, storeIsDown } from '@/lib/server'

export async function POST(req: NextRequest) {
  if (!fromThisSite(req)) return notFromThisSite()
  let res: Response
  try {
    res = await fetch(`${API_URL}/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: await req.text(),
      cache: 'no-store',
    })
  } catch {
    return storeIsDown()
  }
  const data = await res.json().catch(() => ({ error: 'Something went wrong. Try again.' }))
  if (!res.ok) return NextResponse.json(data, { status: res.status })
  const out = NextResponse.json({ admin: data.admin })
  out.cookies.set(COOKIE, data.token, cookieOptions)
  return out
}
