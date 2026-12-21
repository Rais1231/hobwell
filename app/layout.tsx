import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Figtree, Manrope } from 'next/font/google'
import './globals.css'

const figtree = Figtree({ subsets: ['latin'], variable: '--font-figtree' })
const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope' })

export const metadata: Metadata = {
  title: 'Hobwell — Get the job done well.',
  description: 'Find the right people for the job. Hobwell shows how local tradespeople work, from clear quotes to putting things right.',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48' },
      { url: '/hobwell/favicon.svg', type: 'image/svg+xml' },
      { url: '/hobwell/icons/favicon-96.png', type: 'image/png', sizes: '96x96' },
      { url: '/hobwell/icons/favicon-192.png', type: 'image/png', sizes: '192x192' },
    ],
    apple: '/hobwell/apple-touch-icon.png',
  },
}

export const viewport: Viewport = {
  themeColor: '#FFF9EE',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en-GB" className={`${figtree.variable} ${manrope.variable} bg-[#FFF9EE]`}>
      <body className="antialiased">
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
