import { createHmac, timingSafeEqual } from 'crypto'
import { getDb } from '@/lib/db/client'
import { recordAuditEvent } from '@/lib/audit'
import { upsertCustomer } from '@/lib/customers'
import { grantEntitlement } from '@/lib/entitlements'
import { LIAP_ASSESSMENT_ACCESS } from '@/lib/liap/entitlements'
import { LINKS } from '@/lib/site-config'
import { sendEmail, sendSignInLink, siteUrl, type EmailMessage } from '@/lib/auth/magic-link-email'
import { firstNameOf, programLogin } from '@/lib/auth/program-login'

// ---------------------------------------------------------------------------
// Reviewing "ask a person" requests without a developer.
//
// Until now a request from /living-is-a-project/verify-preorder sat in the
// database unannounced, and approving it meant running
// scripts/liap-approve-preorder.mjs against the production database. Now the
// owner is emailed each request with an Approve and a Reject link.
//
// The links are signed (HMAC over the request id and the action, keyed by
// SESSION_SECRET with its own prefix), so they cannot be forged or switched
// from one request or action to another. A link only OPENS a confirmation
// page; the change happens when the owner presses the button there. That
// matters because mail providers and security scanners open links in email
// automatically, and a GET that approved would approve on their behalf.
//
// Approving does exactly what the script does, and the script still works.
// ---------------------------------------------------------------------------

export type ReviewAction = 'approve' | 'reject'

export function isReviewAction(value: unknown): value is ReviewAction {
  return value === 'approve' || value === 'reject'
}

function secret(): string | null {
  const s = process.env.SESSION_SECRET
  return s && s.length >= 16 ? s : null
}

export function reviewSignature(id: string, action: ReviewAction): string | null {
  const key = secret()
  if (!key) return null
  return createHmac('sha256', key).update(`liap-preorder-review|${id}|${action}`).digest('base64url')
}

export function verifyReviewSignature(id: string, action: ReviewAction, sig: string): boolean {
  const expected = reviewSignature(id, action)
  if (!expected || !sig) return false
  const a = Buffer.from(expected)
  const b = Buffer.from(sig)
  return a.length === b.length && timingSafeEqual(a, b)
}

export function reviewUrl(id: string, action: ReviewAction): string | null {
  const sig = reviewSignature(id, action)
  if (!sig) return null
  const q = new URLSearchParams({ id, action, sig })
  return `${siteUrl()}/living-is-a-project/verify-preorder/review?${q.toString()}`
}

export interface VerificationRequest {
  id: string
  email: string
  name: string | null
  retailer: string
  order_ref: string
  status: string
  submitted_at: string
}

export async function findVerification(id: string): Promise<VerificationRequest | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null
  const rows = await getDb().query<VerificationRequest>(
    `SELECT id, email, name, retailer, order_ref, status, submitted_at
       FROM preorder_verifications WHERE id = $1`,
    [id]
  )
  return rows[0] ?? null
}

const RETAILER_LABELS: Record<string, string> = {
  amazon: 'Amazon',
  barnes_noble: 'Barnes & Noble',
  bookshop: 'Bookshop.org',
  independent: 'An independent bookshop',
  other: 'Somewhere else',
}

export function retailerLabel(key: string): string {
  return RETAILER_LABELS[key] ?? key
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}

