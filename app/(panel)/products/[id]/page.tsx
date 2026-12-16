'use client'
import { useParams, useRouter } from 'next/navigation'
import { ask, toast, toastError } from '@/components/feedback'
import { GoogleBox } from '@/components/GoogleBox'
import { Icon } from '@/components/Icon'
import { PhotoList } from '@/components/photos'
import { PickCollection, PickMany } from '@/components/pickers'
import { move, SortList } from '@/components/SortList'
import { Num, Panel, Problem, Select, Text, Toggle, Top, Waiting } from '@/components/ui'
import { WebAddress } from '@/components/WebAddress'
import { api, loadAll, STORE } from '@/lib/api'
import { toAddress } from '@/lib/format'
import { useEditor, useLoad } from '@/lib/hooks'
import type { Collection, Product } from '@/lib/types'

// Same words as the store writes when the Google boxes are empty (autoProductMeta in the store code).
function autoGoogle(p: Product, category?: Collection) {
  const tone = { mixed: 'Two Tone', gold: 'Gold Colour', silver: 'Silver Colour' }[p.tone]
  const kind = !category ? 'Jewellery' : category.slug === 'earrings' ? category.name : category.name.replace(/s$/, '')
  const words = p.name.toLowerCase().includes(kind.toLowerCase()) ? ` in ${tone}` : `, ${tone} ${kind}`
  const name = (p.name || 'Product name').replace(/(^|[ -])([a-z])/g, (_, gap, letter) => gap + letter.toUpperCase())
  return { title: `${name}${words} | Dhiva`, description: `${p.name || 'Product name'} in ${tone.toLowerCase()} for ₹${p.price ?? 0}. ${p.description}` }
}

const blank = {
  slug: '', name: '', sku: '', hook: '', description: '', category: '', collections: [], tone: 'gold', images: [], stock: 0,
  status: 'draft', isNew: true, details: [], material: '', seo: {},
} as unknown as Product

