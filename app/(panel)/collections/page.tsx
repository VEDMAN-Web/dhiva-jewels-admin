'use client'
import { ListEditor } from '@/components/ListEditor'
import type { Collection } from '@/lib/types'

export default function Collections() {
  return (
    <ListEditor<Collection> title="Collections" kind="collections" href="/collections" icon="collections" newLabel="New collection"
      help="This is the order of collections in the store. Drag by the dots or use the arrows, then press Save order at the top."
      nameOf={(c) => c.name} about={(c) => (c.kind === 'category' ? 'Category' : 'Collection') + (c.rule?.maxPrice ? `, everything up to ₹${c.rule.maxPrice}` : '')} />
  )
}
