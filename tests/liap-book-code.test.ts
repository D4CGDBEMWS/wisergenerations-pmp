import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// ---------------------------------------------------------------------------
// The book code on page 12. Owner ruling, 14 December 2026.
// ---------------------------------------------------------------------------

const upsertCustomer = vi.fn()
const grantEntitlement = vi.fn()
const recordAuditEvent = vi.fn()
const tagLiapContact = vi.fn()

vi.mock('@/lib/api-guard', () => ({ checkOrigin: () => null, rateLimit: async () => null }))
vi.mock('@/lib/turnstile', () => ({ verifyTurnstile: async () => ({ success: true }) }))
vi.mock('@/lib/customers', () => ({ upsertCustomer: (...a: unknown[]) => upsertCustomer(...a) }))
vi.mock('@/lib/entitlements', () => ({ grantEntitlement: (...a: unknown[]) => grantEntitlement(...a) }))
vi.mock('@/lib/audit', () => ({ recordAuditEvent: (...a: unknown[]) => recordAuditEvent(...a) }))
vi.mock('@/lib/liap/crm', () => ({ tagLiapContact: (...a: unknown[]) => tagLiapContact(...a) }))

import { POST } from '@/app/api/liap/book-code/route'
import { matchesBookCode, normalizeBookCode } from '@/lib/liap/book-code'

const req = (body: unknown) =>
  new Request('https://www.wisergenerations.com/api/liap/book-code', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }) as unknown as Parameters<typeof POST>[0]

describe('matching the code', () => {
  it('ignores case, spaces and dashes', () => {
    expect(normalizeBookCode(' legacy-2027 ')).toBe('LEGACY2027')
    expect(matchesBookCode('legacy 2027', 'LEGACY2027')).toBe(true)
    expect(matchesBookCode('LEGACY2027', 'LEGACY2027')).toBe(true)
  })

  it('refuses a wrong code, an empty one, and every code when none is set', () => {
    expect(matchesBookCode('LEGACY2026', 'LEGACY2027')).toBe(false)
    expect(matchesBookCode('', 'LEGACY2027')).toBe(false)
    expect(matchesBookCode('LEGACY2027', undefined)).toBe(false)
    expect(matchesBookCode('LEGACY2027', '')).toBe(false)
  })
})

describe('redeeming the code', () => {
  beforeEach(() => {
    process.env.FEATURE_LIAP = 'true'
    process.env.FEATURE_LIAP_BOOK_ACTIVATION = 'true'
    process.env.LIAP_BOOK_CODE = 'LEGACY2027'
    upsertCustomer.mockReset().mockResolvedValue({ id: 'cust-1', email: 'reader@example.com' })
    grantEntitlement.mockReset().mockResolvedValue({ created: true, entitlement: {} })
    recordAuditEvent.mockReset()
    tagLiapContact.mockReset()
  })
  afterEach(() => {
    delete process.env.FEATURE_LIAP
    delete process.env.FEATURE_LIAP_BOOK_ACTIVATION
    delete process.env.LIAP_BOOK_CODE
  })

  it('does not exist while book activation is off', async () => {
    delete process.env.FEATURE_LIAP_BOOK_ACTIVATION
    expect((await POST(req({ email: 'reader@example.com', code: 'LEGACY2027' }))).status).toBe(404)
    expect(grantEntitlement).not.toHaveBeenCalled()
  })

  it('refuses a wrong code and grants nothing', async () => {
    const res = await POST(req({ email: 'reader@example.com', code: 'WRONG' }))
    expect(res.status).toBe(400)
    expect(grantEntitlement).not.toHaveBeenCalled()
  })

  it('refuses a bad email', async () => {
    expect((await POST(req({ email: 'nope', code: 'LEGACY2027' }))).status).toBe(400)
    expect(grantEntitlement).not.toHaveBeenCalled()
  })

  it('grants Assessment access once per person for the right code', async () => {
    const res = await POST(req({ email: ' Reader@Example.com ', name: 'Pat', code: 'legacy-2027' }))
    expect(res.status).toBe(200)
    expect(upsertCustomer).toHaveBeenCalledWith({ email: 'reader@example.com', name: 'Pat' })
    expect(grantEntitlement).toHaveBeenCalledWith({
      customerId: 'cust-1',
      entitlementKey: 'LIAP_ASSESSMENT_ACCESS',
      sourceType: 'promotion',
      sourceId: 'book-code',
      idempotencyKey: 'book-code:cust-1:LIAP_ASSESSMENT_ACCESS',
    })
    expect(tagLiapContact).toHaveBeenCalledWith('reader@example.com', ['liap_assessment_entitled'])
  })

  it('does not re-tag or re-audit a repeat redemption', async () => {
    grantEntitlement.mockResolvedValue({ created: false, entitlement: {} })
    expect((await POST(req({ email: 'reader@example.com', code: 'LEGACY2027' }))).status).toBe(200)
    expect(recordAuditEvent).not.toHaveBeenCalled()
    expect(tagLiapContact).not.toHaveBeenCalled()
  })
})
