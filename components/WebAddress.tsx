import { toAddress } from '@/lib/format'
import { Text } from './ui'

export function WebAddress({ prefix, name, value, isNew, error, onChange }: { prefix: string; name: string; value: string; isNew: boolean; error?: string; onChange: (v: string) => void }) {
  return (
    <Text label="Web address" value={value} max={90} error={error} placeholder={toAddress(name)}
      onChange={(v) => onChange(v.toLowerCase().replace(/[\s_]+/g, '-').replace(/[^a-z0-9-]/g, ''))}
      hint={isNew && !value ? `We will use ${prefix}${toAddress(name) || 'the-name'}` : `${prefix}${value}`}
      help="The end of the link to this page. Keep it short and plain, with dashes between words. If you change it later, the old link keeps working and leads to the new one." />
  )
}
