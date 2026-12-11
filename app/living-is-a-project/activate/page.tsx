import Link from 'next/link'
import { redirect } from 'next/navigation'
import { readLiapAccess } from '@/lib/liap/entitlements'
import { pickQuestion } from '@/lib/liap/book-check'
import { BookCheckForm } from '@/components/liap/BookCheckForm'

export const metadata = {
  title: 'Unlock your assessment | Wiser Generations',
  robots: { index: false, follow: false },
}

// A question is picked per visit, so the page is never cached.
export const dynamic = 'force-dynamic'

// ---------------------------------------------------------------------------
// The instant unlock for a reader who got the book somewhere other than this
// website. Reached from the book's QR page (/liap/book) and from the
// assessment's "not unlocked yet" screen. See lib/liap/book-check.ts.
// ---------------------------------------------------------------------------

export default async function ActivatePage() {
  // Someone who already has access does not need to prove it again.
  const access = await readLiapAccess()
  if (access?.entitled) redirect('/living-is-a-project/assessment')

  const question = pickQuestion()

  return (
    <main className="mx-auto max-w-2xl px-5 py-14 sm:px-8 sm:py-20">
      <p className="text-sm font-bold uppercase tracking-widest text-[#A86F14]">
        Living Is a Project&hellip;Are You Ready?&trade;
      </p>
      <h1 className="mt-3 text-3xl font-bold leading-tight text-navy sm:text-4xl">
        Unlock your assessment
      </h1>
      <p className="mt-4 leading-relaxed text-gray-700">
        Every copy of <em>Living Is a Project&hellip;Are You Ready?&trade;</em> includes the Life
        Project-Ready&trade; Assessment, wherever you got it: a bookstore, online, at an event, or
        as a gift.
      </p>

      {question ? (
        <>
          <p className="mt-3 leading-relaxed text-gray-700">
            Have your book handy. Answer one quick question from it and you&rsquo;re in right away.
          </p>
          <BookCheckForm questionId={question.id} prompt={question.prompt} hint={question.hint} />
        </>
      ) : (
        <div className="mt-8 rounded-xl border border-gray-200 bg-gray-50 p-5">
          <p className="leading-relaxed text-gray-700">
            Instant unlock isn&rsquo;t available at the moment. Send us your details and a person
            will open your access, usually within two business days.
          </p>
          <Link
            href="/living-is-a-project/verify-preorder"
            className="mt-4 inline-flex min-h-[48px] items-center justify-center rounded-xl bg-navy px-6 font-bold text-white transition-colors hover:bg-brand-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          >
            Ask a person to unlock it
          </Link>
        </div>
      )}

      <p className="mt-10 text-sm leading-relaxed text-gray-500">
        Bought from Wiser Generations?{' '}
        <Link href="/living-is-a-project/access" className="font-semibold text-navy underline">
          Sign in with the email you used
        </Link>
        .
        {question && (
          <>
            {' '}Can&rsquo;t answer the question, or don&rsquo;t have your book with you?{' '}
            <Link href="/living-is-a-project/verify-preorder" className="font-semibold text-navy underline">
              Ask a person instead
            </Link>
            .
          </>
        )}
      </p>
    </main>
  )
}
