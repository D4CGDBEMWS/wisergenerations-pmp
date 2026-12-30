import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { checkOrigin, rateLimit } from '@/lib/api-guard'
import { isEnabled } from '@/lib/flags'
import { assessmentCheckoutLine } from '@/lib/liap/assessment-availability'
import { LIAP_BOOK } from '@/lib/liap/product'
import { isFreeShippingCode, normalizeCode } from '@/lib/liap/promo'
import { isWellFormedCode } from '@/lib/liap/partners'
import { publicationDate, SHIPS_ON, preordersClosed, PREORDER_CLOSES } from '@/lib/liap/launch'

// ---------------------------------------------------------------------------
// Book preorder checkout. §4.
//
// A hosted Stripe Checkout Session rather than an embedded PaymentIntent. The
// PMP checkout embeds its own card form; this does not need to, and a hosted
// page brings Apple Pay, Google Pay and Link for free — which matters when §32
// expects most arrivals from Instagram and email on a phone.
//
// The amount comes from lib/liap/product.ts, the same constant the page
// displays. The PMP checkout once advertised one price and charged another
// precisely because those two numbers lived in different files.
// ---------------------------------------------------------------------------

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const RATE_LIMIT = { limit: 10, windowMs: 10 * 60_000 }

export async function POST(req: NextRequest): Promise<NextResponse> {
  // Gated by the same flag as the pages. Without this the product would be
  // purchasable before it is announced, by anyone who found the endpoint.
  if (!isEnabled('LIAP')) {
    return NextResponse.json({ error: 'Not found.' }, { status: 404 })
  }

  const originBlock = checkOrigin(req)
  if (originBlock) return originBlock

  const rateBlock = await rateLimit(req, 'liap-preorder', RATE_LIMIT)
  if (rateBlock) return rateBlock

  if (preordersClosed()) {
    return NextResponse.json(
      { error: `Preorders closed ${PREORDER_CLOSES}.` },
      { status: 410 }
    )
  }

  const secret = process.env.STRIPE_SECRET_KEY
  if (!secret) {
    console.error('[liap/preorder] STRIPE_SECRET_KEY is not set')
    return NextResponse.json(
      { error: 'Preorders are not available right now. Please try again shortly.' },
      { status: 503 }
    )
  }

  // The partner code the visitor arrived with, if any. It reached the book
  // page in the URL after a /liap/go/{code} scan and is posted back here.
  //
  // VALIDATED, NOT TRUSTED. Shape-checked before it goes anywhere near Stripe
  // metadata, and resolved against the partners table only at fulfilment. A
  // code is a public string off a postcard: it selects who gets credit for a
  // sale and can do nothing else. It cannot change the price, the product, or
  // what the buyer receives — this route reads it and passes it on, and there
  // is no branch below that behaves differently because of it.
  let referral: string | null = null
  let shipCode: unknown = null
  try {
    const body = await req.json().catch(() => null)
    const candidate = body && typeof body === 'object' ? (body as { p?: unknown }).p : null
    if (typeof candidate === 'string' && isWellFormedCode(candidate.trim())) {
      referral = candidate.trim()
    }
    shipCode = body && typeof body === 'object' ? (body as { ship?: unknown }).ship : null
  } catch {
    // A malformed body is not a reason to refuse somebody's purchase.
  }

  // Free-shipping code (lib/liap/promo.ts). A code that was typed but does not
  // match is refused with a clear message rather than silently charging
  // shipping, so the buyer can fix a typo before paying.
  const typedShipCode = typeof shipCode === 'string' && shipCode.trim() !== ''
  const freeShipping = typedShipCode && isFreeShippingCode(shipCode)
  if (typedShipCode && !freeShipping) {
    return NextResponse.json(
      { error: 'That shipping code is not valid. Check the spelling, or leave it blank to continue.' },
      { status: 400 }
    )
  }

  try {
    const stripe = new Stripe(secret, { apiVersion: '2025-08-27.basil' })
    const origin = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.wisergenerations.com'

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: LIAP_BOOK.currency,
            unit_amount: LIAP_BOOK.amount,
            product_data: {
              name: `${LIAP_BOOK.name} — Preorder`,
              description:
                `Preorder the paperback (publishing ${publicationDate()}; ships ${SHIPS_ON}), and ${assessmentCheckoutLine()}.`,
            },
          },
        },
      ],
      // The webhook matches on this. It is the ONLY thing that distinguishes a
      // LIAP preorder from a PMP purchase, so it is not optional and not
      // shared with any other product's marker.
      metadata: {
        product: LIAP_BOOK.metadataKey,
        ...(referral ? { referral } : {}),
        ...(freeShipping ? { free_shipping_code: normalizeCode(shipCode)! } : {}),
      },
      payment_intent_data: { metadata: { product: LIAP_BOOK.metadataKey } },
      // Collected here so the customer never types it twice — §24 asks that
      // the results email reuse the checkout address rather than re-prompting.
      customer_creation: 'always',
      // A paperback has to be mailed somewhere. Owner ruling 2026-10-30:
      // US addresses only, flat $4.99 shipping.
      shipping_address_collection: { allowed_countries: [...LIAP_BOOK.shipping.countries] },
      shipping_options: [
        {
          shipping_rate_data: {
            type: 'fixed_amount',
            fixed_amount: {
              amount: freeShipping ? 0 : LIAP_BOOK.shipping.amount,
              currency: LIAP_BOOK.currency,
            },
            display_name: freeShipping
              ? `Free shipping (code ${normalizeCode(shipCode)}) — USPS Media Mail, mails after publication`
              : LIAP_BOOK.shipping.displayName,
          },
        },
      ],
      success_url: `${origin}/living-is-a-project/preorder-complete?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/living-is-a-project/book`,
      allow_promotion_codes: true,
    })

    if (!session.url) {
      console.error('[liap/preorder] Stripe returned a session with no URL')
      return NextResponse.json({ error: 'Could not start checkout.' }, { status: 502 })
    }

    return NextResponse.json({ url: session.url })
  } catch (err) {
    console.error('[liap/preorder] Stripe error:', err)
    return NextResponse.json(
      { error: 'We could not start checkout. Please try again in a moment.' },
      { status: 502 }
    )
  }
}