/** The email the owner receives for each new request. */
export function ownerNotification(req: Pick<VerificationRequest, 'id' | 'email' | 'name' | 'retailer' | 'order_ref'>): EmailMessage {
  const approve = reviewUrl(req.id, 'approve')
  const reject = reviewUrl(req.id, 'reject')
  const who = req.name ? `${req.name} <${req.email}>` : req.email
  const lines = [
    'A reader asked for their Life Project-Ready Assessment to be unlocked.',
    '',
    `Reader: ${who}`,
    `Bought from: ${retailerLabel(req.retailer)}`,
    `Order or reference: ${req.order_ref}`,
    '',
    approve ? `Approve: ${approve}` : 'Approve links are unavailable: SESSION_SECRET is not set.',
    reject ? `Reject: ${reject}` : '',
    '',
    'Each link opens a page where you confirm. Approving unlocks the assessment and emails the reader a sign-in link.',
  ]
  const button = (href: string, label: string, bg: string) =>
    `<a href="${escapeHtml(href)}" style="display:inline-block;background:${bg};color:#fff;font-weight:bold;padding:12px 22px;border-radius:8px;text-decoration:none;margin-right:8px">${label}</a>`
  const html = `
<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#0a1628;max-width:560px">
  <p>A reader asked for their Life Project-Ready&trade; Assessment to be unlocked.</p>
  <table style="border-collapse:collapse;margin:12px 0">
    <tr><td style="padding:4px 12px 4px 0;color:#555">Reader</td><td>${escapeHtml(who)}</td></tr>
    <tr><td style="padding:4px 12px 4px 0;color:#555">Bought from</td><td>${escapeHtml(retailerLabel(req.retailer))}</td></tr>
    <tr><td style="padding:4px 12px 4px 0;color:#555">Order or reference</td><td>${escapeHtml(req.order_ref)}</td></tr>
  </table>
  <p>${approve ? button(approve, 'Approve', '#0a7a3d') : ''}${reject ? button(reject, 'Reject', '#8a1c1c') : ''}</p>
  ${approve ? '' : '<p><strong>Approve links are unavailable: SESSION_SECRET is not set.</strong></p>'}
  <p style="color:#555;font-size:13px">Each button opens a page where you confirm. Approving unlocks the assessment and emails the reader a sign-in link.</p>
</div>`
  return {
    subject: `Assessment access request: ${req.name || req.email}`,
    html,
    text: lines.filter((l) => l !== undefined).join('\n'),
  }
}

/** Where owner notifications go. OWNER_NOTIFY_EMAIL overrides the support address. */
export function ownerEmail(): string {
  return process.env.OWNER_NOTIFY_EMAIL || LINKS.supportEmail
}

export async function notifyOwner(req: Pick<VerificationRequest, 'id' | 'email' | 'name' | 'retailer' | 'order_ref'>): Promise<void> {
  await sendEmail(ownerEmail(), ownerNotification(req))
}

/**
 * Approves or rejects a pending request. Returns the request as it was, or
 * null when there is no pending request with that id (already reviewed, or
 * never existed) — so a second press of the button does nothing.
 */
export async function reviewVerification(id: string, action: ReviewAction): Promise<VerificationRequest | null> {
  const db = getDb()
  const rows = await db.query<VerificationRequest>(
    `UPDATE preorder_verifications
        SET status = $2, reviewed_at = now(), reviewer_note = 'reviewed from email link'
      WHERE id = $1 AND status IN ('pending', 'needs_review')
      RETURNING id, email, name, retailer, order_ref, status, submitted_at`,
    [id, action === 'approve' ? 'approved' : 'rejected']
  )
  const claim = rows[0]
  if (!claim) return null

  if (action === 'approve') {
    const customer = await upsertCustomer({ email: claim.email, name: claim.name })
    // Same source and idempotency key as scripts/liap-approve-preorder.mjs, so
    // the two routes to approval can never grant twice.
    await grantEntitlement({
      customerId: customer.id,
      entitlementKey: LIAP_ASSESSMENT_ACCESS,
      sourceType: 'sponsorship',
      sourceId: claim.id,
      idempotencyKey: `retailer:${claim.id}:${LIAP_ASSESSMENT_ACCESS}`,
    })
    await recordAuditEvent({
      eventType: 'liap.preorder_verification_reviewed',
      customerId: customer.id,
      metadata: { result: 'approved', source_type: 'retailer' },
    })
    await sendSignInLink({ email: claim.email, product: 'liap', firstName: firstNameOf(claim.name), redirectTo: programLogin('liap').defaultDestination })
  } else {
    await recordAuditEvent({
      eventType: 'liap.preorder_verification_reviewed',
      metadata: { result: 'rejected', source_type: 'retailer' },
    })
  }
  return claim
}
