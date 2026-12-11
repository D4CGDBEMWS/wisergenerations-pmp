import {
  findVerification,
  isReviewAction,
  retailerLabel,
  verifyReviewSignature,
} from '@/lib/liap/preorder-review'

export const metadata = {
  title: 'Review access request | Wiser Generations',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

// ---------------------------------------------------------------------------
// The page the owner's Approve / Reject email links open. It changes nothing
// by itself: a mail scanner that opens the link sees a page and a button. The
// change happens on the button's POST. See lib/liap/preorder-review.ts.
// ---------------------------------------------------------------------------

function Shell({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto max-w-xl px-5 py-14 sm:px-8 sm:py-20">{children}</main>
}

export default async function ReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; action?: string; sig?: string; done?: string }>
}) {
  const { id = '', action, sig = '', done } = await searchParams

  if (!isReviewAction(action) || !verifyReviewSignature(id, action, sig)) {
    return (
      <Shell>
        <h1 className="text-2xl font-bold text-navy">This link isn&rsquo;t valid</h1>
        <p className="mt-3 text-gray-600">
          Open the Approve or Reject button from the original email again. If it still doesn&rsquo;t
          work, the request can be reviewed another way. Ask your developer.
        </p>
      </Shell>
    )
  }

  if (done) {
    const message =
      done === 'approved'
        ? 'Approved. The reader can now take the assessment, and we’ve emailed them a sign-in link.'
        : done === 'rejected'
          ? 'Rejected. Nothing was unlocked, and the reader was not emailed.'
          : 'This request had already been reviewed, so nothing changed.'
    return (
      <Shell>
        <h1 className="text-2xl font-bold text-navy">Done</h1>
        <p role="status" className="mt-3 rounded-lg bg-emerald-50 p-4 text-emerald-900">
          {message}
        </p>
      </Shell>
    )
  }

  const claim = await findVerification(id).catch(() => null)
  if (!claim) {
    return (
      <Shell>
        <h1 className="text-2xl font-bold text-navy">Request not found</h1>
        <p className="mt-3 text-gray-600">It may have been removed. Nothing has been changed.</p>
      </Shell>
    )
  }

  if (claim.status !== 'pending' && claim.status !== 'needs_review') {
    return (
      <Shell>
        <h1 className="text-2xl font-bold text-navy">Already reviewed</h1>
        <p className="mt-3 text-gray-600">
          This request was already <strong>{claim.status}</strong>. Nothing more to do.
        </p>
      </Shell>
    )
  }

  const approving = action === 'approve'
  return (
    <Shell>
      <h1 className="text-2xl font-bold text-navy">
        {approving ? 'Approve this request?' : 'Reject this request?'}
      </h1>
      <dl className="mt-6 grid grid-cols-[auto,1fr] gap-x-4 gap-y-2 text-sm">
        <dt className="text-gray-500">Reader</dt>
        <dd className="text-navy">
          {claim.name ? `${claim.name} · ` : ''}
          {claim.email}
        </dd>
        <dt className="text-gray-500">Bought from</dt>
        <dd className="text-navy">{retailerLabel(claim.retailer)}</dd>
        <dt className="text-gray-500">Order or reference</dt>
        <dd className="font-mono text-navy">{claim.order_ref}</dd>
      </dl>
      <p className="mt-6 text-sm text-gray-600">
        {approving
          ? 'Approving unlocks the Life Project-Ready™ Assessment for this email and sends the reader a sign-in link.'
          : 'Rejecting unlocks nothing. The reader is not emailed.'}
      </p>
      <form method="post" action="/api/liap/verify-preorder/review" className="mt-6">
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="action" value={action} />
        <input type="hidden" name="sig" value={sig} />
        <button
          type="submit"
          className={`inline-flex min-h-[48px] items-center justify-center rounded-xl px-6 font-bold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${
            approving ? 'bg-emerald-700 hover:bg-emerald-800' : 'bg-red-800 hover:bg-red-900'
          }`}
        >
          {approving ? 'Approve and unlock' : 'Reject'}
        </button>
      </form>
    </Shell>
  )
}
