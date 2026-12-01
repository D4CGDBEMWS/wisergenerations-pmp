import Link from 'next/link'
import Image from 'next/image'
import { PROGRAMS } from '@/lib/constants'
import HomeClient from './components/HomeClient'
import ProgramRouter from './components/ProgramRouter'
import InstructorSection from './components/InstructorSection'
import TrustSignals from '@/components/marketing/TrustSignals'
import { classesResumeLabel } from '@/lib/site-config'

const CALENDLY = 'https://calendly.com/space4grace/30min-pod'

const TESTIMONIALS = [
  {
    name: 'Tai Cochran, MA Ed. HD, PMP®',
    role: 'CEO, HER PM | Project Leadership Strategist',
    quote: 'Crystal is the ultimate trainer! She is a wealth of knowledge and wisdom, truly invested to ensure the success of each of her students. Her knowledge, training and mentorship helped me to clear my PMP on the very first try!',
  },
  {
    name: 'Lynn Fleming MBA, PMP, PMI-ACP, PMI-SP',
    role: 'Principal Strategic Program Manager',
    quote: "Knowledgeable with a sincere concern for each of her pupils, she has a unique way of conveying the concepts regardless of their learning method. After attending her course, I gained confidence within the PMI realm. I highly recommend Crystal's services to any organization that desires to improve their PMO.",
  },
  {
    name: 'Erin Sanders, PE, PMP',
    role: 'Chief Operating Officer',
    quote: 'Crystal is a project management professional. Her passion for teaching the project management process creates an engaging and exciting classroom. I would recommend Crystal to any organization or individual seeking project management education or PMP Certification.',
  },
]

// Cohorts roll automatically every 2 months so the schedule never goes stale.
// Pure server-side date math (no user input) — revalidated daily via ISR below.
function getUpcomingCohorts() {
  const fmt = (d: Date) => d.toLocaleString('en-US', { month: 'long', year: 'numeric' })
  const now = new Date()
  // Next cohort opens the month after this one; the following runs two months later.
  const first = new Date(now.getFullYear(), now.getMonth() + 1, 1)
  const second = new Date(now.getFullYear(), now.getMonth() + 3, 1)
  return [
    { name: `${fmt(first)} Cohort`, dates: fmt(first), label: fmt(first), spots: 12, status: 'open', examBy: 'Enrolling now — reserve your seat' },
    { name: `${fmt(second)} Cohort`, dates: fmt(second), label: fmt(second), spots: 20, status: 'open', examBy: 'Planning ahead? Reserve your seat early' },
  ]
}

// The three ways in, cheapest first. The mentor-led price is read from
// PROGRAMS so it cannot drift from the program cards.
const MENTOR_LED_FROM = Math.min(...PROGRAMS.filter((p) => p.price > 0).map((p) => p.price))

function waysToStart(resume: string | null) {
  return [
    {
      step: 'Free',
      title: 'Try It Out',
      desc: 'Answer real practice questions and download the exam game plan. No credit card needed.',
      price: '$0',
      links: [
        { href: '/free-practice', label: 'Try free questions' },
        { href: '/free-guide', label: 'Get the free guide' },
      ],
    },
    {
      step: 'Self-paced',
      title: 'Study on Your Schedule',
      desc: 'The Practice Studio: a 694-question bank, a full-length mock exam, flashcards and a glossary.',
      price: '$49/month · cancel anytime',
      links: [{ href: '/access', label: 'See the Practice Studio' }],
    },
    {
      step: 'Mentor-led',
      title: 'Prepare With Crystal',
      desc: resume
        ? `Live PMP® and CAPM® cohorts with 1:1 mentoring. Classes resume in ${resume}.`
        : 'Live PMP® and CAPM® cohorts with 1:1 mentoring and a personalized study plan.',
      price: `from $${MENTOR_LED_FROM.toLocaleString()}`,
      links: [{ href: '/programs', label: 'Compare programs' }],
    },
  ]
}

// Refresh the rolling cohort schedule (and any date-derived content) once a day.
export const revalidate = 86400

