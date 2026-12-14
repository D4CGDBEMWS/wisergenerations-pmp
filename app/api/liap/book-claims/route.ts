import { NextRequest, NextResponse } from 'next/server'
import { checkOrigin, rateLimit } from '@/lib/api-guard'
import { isEnabled } from '@/lib/flags'
import { ownerKeyValid } from '@/lib/liap/workshop-service'
import { approveClaim, declineClaim } from '@/lib/liap/book-claims'

// Owner-only: approve or decline a book claim. Authorised by the same private
// owner key as the Workshop replays page (WORKSHOP_ADMIN_KEY).

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest): Promise<NextResponse> {
  if (!isEnabled('LIAP')) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
  const originBlock = checkOrigin(req)
  if (originBlock) return originBlock
  const rateBlock = await rateLimit(req, 'liap-book-claims', { limit: 60, windowMs: 10 * 60_000 })
  if (rateBlock) return rateBlock

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null
  if (!ownerKeyValid(body?.key)) return NextResponse.json({ error: 'Not found.' }, { status: 404 })

  const id = String(body?.id ?? '')
  const action = body?.action
  if (action !== 'approve' && action !== 'decline') {
    return NextResponse.json({ error: 'Choose approve or decline.' }, { status: 400 })
  }

  try {
    const result = action === 'approve' ? await approveClaim(id) : await declineClaim(id)
    if (!result.ok) {
      return NextResponse.json({ error: 'That claim was already decided or no longer exists. Refresh the page.' }, { status: 409 })
    }
    return NextResponse.json({ ok: true, emailed: result.emailed })
  } catch (err) {
    console.error('[liap/book-claims] review failed:', err)
    return NextResponse.json({ error: 'Something went wrong. Nothing was sent. Please try again.' }, { status: 503 })
  }
}