export default function ProductPage() {
  const { id } = useParams<{ id: string }>()
  const isNew = id === 'new'
  const router = useRouter()
  const edit = useEditor<Product>(isNew ? null : `/products/${id}`, blank)
  const { data: collections } = useLoad(() => loadAll<Collection>('/collections'))
  const { draft: p, set, errors } = edit
  const back = { href: '/products', label: 'Back to products' }
  if (!p) return <><Top title="Product" back={back} /><Waiting error={edit.loadError} /></>

  async function save() {
    const fresh = await edit.save(async (d) => {
      const body = { ...d, slug: d.slug || toAddress(d.name), mrp: d.mrp ?? null }
      if (isNew) return api<Product>('/products', 'POST', body)
      // Orders change the stock too. If it was not edited here, keep the newest number.
      if (d.stock === edit.saved!.stock) body.stock = (await api<Product>(`/products/${id}`)).stock
      return api<Product>(`/products/${id}`, 'PUT', body)
    })
    if (fresh && isNew) router.replace(`/products/${fresh.id}`)
  }
  async function remove() {
    if (!(await ask({ title: `Delete ${p!.name}?`, text: 'It disappears from the store for good. Old links will lead to its category. If you may sell it again, switch it to draft instead.', yes: 'Delete for good', danger: true }))) return
    try {
      await api(`/products/${id}`, 'DELETE')
      toast('Product deleted')
      router.replace('/products')
    } catch (e) {
      toastError(e)
    }
  }
  const words = p.description.trim().split(/\s+/).filter(Boolean).length

  return (
    <>
      <Top title={p.name || 'New product'} back={back} isNew={isNew} dirty={edit.dirty} busy={edit.busy} onSave={save} />
      <Problem text={errors._} />
      <div className="two wide-left">
        <div className="stack">
          <Panel title="Name and words">
            <Text label="Name" required value={p.name} max={90} error={errors.name} onChange={(name) => set({ name })} />
            <div className="pair">
              <WebAddress prefix="/product/" name={p.name} value={p.slug} isNew={isNew} error={errors.slug} onChange={(slug) => set({ slug })} />
              <Text label="Product code" required value={p.sku} max={40} error={errors.sku} placeholder="DH-101" onChange={(sku) => set({ sku })} help="Your own short code for this piece. It helps you find it in the stock room. Every product needs a different one." />
            </div>
            <Text label="Hook" value={p.hook} max={60} error={errors.hook} onChange={(hook) => set({ hook })} help="A short, catchy line shown near the name. Example: Layers done for you." />
            <Text label="Description" rows={6} value={p.description} max={3000} error={errors.description} onChange={(description) => set({ description })}
              help="Say what it looks like, how it feels to wear and what to wear it with. Only write things that are true. Aim for 40 words or more, Google likes real descriptions." />
          </Panel>
          <Panel title="Photos" help="The first photo is the main one. Drag or use the arrows to change the order.">
            <PhotoList value={p.images} max={12} errors={errors} onChange={(images) => set({ images })} />
          </Panel>
          <Panel title="Details" help="Small facts shown as a list on the product page, for example Length: 18 inches.">
            <Text label="Material" value={p.material} max={120} error={errors.material} placeholder="Brass with gold colour plating" onChange={(material) => set({ material })} help="Write exactly what your supplier confirmed. Many people search Google for words like brass, stainless steel or anti tarnish, so this matters." />
            {p.details.length > 0 && (
              <SortList items={p.details} keyOf={(_, i) => i} nameOf={(d, i) => d.label || `Row ${i + 1}`} onMove={(from, to) => set({ details: move(p.details, from, to) })}>
                {(d, i, controls) => {
                  const put = (patch: Partial<typeof d>) => set({ details: p.details.map((x, n) => (n === i ? { ...x, ...patch } : x)) })
                  return (
                    <div className="card detail">
                      <Text label="Name" value={d.label} max={40} error={errors[`details.${i}.label`]} placeholder="Length" onChange={(label) => put({ label })} />
                      <Text label="Value" value={d.value} max={200} error={errors[`details.${i}.value`]} placeholder="18 inches" onChange={(value) => put({ value })} />
                      <div className="tools">{controls}<button type="button" className="btn icon" aria-label={`Delete ${d.label || `row ${i + 1}`}`} onClick={() => set({ details: p.details.filter((_, n) => n !== i) })}><Icon name="bin" /></button></div>
                    </div>
                  )
                }}
              </SortList>
            )}
            <button type="button" className="btn" disabled={p.details.length >= 20} onClick={() => set({ details: [...p.details, { label: '', value: '' }] })}><Icon name="plus" />Add a detail</button>
          </Panel>
        </div>
        <div className="stack">
          <Panel title="On the store">
            <Toggle label="Shoppers can see it" on={p.status === 'live'} onChange={(on) => set({ status: on ? 'live' : 'draft' })} hint={p.status === 'live' ? 'Live after you press Save.' : 'Draft. Only you can see it here.'} />
            <Toggle label="New badge" on={p.isNew} onChange={(isNew) => set({ isNew })} help="Shows a New badge and puts the piece in rows that show new products." />
            {!isNew && edit.saved?.status === 'live' && <a className="link" href={`${STORE}/product/${edit.saved.slug}`} target="_blank" rel="noreferrer">See it on the store</a>}
          </Panel>
          <Panel title="Price and stock">
            <div className="pair">
              <Num label="Price" required unit="₹" value={p.price} error={errors.price} onChange={(price) => set({ price })} />
              <Num label="Old price" unit="₹" value={p.mrp ?? undefined} error={errors.mrp} onChange={(mrp) => set({ mrp })} help="Shown crossed out next to the price. Only use a price you really sold it for. Leave empty if there is none." />
            </div>
            <Num label="Pieces in stock" value={p.stock} error={errors.stock} onChange={(stock) => set({ stock })} help="Goes down by itself with every order. At 0 the store shows Sold out." />
          </Panel>
          <Panel title="Where it belongs">
            <PickCollection label="Category" only="category" value={p.category} error={errors.category && 'Choose a category'} onChange={(category) => set({ category })} help="The main type of piece, such as necklaces. Each product has exactly one." />
            <Select label="Colour" value={p.tone} onChange={(tone) => set({ tone: tone as Product['tone'] })} options={[{ value: 'gold', label: 'Gold colour' }, { value: 'silver', label: 'Silver colour' }, { value: 'mixed', label: 'Gold and silver' }]} />
            <PickMany kind="collections" label="Also show in" value={p.collections} onChange={(collections) => set({ collections })} />
          </Panel>
        </div>
      </div>
      <GoogleBox seo={p.seo} onChange={(seo) => set({ seo })} errors={errors} path={`/product/${p.slug || toAddress(p.name)}`}
        auto={{ ...autoGoogle(p, collections?.find((c) => c.slug === p.category)), image: p.images[0] }}
        checks={[
          { ok: p.images.length >= 2, text: 'There are at least 2 photos' },
          { ok: p.images.length > 0 && p.images.every((i) => i.alt.trim()), text: 'Every photo has a description' },
          { ok: words >= 40, text: `The description has 40 words or more (now ${words})` },
          { ok: !!p.material?.trim(), text: 'The material is filled in' },
        ]} />
      {!isNew && <button type="button" className="btn badline" onClick={remove}><Icon name="bin" />Delete this product</button>}
    </>
  )
}
