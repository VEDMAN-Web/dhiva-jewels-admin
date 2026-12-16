'use client'
import { useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import { OrderRows } from '@/components/OrderRows'
import { Pager } from '@/components/Pager'
import { Empty, Search, Tabs, Top, Waiting } from '@/components/ui'
import { api } from '@/lib/api'
import { orderStatus } from '@/lib/format'
import { useLoad } from '@/lib/hooks'
import type { List, Order } from '@/lib/types'

const SIZE = 25
const tabs = [{ value: '', label: 'All' }, ...Object.entries(orderStatus).map(([value, label]) => ({ value, label }))]

function Orders() {
  const [status, setStatus] = useState(useSearchParams().get('status') ?? '')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const { data, error } = useLoad(() => api<List<Order>>(`/orders?status=${status}&q=${encodeURIComponent(q)}&page=${page}&limit=${SIZE}`), [status, q, page])
  return (
    <>
      <Top title="Orders" />
      <div className="filters">
        <Tabs label="Show orders by status" tabs={tabs} value={status} onChange={(v) => { setStatus(v); setPage(1) }} />
        <Search label="Search by order number, name, phone or city" value={q} onChange={(v) => { setQ(v); setPage(1) }} />
      </div>
      {!data || error ? <Waiting error={error} /> : data.items.length ? <section className="panel"><OrderRows orders={data.items} /></section> : (
        <Empty icon="orders" title={q ? 'No order matches your search' : 'No orders here'}><p>{q ? 'Check the spelling, or search by phone number.' : 'Orders with this status will show up here.'}</p></Empty>
      )}
      {data && <Pager page={page} total={data.total} size={SIZE} onPage={setPage} />}
    </>
  )
}

export default function Page() {
  return <Suspense><Orders /></Suspense>
}
