import { NextResponse, type NextRequest } from 'next/server'

export const COOKIE = 'dhiva_admin'
export const API_URL = (process.env.API_URL || 'http://localhost:4000').replace(/\/$/, '')

export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/',
  maxAge: 60 * 60 * 24 * 7,
} as const

// The address people open the admin panel at. Changes are only accepted from there.
const ADMIN_ORIGIN = new URL(process.env.ADMIN_URL || 'http://localhost:3101').origin
export const fromThisSite = (req: NextRequest) => req.headers.get('origin') === ADMIN_ORIGIN

export const notFromThisSite = () =>
  Response.json({ error: 'This request did not come from the admin panel. Open the admin panel and try again.' }, { status: 403 })

export const storeIsDown = () =>
  Response.json({ error: 'The store server is not answering. Wait a minute and try again.' }, { status: 502 })

// Both ways in (password, or the one-time link) answer with a token, which stays in a cookie page scripts cannot read.
export async function signIn(req: NextRequest, way: 'login' | 'welcome') {
  if (!fromThisSite(req)) return notFromThisSite()
  let res: Response
  try {
    res = await fetch(`${API_URL}/admin/${way}`, {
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
