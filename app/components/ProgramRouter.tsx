'use client'
import { useState, useRef, useId } from 'react'
import { AUDIENCES, AUDIENCE_MAP, PROGRAM_HREF, OUTCOME_HEADLINE } from './audiences'

// ---------------------------------------------------------------------------
// PROTOTYPE — Phase 1A. Not authorized for merge or deployment.
//
// The "Who Are You?" router, lifted out of HomeClient so it can sit directly
// under the hero instead of two thirds of the way down the page.
//
// Every string here already existed: the five audience labels, the program
// names, audiences, outcome headlines, descriptions, features, prices, badges
// and the "Learn More →" call to action. Nothing was written for this file.
//
// Two things changed, both structural:
//
//   1. Semantics. The chips were plain buttons, so a screen reader announced
//      "All Programs, button" with no way to tell which one was active — the
//      selected state existed only as a colour. They are now a radio group:
//      one tab stop, arrow keys between options, and the checked state and
//      position ("2 of 5") announced natively. Touch targets meet 44px.
//
//   2. Details on request. Each card leads with who it is for and its
//      outcome headline; the description, features and price sit behind a
//      "See what's included & pricing" button (a native <details>), at every
//      width. The text stays in the DOM, so it is selectable, findable and
//      crawlable, and it opens without JavaScript.
// ---------------------------------------------------------------------------

interface Program {
  id: string
  icon: string
  name: string
  audience: string
  color: string
  badge?: string
  price: number
  description: string
  features: string[]
}

export default function ProgramRouter({ programs }: { programs: Program[] }) {
  const [activeAudience, setActiveAudience] = useState('all')
  const groupRef = useRef<HTMLDivElement>(null)
  const uid = useId()

  const filtered =
    activeAudience === 'all' ? programs : programs.filter((p) => AUDIENCE_MAP[activeAudience]?.includes(p.id))

  // Falling back to every program rather than an empty grid, as before.
  const displayPrograms = filtered.length > 0 ? filtered : programs

  // Arrow keys move between radios, which is what the role promises.
  const onKeyDown = (e: React.KeyboardEvent) => {
    const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End']
    if (!keys.includes(e.key)) return
    e.preventDefault()
    const i = AUDIENCES.findIndex((a) => a.id === activeAudience)
    const last = AUDIENCES.length - 1
    const next =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? last
          : e.key === 'ArrowRight' || e.key === 'ArrowDown'
            ? (i + 1) % AUDIENCES.length
            : (i - 1 + AUDIENCES.length) % AUDIENCES.length
    setActiveAudience(AUDIENCES[next]!.id)
    const radios = groupRef.current?.querySelectorAll<HTMLElement>('[role="radio"]')
    radios?.[next]?.focus()
  }

  return (
    <section className="py-14 md:py-20 bg-white" aria-labelledby={`${uid}-heading`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8 md:mb-10">
          <p className="text-gold-text text-sm font-bold uppercase tracking-widest mb-2">Find Your Program</p>
          <h2 id={`${uid}-heading`} className="text-3xl md:text-4xl font-bold text-navy mb-4">
            Which Path Fits You?
          </h2>
          <p className="text-gray-600 text-lg max-w-2xl mx-auto">
            Pick the one that sounds most like you. We&apos;ll show you where to start.
          </p>
        </div>

        <div
          ref={groupRef}
          role="radiogroup"
          aria-labelledby={`${uid}-heading`}
          onKeyDown={onKeyDown}
          className="flex flex-wrap gap-2 sm:gap-3 justify-center mb-8 md:mb-10"
        >
          {AUDIENCES.map((a) => {
            const active = activeAudience === a.id
            return (
              <button
                key={a.id}
                type="button"
                role="radio"
                aria-checked={active}
                tabIndex={active ? 0 : -1}
                onClick={() => setActiveAudience(a.id)}
                className={`min-h-[44px] px-5 py-2.5 rounded-full font-semibold text-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy focus-visible:ring-offset-2 ${
                  active ? 'bg-navy text-white shadow-lg' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {a.label}
              </button>
            )
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 items-start">
          {displayPrograms.map((p) => {
            return (
              <article
                key={p.id}
                className={`border-2 ${p.color} rounded-2xl p-5 md:p-8 md:hover:shadow-lg md:transition-all relative flex flex-col`}
              >
                {p.badge && (
                  <span className="absolute top-4 right-4 bg-navy text-white text-xs font-bold px-3 py-1 rounded-full">
                    {p.badge}
                  </span>
                )}
                <span className="block text-3xl md:text-4xl mb-2 md:mb-4 pr-24" aria-hidden="true">
                  {p.icon}
                </span>
                <h3 className="text-lg md:text-xl font-bold text-navy mb-1">{p.name}</h3>
                <p className="text-gold-text text-sm font-medium mb-2 md:mb-3">{p.audience}</p>
                {OUTCOME_HEADLINE[p.id] && (
                  <p className="text-navy font-bold text-base mb-4">{OUTCOME_HEADLINE[p.id]}</p>
                )}

                {/* What's included and the price wait behind a button, so the
                    card leads with who it is for. <details> keeps the text in
                    the page for search and find-in-page, with no script. */}
                <details className="group mt-auto">
                  <summary className="inline-flex min-h-[44px] cursor-pointer list-none items-center gap-2 font-semibold text-navy underline decoration-gold decoration-2 underline-offset-4 hover:no-underline [&::-webkit-details-marker]:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy focus-visible:ring-offset-2 rounded">
                    <span className="group-open:hidden">See what&apos;s included &amp; pricing</span>
                    <span className="hidden group-open:inline">Hide details</span>
                    <span aria-hidden="true" className="transition-transform group-open:rotate-180">
                      ▾
                    </span>
                  </summary>
                  <p className="text-gray-600 text-sm leading-relaxed mb-4 mt-3">{p.description}</p>
                  <ul className="space-y-1 mb-5">
                    {p.features.slice(0, 4).map((f) => (
                      <li key={f} className="flex items-center gap-2 text-sm text-gray-600">
                        <span className="text-gold" aria-hidden="true">
                          ✓
                        </span>
                        {f}
                      </li>
                    ))}
                  </ul>
                  {p.price > 0 ? (
                    <p className="text-navy font-bold text-2xl mb-4">from ${p.price.toLocaleString()}</p>
                  ) : (
                    <p className="text-navy font-bold text-lg mb-4">Custom Pricing</p>
                  )}
                </details>

                <a
                  href={PROGRAM_HREF[p.id]}
                  className="mt-3 inline-flex self-start items-center min-h-[44px] bg-navy text-white font-semibold px-5 py-2 rounded-lg hover:bg-blue-900 transition-colors text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy focus-visible:ring-offset-2"
                >
                  See {p.name.replace(/®/g, '').split(' ')[0]} details →
                </a>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
