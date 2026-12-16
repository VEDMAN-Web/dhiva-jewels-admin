'use client'
import { useParams } from 'next/navigation'
import { useState } from 'react'
import { ask, toast, toastError } from '@/components/feedback'
import { Icon } from '@/components/Icon'
import { Thumb } from '@/components/photos'
import { PackingSlip } from '@/components/PackingSlip'
import { Panel, Problem, Text, Top, Waiting } from '@/components/ui'
import { api } from '@/lib/api'
import { dayTime, orderStatus, rupees, whatsapp } from '@/lib/format'
import { useEditor } from '@/lib/hooks'
import type { Order, OrderStatus } from '@/lib/types'

const nextStep: Partial<Record<OrderStatus, { to: OrderStatus; label: string; text: string }>> = {
  placed: { to: 'packed', label: 'Mark as packed', text: 'New order. Pack it, then press the button.' },
  packed: { to: 'shipped', label: 'Mark as on the way', text: 'Packed. Add the tracking link below when you hand it to the courier.' },
  shipped: { to: 'delivered', label: 'Mark as delivered', text: 'On the way to the customer.' },
}
const otherSteps: Record<OrderStatus, OrderStatus[]> = {
  placed: ['cancelled'], packed: ['placed', 'cancelled'], shipped: ['packed', 'returned'], delivered: ['shipped', 'returned'], cancelled: ['placed'], returned: ['delivered'],
}
const otherLabel: Record<OrderStatus, string> = {
  placed: 'Back to new', packed: 'Back to packed', shipped: 'Back to on the way', delivered: 'Back to delivered', cancelled: 'Cancel order', returned: 'Mark as returned',
}

