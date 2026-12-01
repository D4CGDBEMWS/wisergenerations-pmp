import type { Metadata } from 'next'
import Link from 'next/link'
import { PMP_TIERS, CAPM_TIERS, PROGRAMS, checkoutIdForTier } from '@/lib/constants'
import { ClassesResumeNotice } from '@/components/marketing/ClassesResumeNotice'
import { classesResumeLabel } from '@/lib/site-config'
import { RevealOffers } from '@/components/marketing/RevealOffers'

export const metadata: Metadata = {
  title: 'Programs — PMP®, CAPM®, Corporate & Veterans',
  description:
    "PMP® prep, CAPM® career launcher, corporate team training, and veterans PM pathway. Find your certification program at Wiser Generations Int'l.",
}

const CALENDLY = 'https://calendly.com/space4grace/30min-pod'

type Tier = {
  id: string
  name: string
  price: number
  badge: string
  highlight: boolean
  description: string
  features: readonly string[]
}

const VETERANS_PRICE = PROGRAMS.find((p) => p.id === 'veterans')?.price ?? 0

// "Which one is for me?" — answered in the visitor's words before any price
// is shown, so the tier cards below read as the detail of a choice already
// made rather than a wall of options.
const PATHS = [
  {
    href: '#pmp',
    question: 'I already lead projects',
    answer: 'PMP® Certification Prep',
    note: '3+ years leading projects',
  },
  {
    href: '#capm',
    question: 'I’m new to project management',
    answer: 'CAPM® Career Launcher',
    note: 'No PM experience needed',
  },
  {
    href: '#veterans',
    question: 'I served in the military',
    answer: 'Veterans PM Pathway',
    note: 'PMP® or CAPM®, your choice',
  },
  {
    href: '#corporate',
    question: 'I’m training a team',
    answer: 'Corporate PM Training',
    note: 'Teams of 5 or more',
  },
  {
    href: '#self-paced',
    question: 'I want to study on my own',
    answer: 'Practice Studio',
    note: 'Monthly, cancel anytime',
  },
] as const

function TierCard({ tier, accentColor }: { tier: Tier; accentColor: string }) {
  return (
    <div
      className={`relative rounded-2xl border-2 p-8 flex flex-col ${
        tier.highlight ? 'border-gold bg-navy text-white shadow-xl md:scale-[1.02]' : `${accentColor} bg-white`
      }`}
    >
      {tier.badge ? (
        <span
          className={`absolute top-4 right-4 text-xs font-bold px-3 py-1 rounded-full ${
            tier.highlight ? 'bg-gold text-navy' : 'bg-navy text-white'
          }`}
        >
          {tier.badge}
        </span>
      ) : null}
      <h3 className={`text-xl font-bold mb-1 pr-24 ${tier.highlight ? 'text-white' : 'text-navy'}`}>{tier.name}</h3>
      <p className={`text-3xl font-bold mb-1 ${tier.highlight ? 'text-gold' : 'text-navy'}`}>
        ${tier.price.toLocaleString()}
      </p>
      <p className={`text-sm mb-4 ${tier.highlight ? 'text-gray-300' : 'text-gray-500'}`}>one-time tuition</p>
      <p className={`text-sm leading-relaxed mb-5 ${tier.highlight ? 'text-gray-200' : 'text-gray-600'}`}>
        {tier.description}
      </p>
      <ul className="space-y-2 mb-6 flex-1">
        {tier.features.map((f) => (
          <li
            key={f}
            className={`flex items-start gap-2 text-sm ${tier.highlight ? 'text-gray-200' : 'text-gray-600'}`}
          >
            <span className="text-gold mt-0.5 flex-shrink-0" aria-hidden="true">
              &#10003;
            </span>
            {f}
          </li>
        ))}
      </ul>
      <Link
        href={`/checkout?program=${checkoutIdForTier(tier.id) ?? ''}`}
        className={`block w-full font-bold py-3 rounded-xl text-center transition-colors ${
          tier.highlight ? 'bg-gold text-navy hover:bg-amber-400' : 'bg-navy text-white hover:bg-blue-900'
        }`}
      >
        Choose {tier.name.replace(/^(PMP|CAPM)® /, '')}
      </Link>
    </div>
  )
}

function SectionHeading({
  id,
  title,
  audience,
  children,
}: {
  id: string
  title: string
  audience: string
  children: React.ReactNode
}) {
  return (
    <div className="mb-8">
      <h2 id={id} className="text-2xl font-bold text-navy mb-1 scroll-mt-24">
        {title}
      </h2>
      <p className="text-gold-text font-medium text-sm">{audience}</p>
      <p className="text-gray-600 mt-2 max-w-2xl">{children}</p>
    </div>
  )
}

function Checklist({ items }: { items: readonly string[] }) {
  return (
    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      {items.map((f) => (
        <li key={f} className="flex items-center gap-2 text-sm text-gray-600">
          <span className="text-gold flex-shrink-0" aria-hidden="true">
            &#10003;
          </span>
          {f}
        </li>
      ))}
    </ul>
  )
}

