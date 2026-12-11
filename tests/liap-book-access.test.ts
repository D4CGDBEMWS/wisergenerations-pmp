import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { readFileSync } from 'fs'
import { join } from 'path'
import { setDbForTesting, type Db } from '@/lib/db/client'
import { createTestDb } from './helpers/db'

// ---------------------------------------------------------------------------
// Owner ruling, 11 December 2026: a reader who got the book anywhere other
// than this website unlocks the assessment instantly by answering a question
// from the book; anyone who cannot is helped by a person, who now approves
// from an email instead of a command-line script.
// ---------------------------------------------------------------------------

// The shipped config has no answers yet — the owner fills them in. The tests
// use their own question so they do not depend on, or reveal, the real one.
vi.mock('@/content/config/book-check.json', () => ({
  default: {
    questions: [
      { id: 'q1', prompt: 'What is the first word of Chapter 3?', answers: ['Begin', 'begin.'] },
      { id: 'q2', prompt: 'How many steps are in the cycle?', answers: ['six', '6'] },
      { id: 'unset', prompt: 'Not ready yet', answers: [] },
    ],
  },
}))

const ORIGIN = 'https://www.wisergenerations.com'
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8')

let db: Db
let close: () => Promise<void>
let sent: { to: string; subject: string; text: string; html: string }[]
let ip = 0

beforeEach(async () => {
  const created = await createTestDb()
  db = created.db
  close = created.close
  setDbForTesting(db)
  sent = []
  process.env.FEATURE_LIAP = 'true'
  process.env.NEXT_PUBLIC_SITE_URL = ORIGIN
  process.env.RESEND_API_KEY = 'test-key'
  process.env.SESSION_SECRET = 'test-session-secret-at-least-16'
  delete process.env.TURNSTILE_SECRET_KEY
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    if (String(url).includes('api.resend.com')) {
      const body = JSON.parse(String(init?.body))
      sent.push({ to: body.to[0], subject: body.subject, text: body.text, html: body.html })
      return new Response('{}', { status: 200 })
    }
    return new Response('{}', { status: 200 })
  })
})

afterEach(async () => {
  vi.unstubAllGlobals()
  setDbForTesting(null)
  await close()
  delete process.env.FEATURE_LIAP
  delete process.env.RESEND_API_KEY
  delete process.env.SESSION_SECRET
})

