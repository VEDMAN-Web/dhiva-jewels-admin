'use client'
import { ListEditor } from '@/components/ListEditor'
import { day } from '@/lib/format'
import type { Post } from '@/lib/types'

export default function Blog() {
  return (
    <ListEditor<Post> title="Blog" kind="posts" href="/blog" icon="blog" newLabel="New article"
      help="This is the order of articles. Drag by the dots or use the arrows, then press Save order at the top."
      nameOf={(p) => p.title} about={(p) => p.topic + (p.publishedAt ? `, ${day(p.publishedAt)}` : '')} />
  )
}