export default function OrderPage() {
  const { id } = useParams<{ id: string }>()
  const edit = useEditor<Order>(`/orders/${id}`)
  const [working, setWorking] = useState(false)
  const o = edit.draft
  const back = { href: '/orders', label: 'Back to orders' }
  if (!o) return <><Top title="Order" back={back} /><Waiting error={edit.loadError} /></>

  const details = { tracking: { courier: o.tracking?.courier ?? '', url: o.tracking?.url ?? '' }, adminNote: o.adminNote ?? '' }
  const step = nextStep[o.status]

  async function act(change: { status?: OrderStatus; paid?: boolean }) {
    if (change.status === 'cancelled' || change.status === 'returned') {
      const sure = await ask({
        title: change.status === 'cancelled' ? 'Cancel this order?' : 'Mark this order as returned?',
        text: 'The pieces go back into your stock. The customer is not told automatically, so send a WhatsApp message too.',
        yes: otherLabel[change.status], no: 'Go back', danger: true,
      })
      if (!sure) return
    }
    setWorking(true)
    await edit.save(() => api<Order>(`/orders/${id}`, 'PUT', { ...(edit.dirty ? details : {}), ...change }))
    setWorking(false)
  }
  const hello = `Hello ${o.customer.name.split(' ')[0]}, this is Dhiva about your order ${o.number}. `
  const c = o.customer
  const address = [c.house, c.landmark, `${c.city}, ${c.state} ${c.pincode}`].filter((line): line is string => !!line)

  return (
    <>
      <Top title={o.number} back={back} dirty={edit.dirty} busy={edit.busy} onSave={() => edit.save(() => api<Order>(`/orders/${id}`, 'PUT', details))} />
      <Problem text={edit.errors._} />
      <section className="panel status">
        <span className={`pill big ${o.status}`}>{orderStatus[o.status]}</span>
        <p className="grow">{step?.text ?? (o.status === 'delivered' ? 'Delivered. Nothing more to do.' : 'This order is closed and its pieces are back in stock.')}</p>
        {step && <button type="button" className="btn green" disabled={working} onClick={() => act({ status: step.to })}><Icon name="check" />{step.label}</button>}
        {!o.payment.paid && !['cancelled', 'returned'].includes(o.status) && <button type="button" className="btn" disabled={working} onClick={() => act({ paid: true })}>Mark as paid</button>}
        {otherSteps[o.status].map((s) => <button key={s} type="button" className={s === 'cancelled' || s === 'returned' ? 'btn badline' : 'btn'} disabled={working} onClick={() => act({ status: s })}>{otherLabel[s]}</button>)}
      </section>

      <div className="two">
        <div className="stack">
          <Panel title="What they bought" aside={<button type="button" className="btn push" onClick={() => window.print()}><Icon name="print" />Print packing slip</button>}>
            <ul className="lines">
              {o.items.map((i) => (
                <li key={i.slug}><span><Thumb img={i.image} size="sm" /><span className="grow">{i.name}<small>{i.qty} x {rupees(i.price)}</small></span><b>{rupees(i.price * i.qty)}</b></span></li>
              ))}
            </ul>
            <dl className="sums">
              <div><dt>Pieces</dt><dd>{rupees(o.subtotal)}</dd></div>
              {o.discount > 0 && <div><dt>Offer</dt><dd>-{rupees(o.discount)}</dd></div>}
              <div><dt>Delivery</dt><dd>{o.delivery ? rupees(o.delivery) : 'Free'}</dd></div>
              <div className="total"><dt>Total</dt><dd>{rupees(o.total)}</dd></div>
            </dl>
            <div className="row paid">
              <span className={o.payment.paid ? 'pill live' : 'pill draft'}>{o.payment.paid ? 'Paid' : 'Not paid yet'}</span>
              <span>{o.payment.method === 'cod' ? 'Cash on delivery' : 'Paid online'}</span>
              {o.payment.paid && <button type="button" className="link push" disabled={working} onClick={() => act({ paid: false })}>Mark as not paid</button>}
            </div>
          </Panel>
          <Panel title="History">
            <ol className="history">{[...o.history].reverse().map((h, i) => <li key={i}><b>{orderStatus[h.status as OrderStatus] ?? h.status}</b><span>{dayTime(h.at)}{h.by && `, ${h.by}`}</span></li>)}</ol>
          </Panel>
        </div>
        <div className="stack">
          <Panel title="Customer">
            <p><b>{c.name}</b></p>
            <address>{address.map((line) => <span key={line}>{line}</span>)}</address>
            {o.note && <p className="note"><b>Note from the customer</b>{o.note}</p>}
            <div className="row">
              <a className="btn green" target="_blank" rel="noreferrer" href={whatsapp(c.phone, hello)}><Icon name="chat" />WhatsApp</a>
              <a className="btn" href={`tel:${c.phone}`}>Call {c.phone}</a>
              <button type="button" className="btn" onClick={() => navigator.clipboard.writeText([c.name, ...address, c.phone].join('\n')).then(() => toast('Address copied'), toastError)}>Copy address</button>
            </div>
          </Panel>
          <Panel title="Tracking" help="The customer sees this link on the Track my order page.">
            <Text label="Courier name" value={details.tracking.courier} max={60} placeholder="Delhivery" onChange={(courier) => edit.set({ tracking: { ...details.tracking, courier } })} />
            <Text label="Tracking link" type="url" value={details.tracking.url} error={edit.errors['tracking.url']} placeholder="https://" onChange={(url) => edit.set({ tracking: { ...details.tracking, url } })} />
            {edit.saved?.tracking?.url && <a className="link" target="_blank" rel="noreferrer" href={whatsapp(c.phone, `${hello}It is on the way. Track it here: ${edit.saved.tracking.url}`)}>Send this link on WhatsApp</a>}
          </Panel>
          <Panel title="Private note" help="Only you and your team can see this.">
            <Text label="Note" rows={3} max={2000} value={details.adminNote} onChange={(adminNote) => edit.set({ adminNote })} />
          </Panel>
        </div>
      </div>
      <PackingSlip order={o} address={address} />
    </>
  )
}
