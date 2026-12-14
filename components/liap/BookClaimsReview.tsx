'use client'

import { useState } from 'react'

export interface ClaimRow {
  id: string
  who: string
  email: string
  where: string
  orderRef: string
  submitted: string
}

type Outcome = { kind: 'approved' | 'declined'; emailed: boolean } | { kind: 'error'; message: string }

export function BookClaimsReview({ ownerKey, claims }: { ownerKey: string; claims: ClaimRow[] }) {
  const [outcome, setOutcome] = useState<Record<string, Outcome>>({})
  const [busy, setBusy] = useState<string | null>(null)

  async function review(id: string, action: 'approve' | 'decline') {
    if (action === 'decline' && !window.confirm('Decline this claim? They will be emailed asking for a receipt or the book code.')) return
    setBusy(id)
    const res = await fetch('/api/liap/book-claims', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: ownerKey, id, action }),
    }).catch(() => null)
    const data = res ? ((await res.json().catch(() => ({}))) as { error?: string; emailed?: boolean }) : {}
    setOutcome((o) => ({
      ...o,
      [id]: res?.ok
        ? { kind: action === 'approve' ? 'approved' : 'declined', emailed: data.emailed === true }
        : { kind: 'error', message: data.error ?? 'Could not reach the site. Check your connection and try again.' },
    }))
    setBusy(null)
  }

  if (claims.length === 0) {
    return <p className="rounded-2xl border border-[#EADFC8] p-5 text-sm">No claims are waiting. You&rsquo;ll get an email when one comes in.</p>
  }

  return (
    <div className="flex flex-col gap-4">
      {claims.map((c) => {
        const o = outcome[c.id]
        const done = o && o.kind !== 'error'
        return (
          <div key={c.id} className="rounded-2xl border border-[#EADFC8] p-5">
            <p className="font-semibold text-[#001B3A]">{c.who}</p>
            <p className="text-sm">{c.email}</p>
            <p className="mt-2 text-sm">
              Bought from <strong>{c.where}</strong> &middot; Order number <strong>{c.orderRef}</strong>
            </p>
            <p className="text-xs text-[#5A5F70]">Sent {c.submitted}</p>

            {done ? (
              <p className={`mt-4 rounded-lg px-4 py-3 text-sm font-semibold ${o.kind === 'approved' ? 'bg-emerald-50 text-emerald-900' : 'bg-gray-100 text-[#1E2F55]'}`}>
                {o.kind === 'approved' ? 'Approved. Their Assessment is unlocked.' : 'Declined.'}{' '}
                {o.emailed ? 'They have been emailed.' : 'The email did not send, so please email them yourself.'}
              </p>
            ) : (
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  disabled={busy === c.id}
                  onClick={() => review(c.id, 'approve')}
                  className="rounded-xl bg-[#C9A227] px-6 py-3 font-bold text-[#001B3A] disabled:opacity-60"
                >
                  {busy === c.id ? 'Working…' : 'Approve and email them'}
                </button>
                <button
                  type="button"
                  disabled={busy === c.id}
                  onClick={() => review(c.id, 'decline')}
                  className="rounded-xl border border-[#1E2F55] px-6 py-3 font-semibold text-[#1E2F55] disabled:opacity-60"
                >
                  Decline
                </button>
              </div>
            )}
            {o?.kind === 'error' && <p role="alert" className="mt-3 text-sm text-red-700">{o.message}</p>}
          </div>
        )
      })}
    </div>
  )
}
