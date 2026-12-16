export type Img = { id: string; alt: string; pos?: string }
export type Seo = { title?: string; description?: string; image?: Img; noindex?: boolean }
export type Status = 'draft' | 'live'

export type Product = {
  id: string; slug: string; name: string; sku: string; hook: string; description: string
  price?: number; mrp?: number; category: string; collections: string[]
  tone: 'gold' | 'silver' | 'mixed'; images: Img[]; stock?: number; status: Status; isNew: boolean
  details: { label: string; value: string }[]; material?: string; order: number; seo: Seo
}
export type Collection = {
  id: string; slug: string; name: string; h1: string; hook: string; intro: string; body: string
  kind: 'category' | 'collection'; image?: Img; status: Status; order: number; seo: Seo
  rule?: { maxPrice?: number; tone?: string }; count?: number
}
export type Post = {
  id: string; slug: string; title: string; hook: string; topic: 'Styling' | 'Care' | 'Gifting'
  image?: Img; blocks: { heading: string; text: string; image?: Img | null }[]; tip: string; products: string[]
  collection?: string; status: Status; publishedAt?: string; seo: Seo
}
export type Section = { id: string; type: string; live: boolean; props: Record<string, unknown> }
export type Page = {
  id: string; key: string; path: string; name: string; system: boolean
  sections: Section[]; status: Status; seo: Seo
}
export type Link = { label: string; href: string }
export type Settings = {
  storeName: string; tagline: string; whatsapp: string; instagram: string; email: string; address: string
  business: { name: string; officer: string; officerRole: string; officerEmail: string; officerPhone: string }
  ribbon: string[]; nav: Link[]; footer: { title: string; links: Link[] }[]; footerText: string
  offer: { on: boolean; count?: number; price?: number; label: string }
  delivery: { fee?: number; freeAbove?: number; minDays?: number; maxDays?: number }
  returnsDays?: number; cod: boolean; giftBox: boolean; motion: boolean; indexable: boolean; seo: Seo
}
export type OrderStatus = 'placed' | 'packed' | 'shipped' | 'delivered' | 'cancelled' | 'returned'
export type Order = {
  id: string; number: string; status: OrderStatus; createdAt: string
  items: { slug: string; name: string; price: number; qty: number; image?: Img }[]
  customer: { name: string; phone: string; house: string; landmark?: string; pincode: string; city: string; state: string }
  note?: string; payment: { method: 'cod' | 'online'; paid: boolean }
  subtotal: number; discount: number; delivery: number; total: number
  tracking?: { courier: string; url: string }
  history: { status: string; at: string; by: string }[]; adminNote?: string
}
export type Media = { id: string; alt: string; width: number; height: number; bytes: number; widths: number[]; name: string; createdAt: string }
export type Redirect = { id: string; from: string; to: string }
export type Subscriber = { id: string; phone: string; source: string; active: boolean; createdAt: string }
export type Message = { id: string; orderNumber: string; text: string; phone: string; status: 'new' | 'done'; createdAt: string }
export type Admin = { id: string; name: string; email: string; role: 'owner' | 'editor'; active: boolean }
export type Traffic = {
  online: number; people: number; views: number; orders: number
  days: { date: string; people: number; views: number; orders: number }[]
  pages: Row[]; sources: Row[]; devices: Row[]
}
type Row = { name: string; people: number; views: number }
export type Stats = {
  visitorsToday: number; online: number
  ordersToday: number; salesToday: number; salesWeek: { date: string; total: number; orders: number }[]
  toPack: number; lowStock: Product[]; newMessages: number; subscribers: number; recentOrders: Order[]
}
export type FieldKind =
  | 'text' | 'longtext' | 'number' | 'toggle' | 'select' | 'image' | 'link' | 'color'
  | 'products' | 'collection' | 'collections' | 'posts' | 'list'
export type Field = {
  key: string; label: string; help?: string; kind: FieldKind
  options?: { value: string; label: string }[]; fields?: Field[]; max?: number; required?: boolean
}
export type SectionType = { type: string; name: string; help: string; fields: Field[] }
export type List<T> = { items: T[]; total: number }
