import { toError } from './api'
import type { Media } from './types'

const MAX_SIDE = 2400

// Phone photos are often bigger than the host accepts, so large ones are made smaller in the browser first.
async function shrink(file: File): Promise<Blob> {
  let picture: ImageBitmap
  try {
    picture = await createImageBitmap(file)
  } catch {
    throw new Error('This photo cannot be opened. Save it as JPG or PNG and try again.')
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(picture.width, picture.height))
  if (scale === 1 && file.size < 3_500_000) return file
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(picture.width * scale)
  canvas.height = Math.round(picture.height * scale)
  const paint = canvas.getContext('2d')!
  paint.fillStyle = '#fff'
  paint.fillRect(0, 0, canvas.width, canvas.height)
  paint.drawImage(picture, 0, 0, canvas.width, canvas.height)
  return new Promise((done, fail) =>
    canvas.toBlob((b) => (b ? done(b) : fail(new Error('This photo cannot be made smaller. Try another one.'))), 'image/jpeg', 0.9),
  )
}

export async function uploadPhoto(file: File, alt: string, onProgress: (percent: number) => void): Promise<Media> {
  const form = new FormData()
  form.append('file', await shrink(file), file.name)
  form.append('alt', alt)
  return new Promise((done, fail) => {
    const req = new XMLHttpRequest()
    req.open('POST', '/api/a/media')
    req.responseType = 'json'
    req.upload.onprogress = (e) => onProgress(Math.round((e.loaded / e.total) * 100))
    req.onload = async () => (req.status < 300 ? done(req.response) : fail(await toError(req.status, req.response)))
    req.onerror = () => fail(new Error('The upload stopped. Check your internet and try again.'))
    req.send(form)
  })
}
