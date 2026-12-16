'use client'
import { useParams, useRouter } from 'next/navigation'
import { ask, toast, toastError } from '@/components/feedback'
import { GoogleBox } from '@/components/GoogleBox'
import { Icon } from '@/components/Icon'
import { PhotoField } from '@/components/photos'
import { Num, Panel, Problem, Select, Text, Toggle, Top, Waiting } from '@/components/ui'
import { WebAddress } from '@/components/WebAddress'
import { api, loadAll, STORE } from '@/lib/api'
import { toAddress } from '@/lib/format'
import { useEditor, useLoad } from '@/lib/hooks'
import type { Collection, Product } from '@/lib/types'

const blank = { slug: '', name: '', h1: '', hook: '', intro: '', body: '', kind: 'collection', status: 'draft', seo: {} } as unknown as Collection

export default function CollectionPage() {
  const { id } = useParams<{ id: string }>()
  const isNew = id === 'new'
  const router = useRouter()
  const edit = useEditor<Collection>(isNew ? null : `/collections/${id}`, blank)
  const { data: products } = useLoad(() => loadAll<Product>('/products'))
  const { draft: c, set, errors } = edit
  const back = { href: '/collections', label: 'Back to collections' }
  if (!c) return <><Top title="Collection" back={back} /><Waiting error={edit.loadError} /></>

  async function save() {
    const fresh = await edit.save((d) => {
      const rule = d.rule?.maxPrice || d.rule?.tone ? d.rule : null
      const body = { ...d, slug: d.slug || toAddress(d.name), h1: d.h1 || d.name, image: d.image ?? null, rule }
      return isNew ? api<Collection>('/collections', 'POST', body) : api<Collection>(`/collections/${id}`, 'PUT', body)
    })
    if (fresh && isNew) router.replace(`/collections/${fresh.id}`)
  }
  async function remove() {
    if (!(await ask({ title: `Delete ${c!.name}?`, text: 'The products stay. Only this collection page goes away, and its old link will lead to all jewellery.', yes: 'Delete for good', danger: true }))) return
    try {
      await api(`/collections/${id}`, 'DELETE')
      toast('Collection deleted')
      router.replace('/collections')
    } catch (e) {
      toastError(e)
    }
  }
  const inside = (products ?? []).filter((p) => p.status === 'live' && (
    p.category === c.slug || p.collections.includes(c.slug) ||
    (!!(c.rule?.maxPrice || c.rule?.tone) && (!c.rule.maxPrice || (p.price ?? 0) <= c.rule.maxPrice) && (!c.rule.tone || p.tone === c.rule.tone))))

  return (
    <>
      <Top title={c.name || 'New collection'} back={back} isNew={isNew} dirty={edit.dirty} busy={edit.busy} onSave={save} />
      <Problem text={errors._} />
      <div className="two wide-left">
        <Panel title="Name and words">
          <Text label="Name" required value={c.name} max={60} error={errors.name} onChange={(name) => set({ name })} hint="Short, used in menus and buttons." />
          <Text label="Page title" value={c.h1} max={90} error={errors.h1} placeholder={c.name} onChange={(h1) => set({ h1 })} help="The main heading on the page. Say what people can buy, for example Gold colour earrings for every day. Google reads this first." />
          <WebAddress prefix="/jewellery/" name={c.name} value={c.slug} isNew={isNew} error={errors.slug} onChange={(slug) => set({ slug })} />
          <Text label="Hook" value={c.hook} max={60} error={errors.hook} onChange={(hook) => set({ hook })} help="A short, catchy line shown large on the page." />
          <Text label="Short intro" rows={3} value={c.intro} max={600} error={errors.intro} onChange={(intro) => set({ intro })} hint="One to three sentences above the products." />
          <Text label="Longer text below the products" rows={8} value={c.body} max={10000} error={errors.body} onChange={(body) => set({ body })} help="Useful tips for choosing, styling or sizes. Leave an empty line between paragraphs. Start a line with ## to make it a heading." />
        </Panel>
        <div className="stack">
          <Panel title="On the store">
            <Toggle label="Shoppers can see it" on={c.status === 'live'} onChange={(on) => set({ status: on ? 'live' : 'draft' })} hint={products ? `${inside.length} live ${inside.length === 1 ? 'product' : 'products'} inside.${inside.length < 6 ? ' Wait for 6 or more before you show it.' : ''}` : undefined} />
            {!isNew && edit.saved?.status === 'live' && <a className="link" href={`${STORE}/jewellery/${edit.saved.slug}`} target="_blank" rel="noreferrer">See it on the store</a>}
          </Panel>
          <Panel title="Photo"><PhotoField label="Collection photo" value={c.image} error={errors.image} altError={errors['image.alt']} onChange={(image) => set({ image: image ?? undefined })} /></Panel>
          <Panel title="What goes in it">
            <Select label="Type" value={c.kind} onChange={(kind) => set({ kind: kind as Collection['kind'] })} options={[{ value: 'category', label: 'Category, like necklaces' }, { value: 'collection', label: 'Collection, like office wear' }]}
              help="A category is the main type of a piece, and each product has one. A collection is a theme, and a product can be in many." />
            <Num label="Add everything up to this price" unit="₹" value={c.rule?.maxPrice ?? undefined} error={errors['rule.maxPrice']} onChange={(maxPrice) => set({ rule: { ...c.rule, maxPrice } })} help="Products at this price or less join by themselves. Leave empty if you want to pick products by hand in each product's own page." />
            <Select label="Add every piece of this colour" value={c.rule?.tone ?? ''} onChange={(tone) => set({ rule: { ...c.rule, tone: tone || undefined } })} options={[{ value: '', label: 'No, I choose by hand' }, { value: 'gold', label: 'Gold colour' }, { value: 'silver', label: 'Silver colour' }, { value: 'mixed', label: 'Gold and silver' }]} />
          </Panel>
        </div>
      </div>
      <GoogleBox seo={c.seo} onChange={(seo) => set({ seo })} errors={errors} path={`/jewellery/${c.slug || toAddress(c.name)}`}
        auto={{ title: `${c.h1 || c.name || 'Collection name'}${inside.length ? ` from ₹${Math.min(...inside.map((p) => p.price ?? 0))}` : ''} | Dhiva`, description: c.intro, image: c.image ?? inside[0]?.images[0] }}
        checks={[
          { ok: inside.length >= 6, text: `At least 6 live products are inside (now ${inside.length})` },
          { ok: c.intro.trim().length >= 80, text: 'The short intro says something useful (80 letters or more)' },
          { ok: !!c.image?.alt?.trim(), text: 'There is a photo with a description' },
        ]} />
      {!isNew && <button type="button" className="btn badline" onClick={remove}><Icon name="bin" />Delete this collection</button>}
    </>
  )
}
