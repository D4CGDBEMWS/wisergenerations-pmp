import Link from 'next/link'
import { isEnabled } from '@/lib/flags'
import { BookCodeForm } from '@/components/liap/BookCodeForm'
import { BookSoftLanding } from '@/components/liap/BookSoftLanding'

export const metadata = {
  title: 'Enter Your Book Code | Wiser Generations',
  robots: { index: false, follow: false },
  keywords: [],
  openGraph: { images: [] },
}

export const dynamic = 'force-dynamic'

// ---------------------------------------------------------------------------
// /liap/book/code — Lane C, the code printed on page 12. Owner ruling,
// 14 December 2026. Outside the FEATURE_LIAP tree like /liap/book, and gated
// the same way: never a 404 for a reader holding the book.
// ---------------------------------------------------------------------------

export default function BookCodePage() {
  if (!isEnabled('LIAP') || !isEnabled('LIAP_BOOK_ACTIVATION')) {
    return <BookSoftLanding />
  }

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-lg flex-col justify-center px-5 py-14 sm:py-20">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-gold">
        Living Is a Project&hellip;Are You Ready?&trade;
      </p>
      <h1 className="mt-3 text-3xl font-bold leading-tight text-navy sm:text-4xl">
        Enter your book code
      </h1>
      <p className="mt-4 leading-relaxed text-gray-700">
        Your copy includes the Life Project-Ready&trade; Assessment. Enter the code printed on page
        12 and your email, and it opens right away.
      </p>

      <BookCodeForm />

      <p className="mt-8 text-sm leading-relaxed text-gray-500">
        Don&rsquo;t have the book with you, or bought the ebook?{' '}
        <Link
          href="/living-is-a-project/verify-preorder"
          className="font-semibold text-gold underline underline-offset-4"
        >
          Use your order number instead
        </Link>
        .
      </p>
    </main>
  )
}
