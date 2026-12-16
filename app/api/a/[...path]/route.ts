import type { NextRequest } from 'next/server'
import { API_URL, COOKIE, fromThisSite, notFromThisSite, storeIsDown } from '@/lib/server'

async function forward(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const reading = req.method === 'GET'
  if (!reading && !fromThisSite(req)) return notFromThisSite()

  const token = req.cookies.get(COOKIE)?.value
  if (!token) return Response.json({ error: 'Please log in again.' }, { status: 401 })

  const { path } = await ctx.params
  if (path.some((p) => p === '.' || p === '..')) return Response.json({ error: 'Not found.' }, { status: 404 })

  const headers = new Headers({ Authorization: `Bearer ${token}` })
  const type = req.headers.get('content-type')
  if (type) headers.set('Content-Type', type)

  let res: Response
  try {
    res = await fetch(`${API_URL}/admin/${path.map(encodeURIComponent).join('/')}${req.nextUrl.search}`, {
      method: req.method,
      headers,
      body: reading ? undefined : await req.arrayBuffer(),
      cache: 'no-store',
    })
  } catch {
    return storeIsDown()
  }

  const out = new Headers({ 'Cache-Control': 'no-store' })
  for (const name of ['content-type', 'content-disposition']) {
    const value = res.headers.get(name)
    if (value) out.set(name, value)
  }
  return new Response(res.status === 204 ? null : res.body, { status: res.status, headers: out })
}

export { forward as GET, forward as POST, forward as PUT, forward as DELETE }
