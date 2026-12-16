import type { Img, List } from './types'

export class ApiError extends Error {
  constructor(message: string, public status: number, public fields: Record<string, string> = {}, public usedIn: unknown[] = []) {
    super(message)
  }
}

export async function toError(status: number, data: Record<string, unknown> | null) {
  if (status === 401) window.location.href = '/login'
  return new ApiError(
    (data?.error as string) || 'Something went wrong. Try again in a minute.',
    status,
    data?.fields as Record<string, string>,
    data?.usedIn as unknown[],
  )
}

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api/a${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError('No internet connection. Check your connection and try again.', 0)
  }
  const data = await res.json().catch(() => null)
  if (!res.ok) throw await toError(res.status, data)
  return data as T
}

export async function loadAll<T>(path: string): Promise<T[]> {
  const items: T[] = []
  for (let page = 1; ; page++) {
    const part = await api<List<T>>(`${path}?page=${page}&limit=100`)
    items.push(...part.items)
    if (!part.items.length || items.length >= part.total) return items
  }
}

const MEDIA = (process.env.NEXT_PUBLIC_MEDIA_URL || '').replace(/\/$/, '')
export const STORE = (process.env.NEXT_PUBLIC_STORE_URL || '').replace(/\/$/, '')
export const photoUrl = (img: Pick<Img, 'id'>, width = 320) => `${MEDIA}/media/${img.id}-${width}.webp`