export default function HomePage() {
  const COHORTS = getUpcomingCohorts()
  // Owner ruling 2026-10-29: live classes paused until May 2027 (cohorts.json).
  const resume = classesResumeLabel()
  return (
    <>
      {/* Top announcement banner */}
      <div className="bg-navy text-gold text-center py-2.5 px-4 text-sm font-bold border-b-2 border-gold">
        {resume ? <>🎯 Live PMP® &amp; CAPM® classes resume in {resume}.</> : <>🎯 Mentor-led PMP® &amp; CAPM® prep.</>}{' '}
        <a href={CALENDLY} target="_blank" rel="noopener noreferrer" className="underline hover:no-underline text-white">
          Book a free strategy call →
        </a>
      </div>

      {/* Hero */}
      <section className="bg-navy text-white relative overflow-hidden pb-16 lg:pb-0">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gold" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-20 lg:py-28 relative">
          <div className="flex flex-col-reverse lg:grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
            <div>
              <p className="text-gold text-sm font-bold uppercase tracking-widest mb-4">Enterprise Academy · Wiser Generations Int&apos;l</p>
              <h1 className="text-4xl md:text-5xl lg:text-7xl font-bold leading-tight mb-6">
                Pass Your PMP®<br />
                <span className="text-gold">On the First Try.™</span>
              </h1>
              <p className="text-gray-400 text-base italic mb-6">Preparing you to sit confidently and pass the exam on the first try.</p>
              <p className="text-gray-300 text-lg md:text-xl leading-relaxed mb-6 max-w-2xl">
                PMI-aligned prep that gets working professionals exam-ready with confidence. Live cohorts,
                realistic practice, and 1:1 support from Crystal and team — built around a single goal:
                you pass on your first attempt.
              </p>
              {/* Stat strip — social proof immediately under headline */}
              <div className="flex flex-wrap gap-6 mb-6">
                <div className="flex flex-col">
                  <span className="text-4xl font-bold text-gold leading-none">500+</span>
                  <span className="text-gray-400 text-xs mt-1">Professionals trained</span>
                </div>
                <div className="w-px bg-white/20 hidden sm:block" />
                <div className="flex flex-col">
                  <span className="text-4xl font-bold text-gold leading-none">20+</span>
                  <span className="text-gray-400 text-xs mt-1">Years enterprise PM</span>
                </div>
              </div>
              <div className="bg-white/10 border border-white/20 rounded-xl p-4 mb-8 max-w-xl">
                <p className="text-gray-200 text-sm italic leading-relaxed">
                  "Her knowledge, training and mentorship helped me to clear my PMP on the very first try!"
                </p>
                <p className="text-gold text-xs font-bold mt-2">— Tai Cochran, MA Ed. HD, PMP · CEO, HER PM</p>
              </div>
              {/* Two plain next steps: see the options, or try it free.
                  Each button says where it goes, so nobody clicks "I'm an
                  Individual" and lands in a booking calendar. */}
              <div className="flex flex-wrap gap-4 mb-6">
                <a href="#find-your-path"
                  className="bg-gold text-navy font-bold px-8 py-4 rounded-lg hover:bg-amber-400 transition-colors text-lg">
                  Find My Program →
                </a>
                <Link href="/free-practice"
                  className="border-2 border-gold text-gold font-bold px-8 py-4 rounded-lg hover:bg-white/10 transition-colors text-lg">
                  Try Free Questions
                </Link>
              </div>
              <p className="text-gray-400 text-sm">
                Training a team?{' '}
                <Link href="/corporate" className="text-gold underline hover:no-underline font-semibold">
                  See corporate options →
                </Link>
                {' '}· Have questions?{' '}
                <a href={CALENDLY} target="_blank" rel="noopener noreferrer" className="text-gold underline hover:no-underline font-semibold">
                  Book a free call
                </a>
              </p>
              <div className="flex flex-wrap gap-x-6 gap-y-2 mt-6">
                {['PMI-Aligned', 'PMP® & CAPM® Prep', 'Veterans Welcome', 'Corporate Packages', 'Virtual + Metro Atlanta'].map(t => (
                  <span key={t} className="flex items-center gap-1.5 text-sm text-gray-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-gold inline-block" />{t}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex justify-center order-first lg:order-last">
              <div className="relative">
                <img
                  src="/crystal-glover-stewart.jpg"
                  alt="Crystal Glover Stewart, PMP® — The Project Management Evangelist"
                  className="rounded-2xl shadow-2xl w-full max-w-xs lg:max-w-sm object-cover h-[280px] lg:h-[480px]"
                />
                <div className="absolute -bottom-4 -left-4 bg-gold text-navy font-bold px-4 py-2 rounded-xl text-sm shadow-lg">
                  Crystal Stewart, PMP®
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PROTOTYPE Phase 1A — the router moves here, directly under the hero,
          so the question "who are you?" is asked before the page starts
          answering it. Same component, same content, new position. */}
      <div id="find-your-path" className="scroll-mt-20">
        <ProgramRouter programs={PROGRAMS} />
      </div>

      {/* Trust signals strip */}
      <TrustSignals />

      {/* ── HOW IT WORKS ── */}
      <section className="py-16 bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-12">
            <p className="text-gold-text text-sm font-bold uppercase tracking-widest mb-3">Simple Process</p>
            <h2 className="text-3xl md:text-4xl font-bold text-navy">How It Works</h2>
            <p className="text-gray-500 mt-3 max-w-xl mx-auto">Your path from day one to PMP® certified and job-ready.</p>
          </div>

          {/* PROTOTYPE Phase 1A — the same four-step journey, served as the
              6KB vector rather than the 167KB raster, and stated once as an
              ordered list underneath. The list is what a screen reader, a
              search engine, a text zoom to 400% and a visitor on a failed
              image request all get; the graphic is decoration over the top of
              it, so it is marked as such rather than carrying the meaning in
              an alt attribute nobody can select, translate or search. Labels
              and captions are read straight off the artwork. */}
          <img
            src="/HowWeDoIt_process_light.svg"
            alt=""
            aria-hidden="true"
            className="block w-full max-w-[1100px] h-auto mx-auto rounded-2xl shadow-sm ring-1 ring-gray-100"
          />

          <ol className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { step: 'Learn', sub: 'Mentor-led cohorts' },
              { step: 'Practice', sub: '694-question bank' },
              { step: 'Certified', sub: 'PMP® earned' },
              { step: 'Get Job-Ready', sub: null },
            ].map((s, i) => (
              <li key={s.step} className="flex items-start gap-3 rounded-xl border border-gray-200 p-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy text-white text-sm font-bold">
                  {i + 1}
                </span>
                <span>
                  <span className="block font-bold text-navy">{s.step}</span>
                  {s.sub && <span className="block text-sm text-gray-600">{s.sub}</span>}
                </span>
              </li>
            ))}
          </ol>

          {/* Social proof nudge below steps */}
          <div className="mt-10 bg-navy/5 border border-brand-blue/10 rounded-2xl p-6 text-center">
            <p className="text-navy font-semibold text-lg">
              <span className="text-gold-text font-bold">Pass Guarantee</span> included — we coach you until you pass.
            </p>
            <p className="text-gray-600 leading-relaxed mt-2 max-w-xl mx-auto">
              No extra charge.{' '}
              <Link href="/guarantee" className="text-navy font-semibold underline hover:no-underline">
                See how the guarantee works →
              </Link>
            </p>
            <div className="flex flex-wrap gap-4 justify-center mt-4">
              <a href={CALENDLY} target="_blank" rel="noopener noreferrer"
                className="bg-gold text-navy font-bold px-8 py-3 rounded-lg hover:bg-amber-400 transition-colors">
                Book a Free Strategy Call
              </a>
              <Link href="/free-practice"
                className="border-2 border-brand-blue text-navy font-bold px-8 py-3 rounded-lg hover:bg-navy hover:text-white transition-colors">
                Try Free Practice First
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FREE GUIDE */}
      <section className="py-12 bg-white border-b-4 border-gold">
        <div className="max-w-5xl mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-gold/20 text-gold-text text-xs font-bold uppercase tracking-widest px-3 py-1.5 rounded-full mb-4">
                📥 Free Download — No Credit Card Needed
              </div>
              <h2 className="text-3xl font-bold text-navy mb-3">
                Get the Free Guide:<br/>"Your PMP® Exam Game Plan"
              </h2>
              <p className="text-gray-600 leading-relaxed mb-5">
                A free 9-page guide to the PMP® exam — every domain, question type, and content area —
                so you can plan your prep and choose your path with confidence.
              </p>
              <ul className="space-y-2 mb-6">
                {[
                  'Domain weights: People 42%→33%, Business Env 8%→26%',
                  'New question formats — case sets, graphics, pull-down lists',
                  'AI & Sustainability — what you need to know',
                  'Decision guide: is the PMP® or CAPM® right for you?',
                  'Cohort dates, inclusions & real graduate testimonials',
                ].map(item => (
                  <li key={item} className="flex items-start gap-2 text-sm text-gray-700">
                    <span className="text-gold font-bold mt-0.5">✓</span> {item}
                  </li>
                ))}
              </ul>
              <Link href="/free-guide"
                className="inline-block bg-gold text-navy font-bold px-8 py-4 rounded-xl hover:bg-amber-400 transition-colors text-lg shadow-md">
                Get the Free Guide →
              </Link>
              <p className="text-xs text-gray-500 mt-2">Enter your name & email — instant download. No spam ever.</p>
            </div>
                      <div className="flex justify-center items-center">
            <div className="relative">
              <img
                src="/pmbok-8th-edition.jpg"
                alt="PMBOK Guide 8th Edition — A Guide to the Project Management Body of Knowledge"
                className="rounded-2xl shadow-2xl object-contain w-full max-w-[280px]"
                style={{maxHeight: '400px'}}
              />
              <div className="absolute -bottom-3 -right-3 bg-gold text-navy font-bold px-3 py-1.5 rounded-xl text-xs shadow-lg">
                8th Edition &middot; 2026
              </div>
            </div>
          </div>
          </div>
        </div>
      </section>

      {/* Cohort Countdown — or, while classes are paused, when they come back */}
      {resume ? (
      <section className="py-12 bg-paper border-b border-gray-100">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <p className="text-gold-text text-sm font-bold uppercase tracking-widest mb-2">Cohort Schedule</p>
          <h2 className="text-2xl font-bold text-navy">Live classes resume in {resume}</h2>
          <p className="text-gray-600 mt-2">
            Mentor-led PMP® and CAPM® cohorts are taking a short break. Dates for {resume} will be posted here.
            In the meantime, book a free strategy call to plan your path to the exam.
          </p>
          <a href={CALENDLY} target="_blank" rel="noopener noreferrer"
            className="mt-6 inline-block bg-navy text-white font-bold py-3 px-8 rounded-xl hover:bg-blue-900 transition-colors">
            Book a free strategy call
          </a>
        </div>
      </section>
      ) : (
      <section className="py-12 bg-paper border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-8">
            <p className="text-gold-text text-sm font-bold uppercase tracking-widest mb-2">Act Now</p>
            <h2 className="text-2xl font-bold text-navy">Cohort Schedule — Current &amp; Upcoming</h2>
            <p className="text-gray-600 mt-2">Reserve your seat in an upcoming cohort — spots are limited to keep classes small and mentor-led.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {COHORTS.map((c) => (
              <div key={c.name} className={`rounded-2xl p-6 border-2 ${c.status === 'closed' ? 'border-gray-300 bg-gray-100 opacity-75' : c.status === 'urgent' ? 'border-red-400 bg-red-50' : 'border-gold bg-amber-50'}`}>
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-bold text-navy text-lg">{c.name}</h3>
                    <p className="text-gray-600 text-sm">{c.dates}</p>
                  </div>
                  <span className={`text-xs font-bold px-3 py-1 rounded-full ${c.status === 'closed' ? 'bg-gray-400 text-white' : c.status === 'urgent' ? 'bg-red-500 text-white' : 'bg-gold text-navy'}`}>
                    {c.status === 'closed' ? 'Closed' : c.spots + ' spots left'}
                  </span>
                </div>
                <p className={`text-sm font-bold mb-4 ${c.status === 'closed' ? 'text-gray-500' : c.status === 'urgent' ? 'text-red-600' : 'text-amber-700'}`}>
                  ⚡ {c.examBy}
                </p>
                {c.status === 'closed' ? (
                  <p className="block w-full bg-gray-300 text-gray-500 font-bold py-3 rounded-xl text-center cursor-not-allowed text-sm">
                    ✓ Class Full — Enrollment Closed
                  </p>
                ) : (
                  <Link href="/checkout"
                    className={`block w-full font-bold py-3 rounded-xl text-center transition-colors ${c.status === 'urgent' ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-navy text-white hover:bg-blue-900'}`}>
                    {c.status === 'urgent' ? '🔥 Enroll Now — Only ' + c.spots + ' Spots Left!' : c.status === 'open' ? '🗓 Reserve My Spot — ' + c.label : 'Reserve My Spot'}
                  </Link>
                )}
              </div>
            ))}
          </div>
          <p className="text-center text-xs text-gray-500 mt-4">
            * Spots are limited to maintain cohort quality.
          </p>
        </div>
      </section>
      )}

      {/* Ways to start — free, self-paced, mentor-led. The offers read as
          steps on one path rather than separate pitches, so a visitor can
          pick the level of commitment that suits them today. */}
      <section className="py-16 bg-navy text-white">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-10">
            <p className="text-gold text-sm font-bold uppercase tracking-widest mb-2">Start Where You Are</p>
            <h2 className="text-3xl md:text-4xl font-bold mb-3">Three Ways to Get Ready</h2>
            <p className="text-gray-300 max-w-2xl mx-auto">
              Try it free, study on your own schedule, or prepare with Crystal and a cohort.
              Many students move through all three.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {waysToStart(resume).map((card) => (
              <div key={card.step} className="bg-white/10 rounded-2xl p-7 border border-white/10 flex flex-col">
                <p className="text-xs font-bold uppercase tracking-widest text-gold mb-2">{card.step}</p>
                <h3 className="text-xl font-bold mb-2">{card.title}</h3>
                <p className="text-gray-300 text-sm leading-relaxed mb-4 flex-1">{card.desc}</p>
                <p className="text-white font-semibold mb-4">{card.price}</p>
                <div className="flex flex-col gap-2">
                  {card.links.map((l) => (
                    <Link key={l.href} href={l.href} className="text-gold font-semibold hover:underline">
                      {l.label} →
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials + sticky booking bar */}
      <HomeClient testimonials={TESTIMONIALS} calendly={CALENDLY} />

      {/* Crystal instructor section — progressively disclosed on mobile */}
      <InstructorSection calendly={CALENDLY} />

      {/* Veterans — with photo */}
      <section className="py-16 bg-brand-blue text-white relative overflow-hidden">
        <div className="max-w-6xl mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            <div>
              <div className="text-4xl mb-4">🎖️</div>
              <h2 className="text-3xl font-bold mb-4">Built for Veterans</h2>
              <p className="text-gray-200 text-lg leading-relaxed mb-6">
                You have managed missions under pressure. Now translate that into a PMP® credential.
                Veteran-discounted tuition. Veteran peer cohort.
              </p>
              <div className="flex flex-wrap gap-4">
                <Link href="/veterans" className="bg-gold text-navy font-bold px-8 py-3 rounded-lg hover:bg-amber-400 transition-colors">
                  Veterans Program →
                </Link>
                <a href={CALENDLY} target="_blank" rel="noopener noreferrer"
                  className="border-2 border-white text-white font-bold px-8 py-3 rounded-lg hover:bg-white/10 transition-colors">
                  Book a Free Call
                </a>
              </div>
            </div>
            <div className="flex justify-center md:justify-end">
              <div className="relative w-full max-w-md">
                <Image
                  src="/veterans-classroom.jpg"
                  alt="Military veterans learning project management in a classroom"
                  width={480}
                  height={320}
                  className="rounded-2xl shadow-2xl object-cover w-full"
                />
                <div className="absolute inset-0 rounded-2xl ring-2 ring-gold/40" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-16 bg-gold">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h2 className="text-4xl md:text-5xl font-bold text-navy mb-4">Not Sure Where to Start?</h2>
          <p className="text-navy mb-4 text-lg">
            Book a free 30-minute call with Crystal. Tell her where you are, and she&apos;ll suggest the
            right credential and the right level of support — no pressure to buy.
          </p>
          <div className="bg-brand-blue/10 rounded-xl p-4 mb-6 max-w-lg mx-auto">
            <p className="text-navy text-sm font-bold">
              {resume ? <>🌐 Live classes resume in {resume} — plan your path now</> : <>🌐 {COHORTS[0].label} cohort — enrolling now</>}
            </p>
          </div>
          <div className="flex flex-wrap gap-4 justify-center mb-6">
            <a href={CALENDLY} target="_blank" rel="noopener noreferrer"
              className="bg-brand-blue text-white font-bold px-8 py-4 rounded-lg hover:bg-blue-900 transition-colors text-lg">
              Book a Free Call
            </a>
            <Link href="/programs"
              className="border-2 border-brand-blue text-navy font-bold px-8 py-4 rounded-lg hover:bg-brand-blue hover:text-white transition-colors text-lg">
              Compare Programs
            </Link>
          </div>
          <p className="text-navy text-sm">
            Rather read first?{' '}
            <Link href="/free-guide" className="font-bold underline hover:no-underline">Download the free guide →</Link>
          </p>
        </div>
      </section>
    </>
  )
}
