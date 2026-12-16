'use client'
import Link from 'next/link'
import { OrderRows } from '@/components/OrderRows'
import { Thumb } from '@/components/photos'
import { useMe } from '@/components/Shell'
import { Panel, Top, Waiting } from '@/components/ui'
import { api } from '@/lib/api'
import { rupees } from '@/lib/format'
import { useLoad } from '@/lib/hooks'
import type { Stats } from '@/lib/types'

export default function Home() {
  const me = useMe()
  const { data, error } = useLoad(() => api<Stats>('/stats'))
  if (!data) return <><Top title={`Hello, ${me.name.split(' ')[0]}`} tab="Home" /><Waiting error={error} /></>

  const best = Math.max(...data.salesWeek.map((d) => d.total), 1)
  const week = data.salesWeek.reduce((sum, d) => sum + d.total, 0)
  const weekday = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' })
  return (
    <>
      <Top title={`Hello, ${me.name.split(' ')[0]}`} tab="Home" />
      <div className="tiles">
        <Link className="tile" href="/visitors"><span>Visitors today</span><b>{data.visitorsToday}</b></Link>
        <Link className="tile" href="/visitors"><span>On the store right now</span><b>{data.online}</b></Link>
        <div className="tile"><span>Orders today</span><b>{data.ordersToday}</b></div>
        <div className="tile"><span>Sales today</span><b>{rupees(data.salesToday)}</b></div>
        <Link className="tile" href="/orders?status=placed"><span>Orders to pack</span><b>{data.toPack}</b></Link>
        <Link className="tile" href="/customers?show=messages"><span>New messages</span><b>{data.newMessages}</b></Link>
      </div>
      <div className="two">
        <Panel title="Sales in the last 7 days" help="Cancelled and returned orders are not counted." aside={<b className="push">{rupees(week)}</b>}>
          <ul className="bars">
            {data.salesWeek.map((d, i) => (
              <li key={d.date}>
                <span className="bar-value">{d.total ? rupees(d.total) : '0'}</span>
                <span className="bar-track"><i style={{ height: `${(d.total / best) * 100}%` }} /></span>
                <span>{i === 6 ? 'Today' : weekday(d.date)}</span>
                <span className="sr">{d.orders} orders</span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Running low" help="Live products with 5 pieces or fewer. Tap one to change its stock.">
          {data.lowStock.length === 0 && <p className="hint">Every live product has more than 5 pieces.</p>}
          <ul className="lines">
            {data.lowStock.slice(0, 6).map((p) => (
              <li key={p.id}><Link href={`/products/${p.id}`}><Thumb img={p.images[0]} size="sm" /><span className="grow">{p.name}</span><b className={p.stock ? 'pill draft' : 'pill bad'}>{p.stock ? `${p.stock} left` : 'Sold out'}</b></Link></li>
            ))}
          </ul>
        </Panel>
      </div>
      <Panel title="Latest orders" aside={<Link className="push link" href="/orders">See all orders</Link>}>
        {data.recentOrders.length ? <OrderRows orders={data.recentOrders} /> : <p className="hint">No orders yet. They show up here the moment someone buys.</p>}
      </Panel>
    </>
  )
}
