import { getDb } from '@/lib/db/client'
import { upsertCustomer } from '@/lib/customers'
import { grantEntitlement } from '@/lib/entitlements'
import { LIAP_ASSESSMENT_ACCESS } from '@/lib/liap/entitlements'
import { recordAuditEvent } from '@/lib/audit'
import { tagLiapContact } from '@/lib/liap/crm'
import { sendWorkshopEmail } from '@/lib/liap/workshop-email'

// ---------------------------------------------------------------------------
// Book claims: readers without the page-12 code who send an order number.
// Owner ruling, 14 December 2026: one click to approve, and the reader is
// emailed automatically. Replaces running scripts/liap-approve-preorder.mjs.
//
// Approval grants LIAP_ASSESSMENT_ACCESS through the same entitlement service
// a Stripe preorder uses, with the same idempotency key the script used, so a
// claim approved either way can never be granted twice.
// ---------------------------------------------------------------------------

export const CLAIM_NOTIFY_RECIPIENTS = ['info@wisergenerations.com', 'fus.pmp.ce@gmail.com'] as const

export const RETAILER_LABELS: Record<string, string> = {
  amazon: 'Amazon',
  barnes_noble: 'Barnes & Noble',
  bookshop: 'Bookshop.org',
  independent: 'An independent bookshop',
  other: 'Somewhere else',
}

export interface Claim {
  id: string
  email: string
  name: string | null
  retailer: string
  orderRef: string
  status: string
  submittedAt: string
  reviewedAt: string | null
}

interface ClaimRow {
  id: string
  email: string
  name: string | null
  retailer: string
  order_ref: string
  status: string
  submitted_at: string
  reviewed_at: string | null
}

const toClaim = (r: ClaimRow): Claim => ({
  id: r.id,
  email: r.email,
  name: r.name,
  retailer: r.retailer,
  orderRef: r.order_ref,
  status: r.status,
  submittedAt: new Date(r.submitted_at).toISOString(),
  reviewedAt: r.reviewed_at ? new Date(r.reviewed_at).toISOString() : null,
})

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Waiting claims, oldest first, and the 20 most recently decided. */
export async function listClaims(): Promise<{ waiting: Claim[]; decided: Claim[] }> {
  const db = getDb()
  const waiting = await db.query<ClaimRow>(
    `SELECT id, email, name, retailer, order_ref, status, submitted_at, reviewed_at
       FROM preorder_verifications
      WHERE status IN ('pending', 'needs_review')
      ORDER BY submitted_at`
  )
  const decided = await db.query<ClaimRow>(
    `SELECT id, email, name, retailer, order_ref, status, submitted_at, reviewed_at
       FROM preorder_verifications
      WHERE status IN ('approved', 'rejected')
      ORDER BY reviewed_at DESC NULLS LAST
      LIMIT 20`
  )
  return { waiting: waiting.map(toClaim), decided: decided.map(toClaim) }
}

async function waitingClaim(id: string): Promise<ClaimRow | null> {
  if (!UUID_RE.test(id)) return null
  const rows = await getDb().query<ClaimRow>(
    `SELECT id, email, name, retailer, order_ref, status, submitted_at, reviewed_at
       FROM preorder_verifications
      WHERE id = $1 AND status IN ('pending', 'needs_review')`,
    [id]
  )
  return rows[0] ?? null
}

/** Marks a waiting claim decided. False if someone else already decided it. */
async function decide(id: string, status: 'approved' | 'rejected', customerId: string | null): Promise<boolean> {
  const rows = await getDb().query<{ id: string }>(
    `UPDATE preorder_verifications
        SET status = $2, reviewed_at = now(), customer_id = COALESCE($3, customer_id)
      WHERE id = $1 AND status IN ('pending', 'needs_review')
      RETURNING id`,
    [id, status, customerId]
  )
  return rows.length > 0
}

export type ReviewResult = { ok: true; emailed: boolean } | { ok: false; reason: 'not_found' }

/**
 * Approve: grant first (idempotent), then mark the claim approved, then email.
 * The email goes only to the click that actually moved the claim, so a double
 * click cannot send two.
 */
export async function approveClaim(id: string): Promise<ReviewResult> {
  const claim = await waitingClaim(id)
  if (!claim) return { ok: false, reason: 'not_found' }

  const customer = await upsertCustomer({ email: claim.email, name: claim.name })
  await grantEntitlement({
    customerId: customer.id,
    entitlementKey: LIAP_ASSESSMENT_ACCESS,
    sourceType: 'sponsorship',
    sourceId: claim.id,
    idempotencyKey: `retailer:${claim.id}:${LIAP_ASSESSMENT_ACCESS}`,
  })
  if (!(await decide(claim.id, 'approved', customer.id))) return { ok: false, reason: 'not_found' }

  await recordAuditEvent({
    eventType: 'liap.preorder_verification_reviewed',
    customerId: customer.id,
    metadata: { result: 'approved', source_type: 'retailer' },
  })
  await tagLiapContact(claim.email, ['liap_assessment_entitled']).catch(() => undefined)
  const emailed = await sendWorkshopEmail({ to: claim.email, ...approvedEmail(claim.name) })
  return { ok: true, emailed }
}

