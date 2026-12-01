import type { ReactNode } from 'react'

// ---------------------------------------------------------------------------
// Offer details behind a button.
//
// A visitor first reads who a program is for; the tiers, prices and checkout
// buttons appear when they ask for them. Built on <details>/<summary> so it
// needs no JavaScript: the content is in the HTML (searchable, crawlable,
// found by the browser's find-in-page) and the browser handles the open
// state and keyboard access natively.
// ---------------------------------------------------------------------------

export function RevealOffers({
  label,
  children,
  tone = 'light',
  className = '',
}: {
  /** Button text while closed, e.g. "See PMP® options & pricing". */
  label: string
  children: ReactNode
  /** 'dark' for use on navy backgrounds. */
  tone?: 'light' | 'dark'
  className?: string
}) {
  const button =
    tone === 'dark'
      ? 'bg-gold text-navy hover:bg-amber-400'
      : 'bg-navy text-white hover:bg-blue-900'
  return (
    <details className={`group ${className}`}>
      <summary
        className={`inline-flex min-h-[44px] cursor-pointer list-none items-center gap-2 rounded-xl px-6 py-3 font-bold transition-colors [&::-webkit-details-marker]:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${button}`}
      >
        <span className="group-open:hidden">{label}</span>
        <span className="hidden group-open:inline">Hide options</span>
        <span aria-hidden="true" className="transition-transform group-open:rotate-180">▾</span>
      </summary>
      <div className="mt-8">{children}</div>
    </details>
  )
}
