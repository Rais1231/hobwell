/** @type {import('next').NextConfig} */
const pages = [
  { source: '/', destination: '/hobwell/index.html' },
  { source: '/brief', destination: '/hobwell/brief.html' },
  { source: '/guides', destination: '/hobwell/guides.html' },
  { source: '/help', destination: '/hobwell/help.html' },
  { source: '/privacy', destination: '/hobwell/privacy.html' },
  { source: '/experiences', destination: '/hobwell/experiences.html' },
  { source: '/about', destination: '/hobwell/about.html' },
  { source: '/sign-in', destination: '/hobwell/auth.html' },
  { source: '/sign-up', destination: '/hobwell/auth.html' },
  { source: '/account', destination: '/hobwell/account.html' },
  { source: '/forgot-password', destination: '/hobwell/reset.html' },
  { source: '/reset-password', destination: '/hobwell/reset.html' },
  { source: '/check', destination: '/hobwell/check.html' },
  { source: '/business', destination: '/hobwell/business.html' },
  { source: '/tools', destination: '/hobwell/tools.html' },
  { source: '/contact', destination: '/hobwell/contact.html' },
]

const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // The server-built company page reads this template at request time.
  outputFileTracingIncludes: {
    '/check/[number]': ['./public/hobwell/check.html'],
  },
  async rewrites() {
    return { beforeFiles: pages }
  },
  async redirects() {
    return [
      { source: '/index.html', destination: '/', permanent: true },
      { source: '/brief.html', destination: '/brief', permanent: true },
      { source: '/guides.html', destination: '/guides', permanent: true },
      { source: '/help.html', destination: '/help', permanent: true },
      { source: '/privacy.html', destination: '/privacy', permanent: true },
      { source: '/experiences.html', destination: '/experiences', permanent: true },
      { source: '/business.html', destination: '/business', permanent: true },
      { source: '/tools.html', destination: '/tools', permanent: true },
      { source: '/contact.html', destination: '/contact', permanent: true },
    ]
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ]
  },
}

export default nextConfig
