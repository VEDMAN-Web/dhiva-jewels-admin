'use client'
import { useState } from 'react'
import { FieldForm } from '@/components/FieldForm'
import { PhotoField } from '@/components/photos'
import { StoreAddresses } from '@/components/pickers'
import { useMe } from '@/components/Shell'
import { Num, Panel, Problem, Tabs, Text, Toggle, Top, Waiting } from '@/components/ui'
import { api } from '@/lib/api'
import { useEditor } from '@/lib/hooks'
import type { Field, Settings } from '@/lib/types'

const tabs = [
  { value: 'offer', label: 'Offer' }, { value: 'delivery', label: 'Delivery and returns' }, { value: 'store', label: 'Store details' },
  { value: 'menu', label: 'Menu and ribbon' }, { value: 'footer', label: 'Footer' }, { value: 'google', label: 'Google and animations' },
] as const
type Tab = (typeof tabs)[number]['value']
const tabOf: Record<string, Tab> = {
  offer: 'offer', delivery: 'delivery', returnsDays: 'delivery', cod: 'delivery', giftBox: 'delivery', ribbon: 'menu', nav: 'menu', footer: 'footer', footerText: 'footer', seo: 'google',
}

const linkFields: Field[] = [{ key: 'label', label: 'Words', kind: 'text', max: 40, required: true }, { key: 'href', label: 'Goes to', kind: 'text', max: 200, required: true }]
const ribbonFields: Field[] = [{ key: 'ribbon', label: 'Moving ribbon texts', kind: 'list', max: 10, help: 'Short lines that slide across the store, such as Cash on delivery all over India.', fields: [{ key: 'text', label: 'Text', kind: 'text', max: 60, required: true }] }]
const menuFields: Field[] = [{ key: 'nav', label: 'Menu links', kind: 'list', max: 12, help: 'The links at the top of the store. Five or six is enough.', fields: linkFields }]
const footerFields: Field[] = [{ key: 'footer', label: 'Columns', kind: 'list', max: 5, fields: [{ key: 'title', label: 'Column heading', kind: 'text', max: 30, required: true }, { key: 'links', label: 'Links', kind: 'list', max: 12, fields: linkFields }] }]

