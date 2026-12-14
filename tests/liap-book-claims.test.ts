import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// ---------------------------------------------------------------------------
// Book claims review. Owner ruling, 14 December 2026: one click to approve,
// and the reader is emailed automatically.
// ---------------------------------------------------------------------------

const query = vi.fn()
const upsertCustomer = vi.fn()
const grantEntitlement = vi.fn()
const sendWorkshopEmail = vi.fn()

vi.mock('@/lib/api-guard', () => ({ checkOrigin: () => null, rateLimit: async () => null }))
vi.mock('@/lib/db/client', () => ({ getDb: () => ({ query }) }))
vi.mock('@/lib/customers', () => ({ upsertCustomer: (...a: unknown[]) => upsertCustomer(...a) }))
vi.mock('@/lib/entitlements', () => ({ grantEntitlement: (...a: unknown[]) => grantEntitlement(...a) }))
vi.mock('@/lib/audit', () => ({ recordAuditEvent: async () => undefined }))
vi.mock('@/lib/liap/crm', () => ({ tagLiapContact: async () => undefined }))
vi.mock('@/lib/liap/workshop-email', () => ({ sendWorkshopEmail: (...a: unknown[]) => sendWorkshopEmail(...a) }))

import { POST } from '@/app/api/liap/book-claims/route'
import { approvedEmail, declinedEmail } from '@/lib/liap/book-claims'

const KEY = 'k'.repeat(32)
const ID = '0b6f1d2e-3a4b-4c5d-8e9f-0a1b2c3d4e5f'
const CLAIM = {
  id: ID,
  email: 'reader@example.com',
  name: 'Pat Reader',
  retailer: 'amazon',
  order_ref: '112-3456789',
  status: 'pending',
  submitted_at: '2026-12-20T15:00:00Z',
  reviewed_at: null,
}

const req = (body: unknown) =>
  new Request('https://www.wisergenerations.com/api/liap/book-claims', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }) as unknown as Parameters<typeof POST>[0]

describe('the emails', () => {
  it('approval greets the reader and links to the sign-in', () => {
    const e = approvedEmail('Pat Reader')
    expect(e.subject).toContain('unlocked')
    expect(e.text).toContain('Hi Pat,')
    expect(e.html).toContain('/living-is-a-project/access')
  })

  it('decline is kind, offers the book code and a receipt route', () => {
    const e = declinedEmail(null, '112-3456789')
    expect(e.text).toContain('Hi there,')
    expect(e.text).toContain('112-3456789')
    expect(e.html).toContain('/liap/book/code')
    expect(e.text).toContain('info@wisergenerations.com')
  })

  it('escapes anything a reader typed', () => {
    expect(approvedEmail('<script>').html).not.toContain('<script>')
    expect(declinedEmail(null, '<b>x</b>').html).not.toContain('<b>x</b>')
  })
})

describe('reviewing a claim', () => {
  beforeEach(() => {
    process.env.FEATURE_LIAP = 'true'
    process.env.WORKSHOP_ADMIN_KEY = KEY
    query.mockReset()
    upsertCustomer.mockReset().mockResolvedValue({ id: 'cust-1' })
    grantEntitlement.mockReset().mockResolvedValue({ created: true })
    sendWorkshopEmail.mockReset().mockResolvedValue(true)
  })
  afterEach(() => {
    delete process.env.FEATURE_LIAP
    delete process.env.WORKSHOP_ADMIN_KEY
  })

  it('is invisible without the owner key', async () => {
    expect((await POST(req({ key: 'wrong', id: ID, action: 'approve' }))).status).toBe(404)
    expect(query).not.toHaveBeenCalled()
  })

  it('approve grants access, marks the claim, and emails the reader once', async () => {
    query.mockResolvedValueOnce([CLAIM]).mockResolvedValueOnce([{ id: ID }])
    const res = await POST(req({ key: KEY, id: ID, action: 'approve' }))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true, emailed: true })
    expect(grantEntitlement).toHaveBeenCalledWith(
      expect.objectContaining({
        customerId: 'cust-1',
        entitlementKey: 'LIAP_ASSESSMENT_ACCESS',
        idempotencyKey: `retailer:${ID}:LIAP_ASSESSMENT_ACCESS`,
      })
    )
    expect(sendWorkshopEmail).toHaveBeenCalledTimes(1)
    expect(sendWorkshopEmail.mock.calls[0]![0]).toMatchObject({ to: 'reader@example.com' })
  })

  it('a second click on a decided claim sends nothing', async () => {
    query.mockResolvedValueOnce([])
    expect((await POST(req({ key: KEY, id: ID, action: 'approve' }))).status).toBe(409)
    expect(grantEntitlement).not.toHaveBeenCalled()
    expect(sendWorkshopEmail).not.toHaveBeenCalled()
  })

  it('decline grants nothing and emails the reader', async () => {
    query.mockResolvedValueOnce([CLAIM]).mockResolvedValueOnce([{ id: ID }])
    const res = await POST(req({ key: KEY, id: ID, action: 'decline' }))
    expect(res.status).toBe(200)
    expect(grantEntitlement).not.toHaveBeenCalled()
    expect(sendWorkshopEmail).toHaveBeenCalledTimes(1)
  })

  it('refuses an unknown action', async () => {
    expect((await POST(req({ key: KEY, id: ID, action: 'delete' }))).status).toBe(400)
  })
})