/** Decline: no access, and a kind note asking for a receipt or the book code. */
export async function declineClaim(id: string): Promise<ReviewResult> {
  const claim = await waitingClaim(id)
  if (!claim) return { ok: false, reason: 'not_found' }
  if (!(await decide(claim.id, 'rejected', null))) return { ok: false, reason: 'not_found' }

  await recordAuditEvent({
    eventType: 'liap.preorder_verification_reviewed',
    metadata: { result: 'rejected', source_type: 'retailer' },
  })
  const emailed = await sendWorkshopEmail({ to: claim.email, ...declinedEmail(claim.name, claim.order_ref) })
  return { ok: true, emailed }
}

/** Tells the owner a claim is waiting. Never includes the private page key. */
export async function notifyOwnerOfClaim(claim: { name: string | null; email: string; retailer: string }): Promise<boolean> {
  const who = claim.name ? `${claim.name} (${claim.email})` : claim.email
  const where = RETAILER_LABELS[claim.retailer] ?? claim.retailer
  const text = [
    `${who} says they bought Living Is a Project…Are You Ready? from ${where} and is waiting for Assessment access.`,
    '',
    'Open your private book-claims page to approve or decline it. Approving emails them automatically.',
    '',
    'Sent automatically by wisergenerations.com.',
  ].join('\n')
  return sendWorkshopEmail({
    to: [...CLAIM_NOTIFY_RECIPIENTS],
    subject: 'A book claim is waiting for you',
    html: `<p style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;white-space:pre-wrap">${escapeHtml(text)}</p>`,
    text,
  })
}

// ── Emails ──────────────────────────────────────────────────────────────────

function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.wisergenerations.com').replace(/\/$/, '')
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function firstName(name: string | null): string {
  const first = (name ?? '').trim().split(/\s+/)[0]
  return first ? first : 'there'
}

function wrap(paragraphs: string[], button?: { href: string; label: string }): string {
  const body = paragraphs
    .map((p) => `<p style="margin:0 0 16px">${escapeHtml(p)}</p>`)
    .join('')
  const cta = button
    ? `<p style="margin:24px 0"><a href="${escapeHtml(button.href)}" style="display:inline-block;background:#C9A227;color:#001B3A;font-weight:bold;padding:14px 22px;border-radius:10px;text-decoration:none">${escapeHtml(button.label)}</a></p>`
    : ''
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:#1E2F55;max-width:560px">${body}${cta}<p style="margin:24px 0 0">Life is a journey. Enjoy the ride!&trade;<br>Crystal Glover Stewart, PMP&reg;</p></div>`
}

export function approvedEmail(name: string | null): { subject: string; html: string; text: string } {
  const link = `${siteUrl()}/living-is-a-project/access`
  const paras = [
    `Hi ${firstName(name)},`,
    'Thank you for your copy of Living Is a Project…Are You Ready?™. We’ve confirmed your order, and your Life Project-Ready™ Assessment is now unlocked on this email address.',
    'To begin, open the link below and enter this email address. We’ll send you a secure link. No password needed.',
  ]
  return {
    subject: 'Your Life Project-Ready™ Assessment is unlocked',
    html: wrap(paras, { href: link, label: 'Start my Assessment' }),
    text: [...paras, link, '', 'Life is a journey. Enjoy the ride!™', 'Crystal Glover Stewart, PMP®'].join('\n\n'),
  }
}

export function declinedEmail(name: string | null, orderRef: string): { subject: string; html: string; text: string } {
  const code = `${siteUrl()}/liap/book/code`
  const paras = [
    `Hi ${firstName(name)},`,
    `Thank you for sending your order details. We weren’t able to match order ${orderRef} yet.`,
    'If you have the book, the quickest way in is the code printed on page 12. Enter it at the link below and your Assessment opens right away.',
    'Or email a photo or screenshot of your receipt to info@wisergenerations.com, and we’ll unlock your Assessment by hand.',
  ]
  return {
    subject: 'About your Living Is a Project Assessment',
    html: wrap(paras, { href: code, label: 'Enter my book code' }),
    text: [...paras, code, '', 'Life is a journey. Enjoy the ride!™', 'Crystal Glover Stewart, PMP®'].join('\n\n'),
  }
}
