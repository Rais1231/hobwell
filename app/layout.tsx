import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { DM_Sans, Manrope } from 'next/font/google'
import './globals.css'

const dmSans = DM_Sans({ subsets: ['latin'], variable: '--font-dm-sans' })
const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope' })

export const metadata: Metadata = {
  title: 'Hobwell — Get the job done well.',
  description: 'Find the right people for the job. Hobwell shows how local tradespeople work, from clear quotes to putting things right.',
  icons: {
    icon: [
      { url: '/favicon.ico?v=2', sizes: '48x48' },
      { url: '/hobwell/favicon.svg?v=2', type: 'image/svg+xml' },
      { url: '/hobwell/icons/favicon-96.png?v=2', type: 'image/png', sizes: '96x96' },
      { url: '/hobwell/icons/favicon-192.png?v=2', type: 'image/png', sizes: '192x192' },
    ],
    apple: '/hobwell/apple-touch-icon.png?v=2',
  },
}

export const viewport: Viewport = {
  themeColor: '#FAF9F6',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en-GB" className={`${dmSans.variable} ${manrope.variable} bg-[#FAF9F6]`}>
      <body className="antialiased">
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
