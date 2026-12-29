import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Page not found — Hobwell',
}

const links = [
  { href: '/', label: 'Start a job brief' },
  { href: '/guides', label: 'Browse the guides' },
  { href: '/experiences', label: 'See a work record' },
  { href: '/help', label: 'Get help' },
]

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[#FAF9F6] px-5 py-16 font-[family-name:var(--font-dm-sans)] text-[#263E34]">
      <a href="/" aria-label="Hobwell home" className="mb-10 inline-flex items-center gap-3 leading-none text-[#1E4A3E]">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="44" height="44" aria-hidden="true" focusable="false" className="shrink-0">
          <rect width="64" height="64" rx="14" fill="#1E4A3E" />
          <path d="M13 11h9v15.2c2.6-3.1 6.2-4.7 10.4-4.7 7.4 0 11.6 4.8 11.6 13V51h-9V36.4c0-4.3-2-6.6-5.8-6.6-4.3 0-7.2 3-7.2 7.9V51h-9z" fill="#FFFFFF" />
          <circle cx="51" cy="46.6" r="4.8" fill="#E9A23B" />
        </svg>
        <span className="flex flex-col gap-1.5">
          <span className="font-[family-name:var(--font-manrope)] text-3xl font-extrabold tracking-[-0.045em]">hobwell</span>
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#465245]">Checked before you pay</span>
        </span>
      </a>

      <article className="relative w-full max-w-md -rotate-1 bg-[#FFFEFB] px-6 pb-7 pt-9 shadow-[0_1px_0_#E7E3D6,0_28px_60px_-28px_rgba(35,62,50,0.45)] sm:px-8">
        <div aria-hidden="true" className="absolute inset-x-3.5 top-3.5 border-t-[3px] border-dotted border-[#D6DAC9]" />
        <div className="flex items-center justify-between border-b-2 border-[#263E34] pb-3 text-xs uppercase tracking-[0.18em]">
          <span>Job record</span>
          <span className="tabular-nums tracking-[0.12em]">No. 404</span>
        </div>

        <div className="relative pr-28 pt-5">
          <h1 className="text-balance font-[family-name:var(--font-manrope)] text-3xl font-medium leading-tight tracking-tight">
            We couldn&apos;t find that page.
          </h1>
          <p className="mt-3 text-pretty text-base leading-relaxed text-[#5F665B]">
            The link may be old, or the address may have a typo. Here&apos;s where you can pick things up.
          </p>
          <div
            aria-hidden="true"
            className="absolute right-0 top-4 rotate-[-9deg] rounded-md border-2 border-[#9A7A45] px-3 pb-1.5 pt-2 text-center text-[#9A7A45] opacity-85 mix-blend-multiply"
          >
            <span className="block text-sm font-semibold uppercase leading-none tracking-[0.22em]">Not found</span>
          </div>
        </div>

        <nav aria-label="Helpful pages" className="mt-6">
          <ul className="divide-y divide-dashed divide-[#D6DAC9] border-y border-dashed border-[#D6DAC9]">
            {links.map(link => (
              <li key={link.href}>
                <a href={link.href} className="flex items-center justify-between gap-3 py-3 text-base transition hover:text-[#244B3D] hover:underline hover:underline-offset-4">
                  {link.label}
                  <span aria-hidden="true">→</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </article>
    </main>
  )
}