function jsonRequest(path: string, body: unknown, headers: Record<string, string> = {}): Request {
  ip += 1
  return new Request(`${ORIGIN}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: ORIGIN,
      'x-forwarded-for': `10.0.0.${ip}`,
      ...headers,
    },
    body: JSON.stringify(body),
  })
}

async function bookCheck(body: unknown, headers?: Record<string, string>) {
  const { POST } = await import('@/app/api/liap/book-check/route')
  return POST(jsonRequest('/api/liap/book-check', body, headers) as never)
}

async function liapEntitlements(email: string) {
  return db.query<{ source_type: string }>(
    `SELECT e.source_type FROM entitlements e JOIN customers c ON c.id = e.customer_id
      WHERE lower(c.email) = lower($1) AND e.entitlement_key = 'LIAP_ASSESSMENT_ACCESS'
        AND e.revoked_at IS NULL`,
    [email]
  )
}

describe('answer checking', () => {
  it('ignores case, punctuation, accents and extra spaces', async () => {
    const { normalizeAnswer } = await import('@/lib/liap/book-check')
    expect(normalizeAnswer('  Chapter-One! ')).toBe('chapter one')
    expect(normalizeAnswer('Café')).toBe('cafe')
    expect(normalizeAnswer('don’t')).toBe('dont')
  })

  it('accepts any listed spelling and nothing else', async () => {
    const { checkAnswer } = await import('@/lib/liap/book-check')
    expect(checkAnswer('q1', 'BEGIN')).toBe(true)
    expect(checkAnswer('q1', ' begin! ')).toBe(true)
    expect(checkAnswer('q2', '6')).toBe(true)
    expect(checkAnswer('q1', 'start')).toBe(false)
    expect(checkAnswer('q1', '')).toBe(false)
    expect(checkAnswer('q2', 'begin')).toBe(false) // right answer, wrong question
    expect(checkAnswer('nope', 'begin')).toBe(false)
  })

  it('skips a question with no answers, so nobody is asked what nobody can pass', async () => {
    const { configuredQuestions, checkAnswer } = await import('@/lib/liap/book-check')
    expect(configuredQuestions().map((q) => q.id)).toEqual(['q1', 'q2'])
    expect(checkAnswer('unset', 'anything')).toBe(false)
  })

  it('reports itself unavailable when no question has answers', async () => {
    const { configuredQuestions } = await import('@/lib/liap/book-check')
    expect(configuredQuestions([{ id: 'a', prompt: 'p', answers: [] }])).toEqual([])
    expect(configuredQuestions([{ id: 'a', prompt: 'p', answers: ['   '] }])).toEqual([])
  })

  it('never sends the answers to the page', async () => {
    const { pickQuestion } = await import('@/lib/liap/book-check')
    for (const r of [0, 0.99]) {
      const q = pickQuestion(() => r)!
      expect(q).not.toHaveProperty('answers')
      expect(['q1', 'q2']).toContain(q.id)
    }
  })
})

describe('the shipped book-check settings file', () => {
  const raw = JSON.parse(read('content/config/book-check.json')) as {
    questions: { id: string; prompt: string; answers: unknown[] }[]
  }

  it('is valid JSON with a questions list the owner can edit', () => {
    expect(Array.isArray(raw.questions)).toBe(true)
    expect(raw.questions.length).toBeGreaterThan(0)
  })

  it('gives every question an id and a prompt, with no duplicate ids', () => {
    const ids = raw.questions.map((q) => q.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const q of raw.questions) {
      expect(q.id.trim()).not.toBe('')
      expect(q.prompt.trim()).not.toBe('')
      expect(Array.isArray(q.answers)).toBe(true)
    }
  })
})

describe('POST /api/liap/book-check', () => {
  it('unlocks the assessment and emails a sign-in link for a right answer', async () => {
    const res = await bookCheck({ email: 'Reader@Example.com', questionId: 'q1', answer: 'Begin' })
    expect(res.status).toBe(200)

    expect(await liapEntitlements('reader@example.com')).toEqual([{ source_type: 'book_check' }])

    expect(sent).toHaveLength(1)
    expect(sent[0]!.to).toBe('reader@example.com')
    expect(sent[0]!.text).toContain(`${ORIGIN}/api/access/login?token=`)

    const tokens = await db.query<{ redirect_to: string }>(
      `SELECT redirect_to FROM login_tokens WHERE email = 'reader@example.com'`
    )
    expect(tokens).toEqual([{ redirect_to: '/living-is-a-project/assessment' }])
  })

  it('grants once however many times the reader passes', async () => {
    await bookCheck({ email: 'twice@example.com', questionId: 'q1', answer: 'begin' })
    await bookCheck({ email: 'twice@example.com', questionId: 'q2', answer: 'six' })
    expect(await liapEntitlements('twice@example.com')).toHaveLength(1)
  })

  it('refuses a wrong answer without creating anything or sending email', async () => {
    const res = await bookCheck({ email: 'guess@example.com', questionId: 'q1', answer: 'start' })
    expect(res.status).toBe(400)
    expect((await res.json()).wrong).toBe(true)
    expect(await db.query(`SELECT 1 FROM customers WHERE email = 'guess@example.com'`)).toEqual([])
    expect(sent).toEqual([])
  })

  it('refuses a request without the site Origin', async () => {
    const { POST } = await import('@/app/api/liap/book-check/route')
    const res = await POST(
      new Request(`${ORIGIN}/api/liap/book-check`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.9.9.9' },
        body: JSON.stringify({ email: 'x@example.com', questionId: 'q1', answer: 'begin' }),
      }) as never
    )
    expect(res.status).toBe(403)
  })

  it('rate limits repeated guessing from one address', async () => {
    const { POST } = await import('@/app/api/liap/book-check/route')
    const statuses: number[] = []
    for (let i = 0; i < 10; i++) {
      const res = await POST(
        new Request(`${ORIGIN}/api/liap/book-check`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Origin: ORIGIN, 'x-forwarded-for': '10.8.8.8' },
          body: JSON.stringify({ email: 'brute@example.com', questionId: 'q1', answer: `guess${i}` }),
        }) as never
      )
      statuses.push(res.status)
    }
    expect(statuses).toContain(429)
  })

  it('is closed when the LIAP section is off', async () => {
    delete process.env.FEATURE_LIAP
    const res = await bookCheck({ email: 'r@example.com', questionId: 'q1', answer: 'begin' })
    expect(res.status).toBe(404)
  })

  it('checks Turnstile, like the other public LIAP forms', () => {
    expect(read('app/api/liap/book-check/route.ts')).toContain('verifyTurnstile')
  })
})

describe('ask-a-person requests are emailed to the owner and approved from the email', () => {
  async function submitRequest(email = 'shop.buyer@example.com') {
    const { POST } = await import('@/app/api/liap/verify-preorder/route')
    return POST(
      jsonRequest('/api/liap/verify-preorder', {
        name: 'Shop Buyer',
        email,
        retailer: 'independent',
        orderRef: 'RCPT-1234',
      }) as never
    )
  }

  function linkFrom(text: string, label: 'Approve' | 'Reject'): URL {
    const match = text.match(new RegExp(`${label}: (\\S+)`))
    expect(match, `${label} link missing from owner email`).not.toBeNull()
    return new URL(match![1]!)
  }

  async function press(url: URL, overrides: Record<string, string> = {}) {
    const { POST } = await import('@/app/api/liap/verify-preorder/review/route')
    const form = new FormData()
    form.set('id', overrides.id ?? url.searchParams.get('id')!)
    form.set('action', overrides.action ?? url.searchParams.get('action')!)
    form.set('sig', overrides.sig ?? url.searchParams.get('sig')!)
    return POST(
      new Request(`${ORIGIN}/api/liap/verify-preorder/review`, {
        method: 'POST',
        headers: { Origin: ORIGIN },
        body: form,
      }) as never
    )
  }

  it('emails the owner the request with Approve and Reject links', async () => {
    expect((await submitRequest()).status).toBe(200)
    expect(sent).toHaveLength(1)
    expect(sent[0]!.to).toBe('info@wisergenerations.com')
    expect(sent[0]!.text).toContain('shop.buyer@example.com')
    expect(sent[0]!.text).toContain('RCPT-1234')
    expect(linkFrom(sent[0]!.text, 'Approve').pathname).toBe('/living-is-a-project/verify-preorder/review')
    linkFrom(sent[0]!.text, 'Reject')
  })

  it('approving unlocks the assessment and emails the reader a sign-in link, once', async () => {
    await submitRequest()
    const approve = linkFrom(sent[0]!.text, 'Approve')

    const res = await press(approve)
    expect(res.status).toBe(303)
    expect(res.headers.get('location')).toContain('done=approved')
    expect(await liapEntitlements('shop.buyer@example.com')).toEqual([{ source_type: 'sponsorship' }])
    expect(sent[1]!.to).toBe('shop.buyer@example.com')
    expect(sent[1]!.text).toContain('/api/access/login?token=')

    const again = await press(approve)
    expect(again.headers.get('location')).toContain('done=already')
    expect(await liapEntitlements('shop.buyer@example.com')).toHaveLength(1)
    expect(sent).toHaveLength(2)
  })

  it('rejecting unlocks nothing and emails nobody', async () => {
    await submitRequest()
    const res = await press(linkFrom(sent[0]!.text, 'Reject'))
    expect(res.headers.get('location')).toContain('done=rejected')
    expect(await liapEntitlements('shop.buyer@example.com')).toEqual([])
    expect(sent).toHaveLength(1)
  })

  it('refuses a forged, altered or swapped link', async () => {
    await submitRequest()
    const approve = linkFrom(sent[0]!.text, 'Approve')
    const reject = linkFrom(sent[0]!.text, 'Reject')

    expect((await press(approve, { sig: 'forged' })).status).toBe(403)
    // A reject signature cannot be turned into an approval.
    expect((await press(approve, { sig: reject.searchParams.get('sig')! })).status).toBe(403)
    expect((await press(approve, { id: '00000000-0000-0000-0000-000000000000' })).status).toBe(403)
    expect(await liapEntitlements('shop.buyer@example.com')).toEqual([])
  })

  it('opening the email link changes nothing; only the button does', () => {
    const page = read('app/living-is-a-project/verify-preorder/review/page.tsx')
    expect(page).not.toContain('reviewVerification')
    expect(page).toContain('method="post"')
  })
})
