import type { Metadata } from 'next'
import Link from 'next/link'
import TrustSignals from '@/components/marketing/TrustSignals'
import Faq from '@/components/marketing/Faq'
import { PMP_TIERS, checkoutIdForTier } from '@/lib/constants'
import { ClassesResumeNotice } from '@/components/marketing/ClassesResumeNotice'
import { RevealOffers } from '@/components/marketing/RevealOffers'

export const metadata: Metadata = {
  title: "PMP® Certification Prep — Wiser Generations Int'l",
  description:
    'Earn your PMP® credential with instructor-led training built for working professionals. PMI-aligned curriculum, exam prep, and ongoing coaching.',
}

const OUTCOMES = [
  { stat: '35', label: 'PMI contact hours included — no extra cost' },
  { stat: '12 wks', label: 'Average time from enrollment to exam-ready' },
  { stat: '100%', label: 'PMI Exam Content Outline (ECO) aligned' },
]

const PMP_FAQ = [
  {
    q: 'Am I eligible to sit for the PMP® exam?',
    a: 'PMI® requires a 4-year degree plus 36 months of project leadership experience and 35 contact hours of project management education — OR a high school diploma plus 60 months of leadership experience and 35 contact hours. Our PMP® programs include the 35 contact hours and we walk you through the application process.',
  },
  {
    q: 'How long does it take to prepare for the PMP® exam?',
    a: 'Most of our students go from enrollment to exam-ready in about 12 weeks, studying 8–12 hours per week. We build a personalized study plan with you during onboarding.',
  },
  {
    q: "What happens if I don't pass on the first try?",
    a: 'PMP® Professional and Executive tier students are covered by our pass guarantee — restudy free if needed. We schedule a debrief with Crystal to identify weak areas and build a focused re-test plan.',
  },
  {
    q: 'Is your curriculum aligned to the 2026 PMP® exam changes?',
    a: 'Yes. Our curriculum is built directly from the current PMI Exam Content Outline. See our free PMP® Exam Changes 2026 guide for details.',
  },
  {
    q: 'Can I pay in installments or does my employer reimburse?',
    a: 'Yes to both. We offer payment plans and we provide a tuition justification letter and itemized invoice you can submit to your employer for L&D reimbursement.',
  },
  {
    q: "What's the difference between PMP® and CAPM®?",
    a: "PMP® is for experienced project managers (3–5+ years of leadership experience required). CAPM® is the entry-level credential — no PM experience required. If you're new to PM, start with CAPM®. If you have experience, go straight to PMP®.",
  },
] as const

type Tier = {
  id: string
  name: string
  price: number
  badge: string
  highlight: boolean
  description: string
  features: readonly string[]
}

