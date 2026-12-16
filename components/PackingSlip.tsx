import { day, rupees } from '@/lib/format'
import type { Order } from '@/lib/types'

export function PackingSlip({ order: o, address }: { order: Order; address: string[] }) {
  return (
    <article className="slip" aria-hidden="true">
      <header><p className="slip-logo">dhiva</p><div><b>{o.number}</b><span>{day(o.createdAt)}</span></div></header>
      <div className="slip-to">
        <p><span>Deliver to</span><b>{o.customer.name}</b>{address.map((line) => <i key={line}>{line}</i>)}<i>Phone: {o.customer.phone}</i></p>
        <p><span>To collect</span><b>{o.payment.paid ? 'Nothing, already paid' : rupees(o.total)}</b></p>
      </div>
      <table>
        <thead><tr><th>Piece</th><th>Price</th><th>Qty</th><th>Packed</th></tr></thead>
        <tbody>{o.items.map((i) => <tr key={i.slug}><td>{i.name}</td><td>{rupees(i.price)}</td><td>{i.qty}</td><td><i className="tickbox" /></td></tr>)}</tbody>
      </table>
      <p className="slip-sum">Pieces {rupees(o.subtotal)}{o.discount > 0 && `, offer -${rupees(o.discount)}`}, delivery {o.delivery ? rupees(o.delivery) : 'free'}. <b>Total {rupees(o.total)}</b></p>
      {o.note && <p>Customer note: {o.note}</p>}
    </article>
  )
}
