'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { STORE } from '@/lib/api'
import type { Admin } from '@/lib/types'
import { Feedback, Modal } from './feedback'
import { Icon, type IconName } from './Icon'

const Me = createContext<Admin | null>(null)
export const useMe = () => useContext(Me)!

type Item = { href: string; label: string; icon: IconName; owner?: boolean }
const groups: { name: string; items: Item[] }[] = [
  { name: 'Shop', items: [
    { href: '/', label: 'Home', icon: 'home' },
    { href: '/visitors', label: 'Visitors', icon: 'visitors' },
    { href: '/orders', label: 'Orders', icon: 'orders' },
    { href: '/products', label: 'Products', icon: 'products' },
    { href: '/collections', label: 'Collections', icon: 'collections' },
    { href: '/customers', label: 'Customers', icon: 'customers' },
  ] },
  { name: 'Website', items: [
    { href: '/pages', label: 'Pages', icon: 'pages' },
    { href: '/blog', label: 'Blog', icon: 'blog' },
    { href: '/photos', label: 'Photos', icon: 'photos' },
    { href: '/settings', label: 'Settings', icon: 'settings' },
  ] },
  { name: 'Admin', items: [
    { href: '/moved', label: 'Moved addresses', icon: 'moved' },
    { href: '/team', label: 'Team', icon: 'team', owner: true },
    { href: '/password', label: 'My password', icon: 'key' },
  ] },
]
const onPhoneBar = ['/', '/orders', '/products', '/pages']

export function Shell({ me, children }: { me: Admin; children: ReactNode }) {
  const at = usePathname()
  const [more, setMore] = useState(false)
  useEffect(() => setMore(false), [at])

  const current = (href: string) => (href === '/' ? at === '/' : at === href || at.startsWith(href + '/'))
  const show = (i: Item) => !i.owner || me.role === 'owner'
  const go = (i: Item) => <Link key={i.href} href={i.href} aria-current={current(i.href) ? 'page' : undefined}><Icon name={i.icon} /><span>{i.label}</span></Link>
  const all = groups.flatMap((g) => g.items)
  const logout = async () => {
    await fetch('/api/logout', { method: 'POST' })
    window.location.href = '/login'
  }

  return (
    <Me.Provider value={me}>
      <a href="#main" className="skip">Skip to the page</a>
      <nav className="side" aria-label="Main menu">
        <p className="logo">dhiva</p>
        {groups.map((g) => <div key={g.name}><p className="group">{g.name}</p>{g.items.filter(show).map(go)}</div>)}
        <div className="side-end">
          <a href={STORE} target="_blank" rel="noreferrer"><Icon name="open" /><span>See the store</span></a>
          <button type="button" onClick={logout}><Icon name="out" /><span>Log out</span></button>
        </div>
      </nav>
      <main id="main" tabIndex={-1}>{children}</main>
      <nav className="bar" aria-label="Main menu">
        {all.filter((i) => onPhoneBar.includes(i.href)).map(go)}
        <button type="button" aria-expanded={more} data-on={!all.some((i) => onPhoneBar.includes(i.href) && current(i.href)) || undefined} onClick={() => setMore(true)}><Icon name="more" /><span>More</span></button>
      </nav>
      {more && (
        <Modal title="More" onClose={() => setMore(false)}>
          <div className="more">
            {all.filter((i) => !onPhoneBar.includes(i.href) && show(i)).map(go)}
            <a href={STORE} target="_blank" rel="noreferrer"><Icon name="open" /><span>See the store</span></a>
            <button type="button" onClick={logout}><Icon name="out" /><span>Log out</span></button>
          </div>
        </Modal>
      )}
      <Feedback />
    </Me.Provider>
  )
}
