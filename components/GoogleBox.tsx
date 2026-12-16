'use client'
import { STORE } from '@/lib/api'
import type { Img, Seo } from '@/lib/types'
import { Icon } from './Icon'
import { PhotoField } from './photos'
import { Panel, Text, Toggle } from './ui'

const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + ' …' : s)

export function GoogleBox({ seo, onChange, auto, path, checks = [], errors }: {
  seo: Seo; onChange: (seo: Seo) => void; auto: { title: string; description: string; image?: Img | null }
  path: string; checks?: { ok: boolean; text: string }[]; errors: Record<string, string>
}) {
  const set = (patch: Partial<Seo>) => onChange({ ...seo, ...patch })
  const title = seo.title || auto.title
  const description = seo.description || auto.description
  const host = STORE.replace(/^https?:\/\//, '') || 'your-store'
  const list = [
    { ok: title.length >= 25 && title.length <= 60, text: 'The Google title is between 25 and 60 letters' },
    { ok: description.length >= 70 && description.length <= 155, text: 'The Google description is between 70 and 155 letters' },
    ...checks,
  ]
  return (
    <Panel title="How it looks on Google" help="This is what people see when they find this page on Google. A clear title and description bring more clicks. Leave the boxes empty and we fill them in for you.">
      <div className="google-grid">
        <div className="stack">
      <div className="google" aria-label="Google preview">
        <div className="google-site"><i>d</i><span>Dhiva<small>{[host, ...path.split('/').filter(Boolean)].join(' › ')}</small></span></div>
        <p className="google-title">{cut(title, 60)}</p>
        <p className="google-text">{cut(description, 155) || 'Google will pick some words from the page.'}</p>
      </div>
      <ul className="checks">
        {list.map((c) => <li key={c.text} className={c.ok ? 'ok' : ''}><Icon name={c.ok ? 'check' : 'warn'} size={18} />{c.text}<span className="sr">{c.ok ? ': done' : ': to do'}</span></li>)}
      </ul>
        </div>
        <div className="stack">
      <Text label="Google title" value={seo.title} onChange={(v) => set({ title: v })} ideal={60} error={errors['seo.title']}
        hint={seo.title ? undefined : `Empty, so we use: ${auto.title}`} />
      <Text label="Google description" rows={3} value={seo.description} onChange={(v) => set({ description: v })} ideal={155} error={errors['seo.description']}
        hint={seo.description ? undefined : auto.description ? `Empty, so we use: ${cut(auto.description, 155)}` : 'Empty, so Google will pick some words from the page.'} />
      <PhotoField label="Photo when the link is shared" value={seo.image} onChange={(image) => set({ image: image ?? undefined })} altError={errors['seo.image.alt']}
        hint={seo.image ? undefined : auto.image ? 'Empty, so we use the main photo.' : 'Empty, so we use the store photo from Settings.'} />
      <Toggle label="Let Google show this page" on={!seo.noindex} onChange={(on) => set({ noindex: !on })} help="Turn this off only for pages that should stay out of Google, such as a private offer. People with the link can still open it." />
        </div>
      </div>
    </Panel>
  )
}