export default function SettingsPage() {
  const me = useMe()
  const edit = useEditor<Settings>('/settings')
  const [tab, setTab] = useState<Tab>('offer')
  const { draft: s, set, errors } = edit
  if (!s) return <><Top title="Settings" /><Waiting error={edit.loadError} /></>
  const owner = me.role === 'owner'
  const save = () => edit.save((d) => api<Settings>('/settings', 'PUT', d))
  const wrongTabs = [...new Set(Object.keys(errors).filter((k) => k !== '_').map((k) => tabOf[k.split('.')[0]] ?? 'store'))].filter((t) => t !== tab)
  const form = (fields: Field[], extraErrors = errors) => <FieldForm fields={fields} values={s as unknown as Record<string, unknown>} errors={extraErrors} onChange={(v) => edit.setDraft(v as unknown as Settings)} />
  const example = (s.offer.count ?? 0) * 399

  return (
    <>
      <Top title="Settings" dirty={edit.dirty} busy={edit.busy} onSave={owner ? save : undefined} />
      {!owner && <Problem text="You can look at the settings, but only the store owner can change them." />}
      <Problem text={errors._ && (wrongTabs.length ? `${errors._} Look under: ${wrongTabs.map((t) => tabs.find((x) => x.value === t)!.label).join(', ')}.` : errors._)} />
      <Tabs<Tab> label="Settings" tabs={[...tabs]} value={tab} onChange={setTab} />
      <StoreAddresses />
      <fieldset disabled={!owner} className="plain narrow stack">
        {tab === 'offer' && (
          <Panel title="Box offer" help="Shoppers pick any pieces and pay one fixed price for the box. The bag works it out by itself, and never makes a box cost more than the pieces do.">
            <Toggle label="Offer is on" on={s.offer.on} onChange={(on) => set({ offer: { ...s.offer, on } })} hint="When it is off, the box section is hidden and normal prices count." />
            <div className="pair">
              <Num label="Pieces in a box" value={s.offer.count} error={errors['offer.count']} onChange={(count) => set({ offer: { ...s.offer, count } })} />
              <Num label="Price of the box" unit="₹" value={s.offer.price} error={errors['offer.price']} onChange={(price) => set({ offer: { ...s.offer, price } })} />
            </div>
            <Text label="Name of the offer" value={s.offer.label} max={40} error={errors['offer.label']} onChange={(label) => set({ offer: { ...s.offer, label } })} hint="Shoppers see this, for example Any 3 for ₹999. Change it when you change the numbers." />
            {!!s.offer.count && !!s.offer.price && <p className="note"><b>Example</b>{s.offer.count} pieces of ₹399 cost ₹{example.toLocaleString('en-IN')}. {s.offer.on && example > s.offer.price ? `With the offer the shopper pays ₹${s.offer.price.toLocaleString('en-IN')} and saves ₹${(example - s.offer.price).toLocaleString('en-IN')}.` : 'The offer changes nothing here, so they pay the normal price.'}</p>}
          </Panel>
        )}
        {tab === 'delivery' && (
          <Panel title="Delivery and returns">
            <div className="pair">
              <Num label="Delivery fee" unit="₹" value={s.delivery.fee} error={errors['delivery.fee']} onChange={(fee) => set({ delivery: { ...s.delivery, fee } })} />
              <Num label="Free delivery from" unit="₹" value={s.delivery.freeAbove} error={errors['delivery.freeAbove']} onChange={(freeAbove) => set({ delivery: { ...s.delivery, freeAbove } })} help="Orders at this total or more get free delivery. Write 0 if delivery is never free because of the total." />
              <Num label="Arrives after at least (days)" value={s.delivery.minDays} error={errors['delivery.minDays']} onChange={(minDays) => set({ delivery: { ...s.delivery, minDays } })} />
              <Num label="Arrives at the latest (days)" value={s.delivery.maxDays} error={errors['delivery.maxDays']} onChange={(maxDays) => set({ delivery: { ...s.delivery, maxDays } })} />
            </div>
            <Num label="Days to return a piece" value={s.returnsDays} error={errors.returnsDays} onChange={(returnsDays) => set({ returnsDays })} help="Google also shows this promise, so write what you really do. Write 0 if you take no returns." />
            <Toggle label="Cash on delivery" on={s.cod} onChange={(cod) => set({ cod })} />
            <Toggle label="Gift box with every order" on={s.giftBox} onChange={(giftBox) => set({ giftBox })} />
          </Panel>
        )}
        {tab === 'store' && (
          <>
          <Panel title="Store details">
            <Text label="Store name" required value={s.storeName} max={40} error={errors.storeName} onChange={(storeName) => set({ storeName })} />
            <Text label="Short line about the store" value={s.tagline} max={120} error={errors.tagline} onChange={(tagline) => set({ tagline })} help="Google uses this line for pages where you did not write a Google description." />
            <Text label="WhatsApp number" type="tel" value={s.whatsapp} error={errors.whatsapp} onChange={(v) => set({ whatsapp: v.replace(/\D/g, '') })} hint="Numbers only, starting with 91. Example: 919876543210" />
            <Text label="Email" type="email" value={s.email} error={errors.email} onChange={(email) => set({ email })} />
            <Text label="Instagram link" type="url" value={s.instagram} error={errors.instagram && 'Paste the full link, starting with https://'} placeholder="https://www.instagram.com/yourstore" onChange={(instagram) => set({ instagram })} />
            <Text label="Address" rows={3} value={s.address} max={300} error={errors.address} onChange={(address) => set({ address })} help="Shown on the store and to Google. Shoppers trust a store with a real address." />
          </Panel>
          <Panel title="Business details" help="Indian law asks online shops to show these. They appear on the Privacy policy and Terms and conditions pages. A grievance officer is simply the person who answers complaints, it can be you.">
            <Text label="Legal name of the business" value={s.business?.name ?? ''} max={120} error={errors['business.name']} onChange={(name) => set({ business: { ...s.business, name } })} />
            <Text label="Grievance officer, name" value={s.business?.officer ?? ''} max={80} error={errors['business.officer']} onChange={(officer) => set({ business: { ...s.business, officer } })} />
            <Text label="Their job title" value={s.business?.officerRole ?? ''} max={80} error={errors['business.officerRole']} onChange={(officerRole) => set({ business: { ...s.business, officerRole } })} />
            <Text label="Their email" type="email" value={s.business?.officerEmail ?? ''} error={errors['business.officerEmail']} onChange={(officerEmail) => set({ business: { ...s.business, officerEmail } })} />
            <Text label="Their phone number" type="tel" value={s.business?.officerPhone ?? ''} max={20} error={errors['business.officerPhone']} onChange={(officerPhone) => set({ business: { ...s.business, officerPhone } })} />
          </Panel>
          </>
        )}
        {tab === 'menu' && (
          <>
            <Panel title="Menu">{form(menuFields)}</Panel>
            <Panel title="Ribbon">
              <FieldForm fields={ribbonFields} values={{ ribbon: s.ribbon.map((text) => ({ text })) }} errors={Object.fromEntries(Object.entries(errors).map(([k, v]) => [/^ribbon\.\d+$/.test(k) ? `${k}.text` : k, v]))}
                onChange={(v) => set({ ribbon: (v.ribbon as { text: string }[]).map((r) => r.text) })} />
            </Panel>
          </>
        )}
        {tab === 'footer' && (
          <Panel title="Footer" help="The bottom of every page on the store.">
            <Text label="Text in the footer" rows={3} value={s.footerText} max={300} error={errors.footerText} onChange={(footerText) => set({ footerText })} />
            {form(footerFields)}
          </Panel>
        )}
        {tab === 'google' && (
          <>
            <Panel title="Show or hide">
              <Toggle label="Let Google show this site" on={s.indexable} onChange={(indexable) => set({ indexable })}
                hint={s.indexable ? 'Google may list your store. New pages can take a few days to appear.' : 'Google is told to stay away. Shoppers with the link can still use the store.'}
                help="Keep this off while the store is being built or runs on a test address. Turn it on once, on the day your real domain is connected. If it is off, nobody can find you on Google." />
              <Toggle label="Animations" on={s.motion} onChange={(motion) => set({ motion })} hint="Turn off for a calm, still store. Photos and buttons keep working." />
            </Panel>
            <Panel title="Store photo for shared links" help="When someone shares a link on WhatsApp or Instagram, a card with the Dhiva name, the page title and a photo is made by itself. This photo is used when the page has none of its own.">
              <PhotoField label="Photo" value={s.seo.image} altError={errors['seo.image.alt']} onChange={(image) => set({ seo: { ...s.seo, image: image ?? undefined } })} />
              <p className="hint">Each page has its own Google title and description. To change the ones for your home page, open Pages, then Home, then Google and settings.</p>
            </Panel>
          </>
        )}
      </fieldset>
    </>
  )
}
