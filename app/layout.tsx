import type { Metadata, Viewport } from 'next'
import { Cormorant, Montserrat } from 'next/font/google'
import type { ReactNode } from 'react'
import './globals.css'

const title = Cormorant({ subsets: ['latin'], weight: ['600', '700'], variable: '--title', display: 'swap' })
const body = Montserrat({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--body', display: 'swap' })

export const metadata: Metadata = {
  metadataBase: new URL(process.env.ADMIN_URL || 'http://localhost:3101'),
  title: { default: 'Dhiva Admin', template: '%s | Dhiva Admin' },
  description: 'Orders, products, pages and photos of the Dhiva store, in one place.',
  applicationName: 'Dhiva Admin',
  appleWebApp: { title: 'Dhiva Admin' },
  openGraph: { type: 'website', title: 'Dhiva Admin', description: 'Orders, products, pages and photos of the Dhiva store, in one place.', siteName: 'Dhiva' },
  twitter: { card: 'summary_large_image' },
  robots: { index: false, follow: false },
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#2C040D' }

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en-IN" className={`${title.variable} ${body.variable}`}><body>{children}</body></html>
}
