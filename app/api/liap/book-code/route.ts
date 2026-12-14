import { NextRequest, NextResponse } from 'next/server'
import { checkOrigin, rateLimit } from '@/lib/api-guard'
import { verifyTurnstile } from '@/lib/turnstile'
import { isEnabled } from '@/lib/flags'
import { upsertCustomer } from '@/lib/customers'
import { grantEntitlement } from '@/lib/entitlements'
import { LIAP_ASSESSMENT_ACCESS } from '@/lib/liap/entitlements'
import { matchesBookCode } from '@/lib/liap/book-code'
import { recordAuditEvent } from '@/lib/audit'
import { tagLiapContact } from '@/lib/liap/crm'

// ---------------------------------------------------------------------------
// Redeem the code printed on page 12 of the book. Lane C of Book Activation.
//
// A correct code grants LIAP_ASSESSMENT_ACCESS on the email given, through the
// same entitlement service a Stripe preorder uses. The form then asks the
// normal LIAP sign-in for a secure link, so there is still only one way in.
//
// Rate-limited and Turnstile-checked, because the only secret is the code.
// ---------------------------------------------------------------------------

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const RATE_LIMIT = { limit: 5, windowMs: 15 * 60_000 }
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function POST(req: NextRequest): Promise<NextResponse> {
  if (!isEnabled('LIAP') || !isEnabled('LIAP_BOOK_ACTIVATION')) {
    return NextResponse.json({ error: 'Not found.' }, { status: 404 })
  }

  const originBlock = checkOrigin(req)
  if (originBlock) return originBlock

  const rateBlock = await rateLimit(req, 'liap-book-code', RATE_LIMIT)
  if (rateBlock) return rateBlock

  let body: Record<string, unknown>
  try {
    body = (await req.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const turnstile = await verifyTurnstile(String(body.turnstileToken ?? ''), req)
  if (!turnstile.success) {
    return NextResponse.json({ error: 'Verification failed. Please try again.' }, { status: 400 })
  }

  const email = String(body.email ?? '').trim().toLowerCase()
  const name = String(body.name ?? '').trim().slice(0, 120)

  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 })
  }
  if (!matchesBookCode(body.code)) {
    return NextResponse.json(
      { error: 'That code doesn’t match. Check the code on page 12 of your book and try again.' },
      { status: 400 }
    )
  }

  try {
    const customer = await upsertCustomer({ email, name: name || null })
    const { created } = await grantEntitlement({
      customerId: customer.id,
      entitlementKey: LIAP_ASSESSMENT_ACCESS,
      sourceType: 'promotion',
      sourceId: 'book-code',
      // Keyed on the person, so redeeming twice grants once.
      idempotencyKey: `book-code:${customer.id}:${LIAP_ASSESSMENT_ACCESS}`,
    })
    if (created) {
      await recordAuditEvent({
        eventType: 'liap.book_code_redeemed',
        customerId: customer.id,
        metadata: { source_type: 'book_code' },
      })
      await tagLiapContact(email, ['liap_assessment_entitled'])
    }
  } catch (err) {
    console.error('[liap/book-code] redeem failed:', err)
    return NextResponse.json(
      { error: 'We could not unlock that just now. Please try again in a moment.' },
      { status: 503 }
    )
  }

  return NextResponse.json({ ok: true })
}
