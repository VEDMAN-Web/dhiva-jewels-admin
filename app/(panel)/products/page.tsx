'use client'
import Link from 'next/link'
import { useState } from 'react'
import { toast, toastError } from '@/components/feedback'
import { Icon } from '@/components/Icon'
import { Thumb } from '@/components/photos'
import { move, SortList } from '@/components/SortList'
import { Empty, Help, Search, Switch, Top, Waiting } from '@/components/ui'
import { api, loadAll } from '@/lib/api'
import { rupees } from '@/lib/format'
import { useLoad, useUnsaved } from '@/lib/hooks'
import type { Collection, Product } from '@/lib/types'

export default function Products() {
  const [order, setOrder] = useState<string[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [show, setShow] = useState('')
  const { data, setData, error } = useLoad(() => loadAll<Product>('/products'))
  const { data: collections } = useLoad(() => loadAll<Collection>('/collections'))
  useUnsaved(!!order)

  const top = (
    <Top title="Products" dirty={!!order} busy={busy} onSave={order ? saveOrder : undefined} saveLabel="Save order">
      <Link href="/products/new" className="btn wine"><Icon name="plus" />New product</Link>
    </Top>
  )
  if (!data) return <>{top}<Waiting error={error} /></>

  const filtering = !!(q || category || show)
  const shown = data.filter((p) =>
    (!q || `${p.name} ${p.sku}`.toLowerCase().includes(q.toLowerCase())) &&
    (!category || p.category === category || p.collections.includes(category)) &&
    (!show || (show === 'low' ? (p.stock ?? 0) <= 5 : show === 'new' ? p.isNew : p.status === show)))

  async function saveOrder() {
    setBusy(true)
    try {
      await api('/products/reorder', 'POST', { ids: order })
      setOrder(null)
      toast('Order saved')
    } catch (e) {
      toastError(e)
    }
    setBusy(false)
  }

  // The list may be old by now, so change only one thing on a fresh copy.
  async function change(id: string, patch: Partial<Product>) {
    try {
      const fresh = await api<Product>(`/products/${id}`)
      const saved = await api<Product>(`/products/${id}`, 'PUT', { ...fresh, ...patch })
      setData((all) => all!.map((p) => (p.id === id ? saved : p)))
      toast('Saved')
      return true
    } catch (e) {
      const fields = Object.values((e as { fields?: Record<string, string> }).fields ?? {})
      toastError(fields.length ? new Error(`Not saved. ${fields[0]}. Open the product to fix it.`) : e)
      return false
    }
  }

  return (
    <>
      {top}
      <div className="filters">
        <Search label="Search by name or product code" value={q} onChange={setQ} />
        <select aria-label="Show one collection" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All collections</option>
          {collections?.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
        </select>
        <select aria-label="Show some products" value={show} onChange={(e) => setShow(e.target.value)}>
          <option value="">All products</option>
          <option value="live">On the store</option>
          <option value="draft">Drafts</option>
          <option value="low">Running low</option>
          <option value="new">Marked as new</option>
        </select>
      </div>
      <div className="count-line">
        {shown.length} {shown.length === 1 ? 'product' : 'products'}
        <Help about="product order">Shoppers see products in this order. Drag a row by its dots, or use the arrows, then press Save order at the top. Clear the search and filters first to move things.</Help>
        {filtering && <button type="button" className="link" onClick={() => { setQ(''); setCategory(''); setShow('') }}>Clear search and filters</button>}
      </div>
      {shown.length === 0 && <Empty icon="products" title={filtering ? 'Nothing matches' : 'No products yet'}><p>{filtering ? 'Try another word or clear the filters.' : 'Add your first piece with the New product button.'}</p></Empty>}
      <SortList items={shown} disabled={filtering} keyOf={(p) => p.id} nameOf={(p) => p.name} className="small"
        onMove={(from, to) => { const next = move(data, from, to); setData(next); setOrder(next.map((p) => p.id)) }}>
        {(p, _, controls) => (
          <div className="card product">
            {controls}
            <Link href={`/products/${p.id}`} className="product-main">
              <Thumb img={p.images[0]} />
              <span className="grow"><b>{p.name}</b><small>{p.sku}<span className="on-phone"> · {rupees(p.price ?? 0)}</span>{p.isNew && ' · New'}{p.status === 'draft' && <span className="on-phone"> · Draft</span>}</small></span>
            </Link>
            <span className="product-price">{rupees(p.price ?? 0)}{p.mrp && <s>{rupees(p.mrp)}</s>}</span>
            <StockBox product={p} onSave={(stock) => change(p.id, { stock })} />
            <span className="product-live"><Switch on={p.status === 'live'} label={`${p.name} is on the store`} onChange={(on) => change(p.id, { status: on ? 'live' : 'draft' })} /><small>{p.status === 'live' ? 'On the store' : 'Draft'}</small></span>
            <Link href={`/products/${p.id}`} className="btn icon" aria-label={`Edit ${p.name}`}><Icon name="edit" /></Link>
          </div>
        )}
      </SortList>
    </>
  )
}

function StockBox({ product, onSave }: { product: Product; onSave: (stock: number) => Promise<boolean> }) {
  const [typed, setTyped] = useState<string | null>(null)
  const stock = product.stock ?? 0
  async function finish() {
    if (typed !== null && typed !== '' && Number(typed) !== stock) await onSave(Number(typed))
    setTyped(null)
  }
  return (
    <label className={stock <= 5 ? 'stock low' : 'stock'}>
      <span>Stock</span>
      <input type="number" inputMode="numeric" min={0} aria-label={`Stock of ${product.name}`} value={typed ?? stock} onChange={(e) => setTyped(e.target.value)} onBlur={finish} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
    </label>
  )
}
