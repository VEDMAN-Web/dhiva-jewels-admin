'use client'
import { useParams, useRouter } from 'next/navigation'
import { ask, toast, toastError } from '@/components/feedback'
import { GoogleBox } from '@/components/GoogleBox'
import { Icon } from '@/components/Icon'
import { PhotoField } from '@/components/photos'
import { PickCollection, PickMany } from '@/components/pickers'
import { move, SortList, useRemove } from '@/components/SortList'
import { Panel, Problem, Select, Text, Toggle, Top, Waiting } from '@/components/ui'
import { WebAddress } from '@/components/WebAddress'
import { api, STORE } from '@/lib/api'
import { day, toAddress } from '@/lib/format'
import { useEditor } from '@/lib/hooks'
import type { Post } from '@/lib/types'

const blank = { slug: '', title: '', hook: '', topic: 'Styling', blocks: [{ heading: '', text: '' }], tip: '', products: [], collection: '', status: 'draft', seo: {} } as unknown as Post

export default function PostPage() {
  const { id } = useParams<{ id: string }>()
  const isNew = id === 'new'
  const router = useRouter()
  const edit = useEditor<Post>(isNew ? null : `/posts/${id}`, blank)
  const { draft: p, set, errors } = edit
  const removeBlock = useRemove(p?.blocks ?? [], (blocks) => set({ blocks }))
  const back = { href: '/blog', label: 'Back to blog' }
  if (!p) return <><Top title="Article" back={back} /><Waiting error={edit.loadError} /></>

  async function save() {
    const fresh = await edit.save((d) => {
      const body = { ...d, slug: d.slug || toAddress(d.title), image: d.image ?? null }
      return isNew ? api<Post>('/posts', 'POST', body) : api<Post>(`/posts/${id}`, 'PUT', body)
    })
    if (fresh && isNew) router.replace(`/blog/${fresh.id}`)
  }
  async function remove() {
    if (!(await ask({ title: 'Delete this article?', text: 'It disappears from the blog for good. Its old link will lead to the blog page.', yes: 'Delete for good', danger: true }))) return
    try {
      await api(`/posts/${id}`, 'DELETE')
      toast('Article deleted')
      router.replace('/blog')
    } catch (e) {
      toastError(e)
    }
  }
  const words = p.blocks.map((b) => b.text).join(' ').trim().split(/\s+/).filter(Boolean).length

  return (
    <>
      <Top title={p.title || 'New article'} back={back} isNew={isNew} dirty={edit.dirty} busy={edit.busy} onSave={save} />
      <Problem text={errors._} />
      <div className="two wide-left">
        <div className="stack">
          <Panel title="Title">
            <Text label="Title" required value={p.title} max={110} error={errors.title} onChange={(title) => set({ title })} help="Write it the way people ask Google, for example How to clean artificial jewellery at home." />
            <WebAddress prefix="/blog/" name={p.title} value={p.slug} isNew={isNew} error={errors.slug} onChange={(slug) => set({ slug })} />
            <Text label="Hook" value={p.hook} max={80} error={errors.hook} onChange={(hook) => set({ hook })} help="A short, catchy line shown with the title." />
          </Panel>
          <Panel title="Article" help="Each block is a heading with text under it. Move blocks up and down until it reads well." aside={<span className="count push">{words} words</span>}>
            <Problem text={errors.blocks} />
            <SortList items={p.blocks} keyOf={(_, i) => i} nameOf={(b, i) => b.heading || `Block ${i + 1}`} onMove={(from, to) => set({ blocks: move(p.blocks, from, to) })}>
              {(b, i, controls) => {
                const put = (patch: Partial<typeof b>) => set({ blocks: p.blocks.map((x, n) => (n === i ? { ...x, ...patch } : x)) })
                return (
                  <div className="card block">
                    <div className="tools"><b className="grow">Block {i + 1}</b>{controls}
                      <button type="button" className="btn icon" aria-label={`Delete block ${i + 1}`} onClick={() => removeBlock(i, 'Block deleted')}><Icon name="bin" /></button>
                    </div>
                    <Text label="Heading" value={b.heading} max={120} error={errors[`blocks.${i}.heading`]} onChange={(heading) => put({ heading })} />
                    <Text label="Text" rows={6} value={b.text} max={5000} error={errors[`blocks.${i}.text`]} onChange={(text) => put({ text })} />
                    <PhotoField label="Photo in this block" value={b.image} error={errors[`blocks.${i}.image`]} altError={errors[`blocks.${i}.image.alt`]} onChange={(image) => put({ image })} />
                  </div>
                )
              }}
            </SortList>
            <button type="button" className="btn" disabled={p.blocks.length >= 40} onClick={() => set({ blocks: [...p.blocks, { heading: '', text: '' }] })}><Icon name="plus" />Add a block</button>
            <Text label="Quick tip" rows={2} value={p.tip} max={300} error={errors.tip} onChange={(tip) => set({ tip })} help="One useful line shown in a highlighted box." />
          </Panel>
        </div>
        <div className="stack">
          <Panel title="On the store">
            <Toggle label="Readers can see it" on={p.status === 'live'} onChange={(on) => set({ status: on ? 'live' : 'draft' })} hint={p.publishedAt ? `First shown on ${day(p.publishedAt)}` : undefined} />
            {!isNew && edit.saved?.status === 'live' && <a className="link" href={`${STORE}/blog/${edit.saved.slug}`} target="_blank" rel="noreferrer">See it on the store</a>}
            <Select label="Topic" value={p.topic} onChange={(topic) => set({ topic: topic as Post['topic'] })} options={['Styling', 'Care', 'Gifting'].map((t) => ({ value: t, label: t }))} />
          </Panel>
          <Panel title="Photo"><PhotoField label="Article photo" value={p.image} error={errors.image} altError={errors['image.alt']} onChange={(image) => set({ image: image ?? undefined })} /></Panel>
          <Panel title="Pieces to show" help="Shoppers can buy these right from the article. Pick 3 to 5 that fit the topic.">
            <PickMany kind="products" label="Products" max={12} value={p.products} error={errors.products} onChange={(products) => set({ products })} />
            <PickCollection label="Collection to link to" value={p.collection} onChange={(collection) => set({ collection })} />
          </Panel>
        </div>
      </div>
      <GoogleBox seo={p.seo} onChange={(seo) => set({ seo })} errors={errors} path={`/blog/${p.slug || toAddress(p.title)}`}
        auto={{ title: `${p.title || 'Article title'} | Dhiva`, description: p.blocks[0]?.text || p.hook, image: p.image }}
        checks={[
          { ok: words >= 300, text: `The article has 300 words or more (now ${words})` },
          { ok: p.blocks.length > 0 && p.blocks.every((b) => b.heading.trim()), text: 'Every block has a heading' },
          { ok: p.products.length >= 3, text: 'At least 3 products are linked' },
          { ok: !!p.collection, text: 'One collection is linked' },
          { ok: !!p.image?.alt?.trim(), text: 'The photo has a description' },
        ]} />
      {!isNew && <button type="button" className="btn badline" onClick={remove}><Icon name="bin" />Delete this article</button>}
    </>
  )
}
