import { NextRequest, NextResponse } from 'next/server'
import { checkOrigin, rateLimit } from '@/lib/api-guard'
import { verifyTurnstile } from '@/lib/turnstile'
import { isEnabled } from '@/lib/flags'
import { recordAuditEvent } from '@/lib/audit'
import { upsertCustomer } from '@/lib/customers'
import { grantEntitlement } from '@/lib/entitlements'
import { LIAP_ASSESSMENT_ACCESS } from '@/lib/liap/entitlements'
import { bookCheckAvailable, checkAnswer } from '@/lib/liap/book-check'
import { tagLiapContact } from '@/lib/liap/crm'
import { firstNameOf, programLogin } from '@/lib/auth/program-login'
import { sendSignInLink } from '@/lib/auth/magic-link-email'

// ---------------------------------------------------------------------------
// POST /api/liap/book-check — the instant unlock for readers who got the book
// somewhere other than this website. See lib/liap/book-check.ts for why it is
// shaped the way it is.
//
// A correct answer grants the assessment to the email given and sends a
// sign-in link to that address. The response never says whether the address
// was already a customer: "check your email" is the same either way.
//
// Wrong answers are rate limited per IP, alongside the Turnstile check, so the
// question cannot be brute-forced from a script.
// ---------------------------------------------------------------------------

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const RATE_LIMIT = { limit: 8, windowMs: 15 * 60_000 }
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function POST(req: NextRequest): Promise<NextResponse> {
  if (!isEnabled('LIAP')) return NextResponse.json({ error: 'Not found.' }, { status: 404 })

  const originBlock = checkOrigin(req)
  if (originBlock) return originBlock

  const rateBlock = await rateLimit(req, 'liap-book-check', RATE_LIMIT)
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

  const email = String(body.email ?? '').trim().toLowerCase().slice(0, 254)
  const questionId = String(body.questionId ?? '').trim().slice(0, 40)
  const answer = String(body.answer ?? '').slice(0, 200)

  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 })
  }
  if (!answer.trim()) {
    return NextResponse.json({ error: 'Please type your answer.' }, { status: 400 })
  }

  if (!bookCheckAvailable()) {
    return NextResponse.json(
      { error: 'Instant access isn’t available right now. Please use the form to ask a person.', fallback: true },
      { status: 503 }
    )
  }

  if (!checkAnswer(questionId, answer)) {
    await recordAuditEvent({
      eventType: 'liap.book_check_failed',
      metadata: { result: 'wrong_answer', reason: questionId },
    })
    return NextResponse.json(
      {
        error:
          'That doesn’t match what’s in the book. Check the page and try again — capital letters and punctuation don’t matter.',
        wrong: true,
      },
      { status: 400 }
    )
  }

  try {
    const customer = await upsertCustomer({ email })
    await grantEntitlement({
      customerId: customer.id,
      entitlementKey: LIAP_ASSESSMENT_ACCESS,
      sourceType: 'book_check',
      sourceId: questionId,
      // One grant per customer however many times they pass the check.
      idempotencyKey: `book-check:${customer.id}:${LIAP_ASSESSMENT_ACCESS}`,
    })
    await recordAuditEvent({
      eventType: 'liap.book_check_passed',
      customerId: customer.id,
      metadata: { result: 'granted', reason: questionId, source_type: 'book_check' },
    })
    await tagLiapContact(email, ['liap_assessment_entitled'])
    await sendSignInLink({ email, product: 'liap', firstName: firstNameOf(customer.name), redirectTo: programLogin('liap').defaultDestination })
  } catch (err) {
    console.error('[liap/book-check] unlock failed:', err)
    return NextResponse.json(
      { error: 'We couldn’t unlock that just now. Please try again in a moment.' },
      { status: 503 }
    )
  }

  return NextResponse.json({ ok: true })
}
