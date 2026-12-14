import { notFound } from 'next/navigation'
import { BookClaimsReview } from '@/components/liap/BookClaimsReview'
import { isEnabled } from '@/lib/flags'
import { ownerKeyValid } from '@/lib/liap/workshop-service'
import { listClaims, RETAILER_LABELS } from '@/lib/liap/book-claims'

// Owner's private page: approve or decline readers who sent an order number
// instead of the page-12 code. Opened only with ?key=<WORKSHOP_ADMIN_KEY>, the
// same private key as the Workshop replays page; anyone else gets not-found.

export const dynamic = 'force-dynamic'
export const metadata = { robots: { index: false, follow: false }, title: 'Book claims' }

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' })

export default async function BookClaims({ searchParams }: { searchParams: Promise<{ key?: string }> }) {
  if (!isEnabled('LIAP')) notFound()
  const { key } = await searchParams
  if (!ownerKeyValid(key)) notFound()

  const { waiting, decided } = await listClaims()
  const rows = waiting.map((c) => ({
    id: c.id,
    who: c.name || 'No name given',
    email: c.email,
    where: RETAILER_LABELS[c.retailer] ?? c.retailer,
    orderRef: c.orderRef,
    submitted: when(c.submittedAt),
  }))

  return (
    <main className="mx-auto max-w-3xl bg-white px-4 py-10 text-[#1E2F55] sm:px-6">
      <h1 className="text-2xl font-semibold text-[#001B3A]">Book claims</h1>
      <p className="mt-2 text-sm leading-relaxed">
        Readers who bought the book elsewhere and didn&rsquo;t have the page-12 code. Check the order
        looks real, then approve. Approving unlocks their Assessment and emails them a link to start.
        Declining emails them kindly, asking for a receipt or the book code.
      </p>

      <h2 className="mt-8 text-lg font-semibold text-[#001B3A]">Waiting ({rows.length})</h2>
      <div className="mt-4">
        <BookClaimsReview ownerKey={key as string} claims={rows} />
      </div>

      {decided.length > 0 && (
        <>
          <h2 className="mt-10 text-lg font-semibold text-[#001B3A]">Recently decided</h2>
          <ul className="mt-3 divide-y divide-[#EADFC8] text-sm">
            {decided.map((c) => (
              <li key={c.id} className="py-2">
                {c.name || c.email} &middot; {RETAILER_LABELS[c.retailer] ?? c.retailer} {c.orderRef} &middot;{' '}
                <strong>{c.status === 'approved' ? 'Approved' : 'Declined'}</strong>
                {c.reviewedAt ? ` ${when(c.reviewedAt)}` : ''}
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  )
}
