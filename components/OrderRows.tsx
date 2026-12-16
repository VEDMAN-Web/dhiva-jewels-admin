import Link from 'next/link'
import { dayTime, orderStatus, rupees } from '@/lib/format'
import type { Order } from '@/lib/types'

export function OrderRows({ orders }: { orders: Order[] }) {
  return (
    <table className="table order-table">
      <thead><tr><th>Order</th><th>Customer</th><th>When</th><th>Payment</th><th>Status</th><th className="num">Total</th></tr></thead>
      <tbody>
        {orders.map((o) => (
          <tr key={o.id}>
            <td><Link className="cover" href={`/orders/${o.id}`}>{o.number}</Link></td>
            <td data-label="Customer">{o.customer.name}, {o.customer.city}</td>
            <td data-label="When">{dayTime(o.createdAt)}</td>
            <td data-label="Payment">{o.payment.paid ? 'Paid' : o.payment.method === 'cod' ? 'Cash on delivery' : 'Not paid'}</td>
            <td data-label="Status"><span className={`pill ${o.status}`}>{orderStatus[o.status]}</span></td>
            <td data-label="Total" className="num">{rupees(o.total)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