export default function PMPPage() {
  return (
    <div>
      <ClassesResumeNotice />
      {/* Hero */}
      <section className="bg-navy text-white py-20 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gold" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <p className="text-gold text-sm font-bold uppercase tracking-widest mb-3">PMP® Certification Prep</p>
              <h1 className="text-4xl md:text-5xl font-bold mb-6 leading-tight">
                Earn Your PMP®.
                <br />
                <span className="text-gold">Lead With Credentials.</span>
              </h1>
              <p className="text-xl text-gray-300 max-w-2xl mb-8">
                Instructor-led PMP® training designed for working professionals ready to make their experience
                official. PMI-aligned. Exam-focused. Delivered by Crystal Stewart, PMP®.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <a
                  href="#pricing"
                  className="bg-gold text-navy font-bold py-4 px-8 rounded-xl text-center hover:bg-yellow-400 transition-colors"
                >
                  See Options &amp; Pricing
                </a>
                <Link
                  href="/free-practice"
                  className="border-2 border-white text-white font-bold py-4 px-8 rounded-xl text-center hover:bg-white hover:text-navy transition-colors"
                >
                  Try Free Questions
                </Link>
              </div>
            </div>
            <div className="hidden lg:flex justify-center">
              <img
                src="/pexels-rdne-7092460.jpg"
                alt="Project management professionals collaborating"
                className="rounded-2xl shadow-2xl w-full max-w-md object-cover h-[480px]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Trust signals strip */}
      <TrustSignals />

      {/* Outcomes Bar */}
      <section className="bg-gold py-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
            {OUTCOMES.map((o) => (
              <div key={o.stat}>
                <p className="text-3xl font-bold text-navy">{o.stat}</p>
                <p className="text-navy text-sm mt-1 leading-snug">{o.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Tiers */}
      <section id="pricing" className="py-16 bg-white scroll-mt-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-navy mb-3">Choose Your Path to PMP®</h2>
            <p className="text-gray-600 text-lg max-w-2xl mx-auto">
              Every tier is built on PMI standards and delivered by Crystal Stewart, PMP®. Pick the level of support
              that fits your goals.
            </p>
          </div>
          <div className="text-center">
            <RevealOffers label="See PMP® options & pricing">
              <div className="text-left">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
                  {(PMP_TIERS as unknown as Tier[]).map((tier) => (
                    <div
                      key={tier.id}
                      className={`relative rounded-2xl border-2 p-8 flex flex-col ${
                        tier.highlight
                          ? 'border-gold bg-navy text-white shadow-xl scale-[1.02]'
                          : 'border-gold bg-white'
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
                      <h3 className={`text-xl font-bold mb-1 ${tier.highlight ? 'text-white' : 'text-navy'}`}>
                        {tier.name}
                      </h3>
                      <p className={`text-3xl font-bold mb-1 ${tier.highlight ? 'text-gold' : 'text-navy'}`}>
                        ${tier.price.toLocaleString()}
                      </p>
                      <p className={`text-sm mb-4 ${tier.highlight ? 'text-gray-300' : 'text-gray-500'}`}>
                        one-time investment
                      </p>
                      <p
                        className={`text-sm leading-relaxed mb-5 ${tier.highlight ? 'text-gray-200' : 'text-gray-600'}`}
                      >
                        {tier.description}
                      </p>
                      <ul className="space-y-2 mb-6 flex-1">
                        {tier.features.map((f) => (
                          <li
                            key={f}
                            className={`flex items-start gap-2 text-sm ${tier.highlight ? 'text-gray-200' : 'text-gray-600'}`}
                          >
                            <span className="text-gold mt-0.5 flex-shrink-0">&#10003;</span>
                            {f}
                          </li>
                        ))}
                      </ul>
                      <Link
                        href={`/checkout?program=${checkoutIdForTier(tier.id) ?? ''}`}
                        className={`block w-full font-bold py-3 rounded-xl text-center transition-colors ${
                          tier.highlight
                            ? 'bg-gold text-navy hover:bg-amber-400'
                            : 'bg-navy text-white hover:bg-blue-900'
                        }`}
                      >
                        Choose {tier.name.replace(/^PMP® /, '')}
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            </RevealOffers>
          </div>
        </div>
      </section>

      {/* Why Wiser Generations */}
      <section className="py-16 bg-paper">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-navy mb-4">Why Wiser Generations Int&apos;l?</h2>
          <p className="text-gray-600 text-lg max-w-2xl mx-auto mb-10">
            We don&apos;t just teach you to pass an exam — we help you become the kind of project leader organizations
            trust with their most important work.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                title: 'PMI-Aligned Curriculum',
                desc: 'Every lesson maps directly to the PMI Exam Content Outline so there are no surprises on exam day.',
              },
              {
                title: 'Expert Instruction',
                desc: 'Learn from Crystal Stewart, PMP® — a practitioner who has managed real projects and passed the real exam.',
              },
              {
                title: 'Built for Experience',
                desc: 'Our programs honor what you already know and help you frame your experience in the language PMI values.',
              },
            ].map((item) => (
              <div key={item.title} className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
                <h3 className="text-lg font-bold text-navy mb-2">{item.title}</h3>
                <p className="text-gray-600 text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <Faq items={PMP_FAQ} heading="PMP® Prep FAQ" />

      {/* CTA */}
      <section className="bg-brand-blue text-white py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to Make It Official?</h2>
          <p className="text-gray-200 text-lg mb-8">
            Your experience is already there. Let&apos;s give it the credential it deserves.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="#pricing"
              className="bg-gold text-navy font-bold py-4 px-10 rounded-xl text-center hover:bg-yellow-400 transition-colors"
            >
              Choose Your Option
            </a>
            <Link
              href="/contact"
              className="border-2 border-white text-white font-bold py-4 px-10 rounded-xl text-center hover:bg-white hover:text-navy transition-colors"
            >
              Ask a Question
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