export default function ProgramsPage() {
  const resume = classesResumeLabel()
  return (
    <>
      <ClassesResumeNotice />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-10">
          <p className="text-gold-text text-sm font-bold uppercase tracking-widest mb-2">All Programs</p>
          <h1 className="text-4xl font-bold text-navy mb-4">Find Your Pathway</h1>
          <p className="text-gray-600 text-lg max-w-2xl mx-auto">
            Every program is built on PMI standards and taught by Crystal Stewart, PMP®. Start with the line that
            sounds most like you.
          </p>
        </div>

        {/* Which one is for me? */}
        <nav aria-label="Which program is for me" className="mb-16">
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {PATHS.map((p) => (
              <li key={p.href}>
                <a
                  href={p.href}
                  className="flex h-full flex-col rounded-xl border-2 border-gray-200 bg-white p-4 hover:border-gold hover:shadow-md transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                >
                  <span className="text-sm text-gray-600">&ldquo;{p.question}&rdquo;</span>
                  <span className="mt-2 font-bold text-navy">{p.answer} →</span>
                  <span className="mt-1 text-xs text-gray-500">{p.note}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {resume && (
          <div className="mb-12 rounded-2xl border border-gold/50 bg-amber-50 p-5 text-center text-navy">
            <p className="font-semibold">Live classes resume in {resume}.</p>
            <p className="text-sm text-gray-700 mt-1">
              Want to start now? The{' '}
              <a href="#self-paced" className="font-semibold underline hover:no-underline">
                Practice Studio
              </a>{' '}
              is open today, or{' '}
              <a
                href={CALENDLY}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold underline hover:no-underline"
              >
                book a free call
              </a>{' '}
              to plan your timeline.
            </p>
          </div>
        )}

        {/* PMP® */}
        <section className="mb-16" aria-labelledby="pmp">
          <SectionHeading
            id="pmp"
            title="PMP® Certification Prep"
            audience="For working professionals with project leadership experience"
          >
            A structured, mentor-led program that prepares you to pass the PMP® exam and move your career forward.
            Every tier includes the PMI education hours you need to apply. Pick the level of support that fits you.{' '}
            <Link href="/pmp" className="text-navy font-semibold underline hover:no-underline">
              More about PMP® prep →
            </Link>
          </SectionHeading>
          <RevealOffers label="See PMP® options & pricing">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
              {(PMP_TIERS as unknown as Tier[]).map((tier) => (
                <TierCard key={tier.id} tier={tier} accentColor="border-gold" />
              ))}
            </div>
          </RevealOffers>
        </section>

        {/* CAPM® */}
        <section className="mb-16" aria-labelledby="capm">
          <SectionHeading
            id="capm"
            title="CAPM® Career Launcher"
            audience="For career changers and people new to project management"
          >
            Earn your CAPM® and build the foundation that gets you hired — and taken seriously — in your new field. No
            project management experience required.{' '}
            <Link href="/capm" className="text-navy font-semibold underline hover:no-underline">
              More about CAPM® →
            </Link>
          </SectionHeading>
          <RevealOffers label="See CAPM® options & pricing">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl items-start">
              {(CAPM_TIERS as unknown as Tier[]).map((tier) => (
                <TierCard key={tier.id} tier={tier} accentColor="border-teal" />
              ))}
            </div>
          </RevealOffers>
        </section>

        {/* Veterans */}
        <section className="mb-16" aria-labelledby="veterans">
          <div className="border-2 border-green-600 rounded-2xl p-8 md:p-10">
            <SectionHeading
              id="veterans"
              title="Veterans PM Pathway"
              audience="For military veterans moving into civilian careers"
            >
              You already lead projects under pressure. Turn that experience into the credential employers recognize,
              with a program structured for the way veterans learn and lead.
            </SectionHeading>
            <RevealOffers label="See what veterans get & pricing">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="md:col-span-2">
                  <Checklist
                    items={[
                      'Military-to-PM skills translation guide',
                      'PMP® or CAPM® prep (your choice)',
                      'Veteran peer cohort',
                      'Employer introduction program',
                      'Veteran discount applied',
                    ]}
                  />
                </div>
                <div className="flex flex-col justify-between">
                  <div className="bg-light-navy rounded-xl p-6 text-center mb-4">
                    <p className="text-xs font-bold text-gold-text uppercase tracking-wider mb-2">
                      Veteran Discount Applied
                    </p>
                    <p className="text-3xl font-bold text-navy">From ${VETERANS_PRICE.toLocaleString()}</p>
                    <p className="text-gray-500 text-sm">Professional tier with veteran discount</p>
                  </div>
                  <div className="space-y-3">
                    <Link
                      href="/checkout?program=veterans-pathway"
                      className="block w-full bg-navy text-white font-bold py-3 rounded-xl text-center hover:bg-blue-900 transition-colors"
                    >
                      Start My Pathway
                    </Link>
                    <Link
                      href="/veterans"
                      className="block w-full border-2 border-gold text-navy font-bold py-3 rounded-xl text-center hover:bg-amber-50 transition-colors"
                    >
                      How It Works for Veterans
                    </Link>
                  </div>
                </div>
              </div>
            </RevealOffers>
          </div>
        </section>

        {/* Corporate */}
        <section className="mb-16" aria-labelledby="corporate">
          <div className="border-2 border-brand-blue rounded-2xl p-8 md:p-10">
            <SectionHeading id="corporate" title="Corporate PM Training" audience="For teams and organizations">
              Custom PM training for your team, delivered virtually or on-site in Metro Atlanta. Aligned with PMI
              standards and tailored to your industry, your projects and your language.
            </SectionHeading>
            <RevealOffers label="See what’s included">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="md:col-span-2">
                  <Checklist
                    items={[
                      'Customized curriculum',
                      'On-site or virtual delivery',
                      'Team cohort format',
                      'PMI education hours documentation',
                      'Executive briefings available',
                      'Volume pricing for 5+ employees',
                    ]}
                  />
                </div>
                <div className="flex flex-col justify-between">
                  <div className="bg-light-navy rounded-xl p-6 text-center mb-4">
                    <p className="text-xs font-bold text-gold-text uppercase tracking-wider mb-2">Custom Pricing</p>
                    <p className="text-xl font-bold text-navy">Quoted for Your Team</p>
                    <p className="text-gray-500 text-sm">Teams of 5 or more</p>
                  </div>
                  <div className="space-y-3">
                    <a
                      href={CALENDLY}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block w-full bg-navy text-white font-bold py-3 rounded-xl text-center hover:bg-blue-900 transition-colors"
                    >
                      Book a Discovery Call
                    </a>
                    <Link
                      href="/corporate"
                      className="block w-full border-2 border-gold text-navy font-bold py-3 rounded-xl text-center hover:bg-amber-50 transition-colors"
                    >
                      See Corporate Options
                    </Link>
                  </div>
                </div>
              </div>
            </RevealOffers>
          </div>
        </section>

        {/* Self-paced */}
        <section className="mb-16" aria-labelledby="self-paced">
          <div className="border-2 border-gray-200 rounded-2xl p-8 md:p-10 bg-paper">
            <SectionHeading
              id="self-paced"
              title="Practice Studio — Self-Paced"
              audience="For anyone who wants to study on their own schedule"
            >
              Practice for the PMP® exam whenever it suits you. Use it on its own, or alongside a mentor-led program
              for extra practice before exam day.
            </SectionHeading>
            <RevealOffers label="See what’s included & pricing">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="md:col-span-2">
                  <Checklist
                    items={[
                      '694-question practice bank',
                      'Full-length mock exam',
                      'ITTO flashcards',
                      'PMBOK® glossary',
                    ]}
                  />
                </div>
                <div className="flex flex-col justify-between">
                  <div className="bg-white rounded-xl p-6 text-center mb-4 border border-gray-200">
                    <p className="text-xs font-bold text-gold-text uppercase tracking-wider mb-2">Study Access</p>
                    <p className="text-3xl font-bold text-navy">
                      $49<span className="text-base font-medium text-gray-500">/month</span>
                    </p>
                    <p className="text-gray-500 text-sm">Cancel anytime</p>
                  </div>
                  <div className="space-y-3">
                    <Link
                      href="/access"
                      className="block w-full bg-navy text-white font-bold py-3 rounded-xl text-center hover:bg-blue-900 transition-colors"
                    >
                      See the Practice Studio
                    </Link>
                    <Link
                      href="/free-practice"
                      className="block w-full border-2 border-gold text-navy font-bold py-3 rounded-xl text-center hover:bg-amber-50 transition-colors"
                    >
                      Try Free Questions First
                    </Link>
                  </div>
                </div>
              </div>
            </RevealOffers>
          </div>
        </section>

        <div className="mt-8 bg-navy rounded-2xl p-8 text-white text-center">
          <h2 className="text-2xl font-bold mb-3">Still deciding?</h2>
          <p className="text-gray-300 mb-6">
            Book a free 30-minute call. Tell Crystal where you are, and she&apos;ll point you to the right path — no
            pressure to buy.
          </p>
          <a
            href={CALENDLY}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-gold text-navy font-bold px-8 py-3 rounded-lg hover:bg-amber-400 transition-colors inline-block"
          >
            Book a Free Call
          </a>
          <p className="mt-4 text-sm text-gray-300">
            Rather read first?{' '}
            <Link href="/free-guide" className="text-gold underline hover:text-amber-400">
              Get the free PMP® exam guide →
            </Link>
          </p>
        </div>
      </div>
    </>
  )
}
