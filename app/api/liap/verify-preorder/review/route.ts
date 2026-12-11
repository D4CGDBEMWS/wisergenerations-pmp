import { NextRequest, NextResponse } from 'next/server'
import { checkOrigin } from '@/lib/api-guard'
import { isEnabled } from '@/lib/flags'
import { isReviewAction, reviewVerification, verifyReviewSignature } from '@/lib/liap/preorder-review'

// ---------------------------------------------------------------------------
// POST /api/liap/verify-preorder/review — the owner's Approve / Reject button.
//
// Only reachable from the confirmation page, which only renders for a link
// whose signature checks out; the signature is checked again here, because a
// form post can be crafted by anyone. See lib/liap/preorder-review.ts.
// ---------------------------------------------------------------------------

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest): Promise<NextResponse> {
  if (!isEnabled('LIAP')) return NextResponse.json({ error: 'Not found.' }, { status: 404 })

  const originBlock = checkOrigin(req)
  if (originBlock) return originBlock

  let form: FormData
  try {
    form = await req.formData()
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }

  const id = String(form.get('id') ?? '')
  const action = form.get('action')
  const sig = String(form.get('sig') ?? '')

  if (!isReviewAction(action) || !verifyReviewSignature(id, action, sig)) {
    return NextResponse.json({ error: 'This review link is not valid.' }, { status: 403 })
  }

  let done: 'approved' | 'rejected' | 'already'
  try {
    const claim = await reviewVerification(id, action)
    done = claim ? (action === 'approve' ? 'approved' : 'rejected') : 'already'
  } catch (err) {
    console.error('[liap/verify-preorder/review] failed:', err)
    return NextResponse.json({ error: 'Could not save that just now. Please try again.' }, { status: 503 })
  }

  const back = new URL('/living-is-a-project/verify-preorder/review', req.url)
  back.search = new URLSearchParams({ id, action, sig, done }).toString()
  return NextResponse.redirect(back, 303)
}
