'use client'
import { useState } from 'react'
import type { Field, Img, Link } from '@/lib/types'
import { Icon } from './Icon'
import { PhotoField, Thumb } from './photos'
import { AddressField, PickCollection, PickMany } from './pickers'
import { move, SortList, useRemove } from './SortList'
import { Box, Num, Problem, Select, Text, Toggle } from './ui'

export type Values = Record<string, unknown>
type Errors = Record<string, string>

const empty: Record<Field['kind'], (f: Field) => unknown> = {
  text: () => '', longtext: () => '', number: () => undefined, toggle: () => false, select: (f) => f.options?.[0]?.value,
  image: () => undefined, link: () => undefined, color: () => '#4B0A18',
  products: () => [], collection: () => '', collections: () => [], posts: () => [], list: () => [],
}
export const blankValues = (fields: Field[]): Values => Object.fromEntries(fields.map((f) => [f.key, empty[f.kind](f)]))

const under = (errors: Errors, key: string): Errors =>
  Object.fromEntries(Object.entries(errors).filter(([k]) => k.startsWith(key + '.')).map(([k, v]) => [k.slice(key.length + 1), v]))

export function FieldForm({ fields, values, onChange, errors }: { fields: Field[]; values: Values; onChange: (v: Values) => void; errors: Errors }) {
  return (
    <div className="stack">
      {fields.map((f) => (
        <OneField key={f.key} field={f} value={values[f.key]} error={errors[f.key]} inner={under(errors, f.key)} onChange={(v) => onChange({ ...values, [f.key]: v })} />
      ))}
    </div>
  )
}

function OneField({ field: f, value, onChange, error, inner }: { field: Field; value: unknown; onChange: (v: unknown) => void; error?: string; inner: Errors }) {
  const base = { label: f.label, help: f.help, required: f.required, error }
  switch (f.kind) {
    case 'text':
      return f.key === 'href'
        ? <AddressField {...base} value={value as string} onChange={onChange} />
        : <Text {...base} value={value as string} max={f.max} onChange={onChange} />
    case 'longtext': return <Text {...base} rows={(f.max ?? 5000) > 1000 ? 10 : 4} value={value as string} max={f.max} onChange={onChange} />
    case 'number': return <Num {...base} value={value as number} hint={f.max ? `Up to ${f.max}` : undefined} onChange={onChange} />
    case 'toggle': return <Toggle label={f.label} help={f.help} on={!!value} onChange={onChange} />
    case 'select': return <Select {...base} value={(value as string) ?? f.options?.[0]?.value} options={f.options ?? []} onChange={onChange} />
    case 'color': return (
      <Box {...base}>{(id) => <div className="row"><input id={id} type="color" value={(value as string) || '#4B0A18'} onChange={(e) => onChange(e.target.value)} /><span>{(value as string) || '#4B0A18'}</span></div>}</Box>
    )
    case 'image': return <PhotoField label={f.label + (f.required ? ' (needed)' : '')} hint={f.help} value={value as Img} error={error ?? inner.id} altError={inner.alt} onChange={(v) => onChange(v ?? undefined)} />
    case 'link': {
      const link = (value ?? { label: '', href: '' }) as Link
      return (
        <fieldset className="pair">
          <legend>{f.label}</legend>
          {f.help && <p className="hint">{f.help}</p>}
          <Text label="Words on it" value={link.label} max={40} error={inner.label} onChange={(label) => onChange({ ...link, label })} />
          <AddressField label="Goes to" value={link.href} error={inner.href} onChange={(href) => onChange({ ...link, href })} />
        </fieldset>
      )
    }
    case 'products': case 'collections': case 'posts':
      return <PickMany {...base} kind={f.kind} value={(value as string[]) ?? []} max={f.max} onChange={onChange} />
    case 'collection': return <PickCollection {...base} value={value as string} onChange={onChange} />
    case 'list': return <ListField field={f} value={(value as Values[]) ?? []} error={error} errors={inner} onChange={onChange} />
    default: return null
  }
}

function ListField({ field, value, onChange, error, errors }: { field: Field; value: Values[]; onChange: (v: Values[]) => void; error?: string; errors: Errors }) {
  const [open, setOpen] = useState<number | null>(null)
  const remove = useRemove(value, onChange)
  const fields = field.fields ?? []
  const textKey = fields.find((f) => f.kind === 'text' && f.key !== 'href')?.key ?? fields.find((f) => f.kind === 'longtext')?.key
  const photoKey = fields.find((f) => f.kind === 'image')?.key
  const nameOf = (item: Values, i: number) => (textKey && (item[textKey] as string)) || `Number ${i + 1}`
  const max = field.max ?? 50

  return (
    <div className="field" role="group" aria-label={field.label}>
      <div className="label"><b>{field.label}{field.required && <em> (needed)</em>}</b><span className="count">{value.length} of {max}</span></div>
      {field.help && <p className="hint">{field.help}</p>}
      <Problem text={error} />
      <SortList items={value} keyOf={(_, i) => i} nameOf={nameOf} className="small"
        onMove={(from, to) => { onChange(move(value, from, to)); setOpen(open === from ? to : null) }}>
        {(item, i, controls) => {
          const wrong = under(errors, String(i))
          return (
            <div className={Object.keys(wrong).length ? 'card wrong' : 'card'}>
              <div className="pick">
                {photoKey && <Thumb img={item[photoKey] as Img} size="sm" />}
                <span className="grow">{nameOf(item, i)}{Object.keys(wrong).length > 0 && <small className="error">Something is missing here</small>}</span>
                <div className="tools">
                  {controls}
                  <button type="button" className="btn icon" aria-expanded={open === i} aria-label={`Edit ${nameOf(item, i)}`} onClick={() => setOpen(open === i ? null : i)}><Icon name={open === i ? 'check' : 'edit'} /></button>
                  <button type="button" className="btn icon" aria-label={`Delete ${nameOf(item, i)}`} onClick={() => { remove(i, 'Deleted'); setOpen(null) }}><Icon name="bin" /></button>
                </div>
              </div>
              {open === i && <div className="inside"><FieldForm fields={fields} values={item} errors={wrong} onChange={(v) => onChange(value.map((x, n) => (n === i ? v : x)))} /></div>}
            </div>
          )
        }}
      </SortList>
      <button type="button" className="btn" disabled={value.length >= max} onClick={() => { onChange([...value, blankValues(fields)]); setOpen(value.length) }}><Icon name="plus" />Add one</button>
    </div>
  )
}
