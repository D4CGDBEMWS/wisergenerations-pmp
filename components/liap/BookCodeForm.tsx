'use client'

import { useRef, useState } from 'react'
import { useTurnstile } from '@/components/useTurnstile'

// ---------------------------------------------------------------------------
// Lane C: the code printed on page 12 of the book.
//
// Two steps the reader never sees as two: the code is redeemed, then the
// normal LIAP sign-in sends the secure link. There is still only one way into
// the Assessment, and it is that link.
// ---------------------------------------------------------------------------

const INPUT =
  'mt-2 min-h-[48px] w-full rounded-lg border border-gray-300 px-4 text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy'

export function BookCodeForm() {
  const turnstileRef = useRef<HTMLDivElement>(null)
  const { token, reset, required } = useTurnstile(turnstileRef)

  const [form, setForm] = useState({ name: '', email: '', code: '' })
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState<string | null>(null)

  function set(field: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [field]: value }))
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    const email = form.email.trim().toLowerCase()
    if (!email) return setError('Please enter your email address.')
    if (!form.code.trim()) return setError('Please enter the code from page 12 of your book.')
    if (required && !token) return setError('Please complete the verification check below.')

    setState('sending')
    try {
      const res = await fetch('/api/liap/book-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, email, turnstileToken: token }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.error ?? 'We could not unlock that. Please check the code and try again.')
        setState('idle')
        reset()
        return
      }
      // Unlocked. Send the secure link through the normal LIAP sign-in.
      await fetch('/api/access/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, program: 'liap' }),
      }).catch(() => undefined)
      setState('sent')
    } catch {
      setError('You appear to be offline. Please try again once reconnected.')
      setState('idle')
      reset()
    }
  }

  if (state === 'sent') {
    return (
      <div role="status" className="mt-8 rounded-xl border-l-4 border-emerald-600 bg-emerald-50 p-5">
        <h2 className="font-bold text-emerald-900">Your Assessment is unlocked.</h2>
        <p className="mt-2 text-sm leading-relaxed text-emerald-900">
          Check your inbox for a secure link to begin. The link works once and expires in 15
          minutes. If it expires, you can always ask for a new one at{' '}
          <a href="/living-is-a-project/access" className="font-semibold underline underline-offset-4">
            wisergenerations.com/living-is-a-project/access
          </a>
          .
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-6" noValidate>
      {error && (
        <div role="alert" className="rounded-lg border-l-4 border-red-600 bg-red-50 p-4 text-sm font-medium text-red-800">
          {error}
        </div>
      )}

      <div>
        <label htmlFor="bc-code" className="block font-semibold text-navy">
          Book code <span className="font-normal text-gray-500">(page 12 of your book)</span>
        </label>
        <input
          id="bc-code"
          type="text"
          required
          autoComplete="off"
          autoCapitalize="characters"
          value={form.code}
          onChange={(e) => set('code', e.target.value)}
          className={`${INPUT} uppercase tracking-wider`}
        />
      </div>

      <div>
        <label htmlFor="bc-name" className="block font-semibold text-navy">
          Your name
        </label>
        <input
          id="bc-name"
          type="text"
          autoComplete="name"
          value={form.name}
          onChange={(e) => set('name', e.target.value)}
          className={INPUT}
        />
      </div>

      <div>
        <label htmlFor="bc-email" className="block font-semibold text-navy">
          Email address <span className="font-normal text-gray-500">(required)</span>
        </label>
        <p id="bc-email-hint" className="mt-1 text-sm text-gray-500">
          Your Assessment is unlocked on this address, and your secure link goes here.
        </p>
        <input
          id="bc-email"
          type="email"
          required
          autoComplete="email"
          aria-describedby="bc-email-hint"
          value={form.email}
          onChange={(e) => set('email', e.target.value)}
          className={INPUT}
        />
      </div>

      <div ref={turnstileRef} className="min-h-[65px]" />

      <button
        type="submit"
        disabled={state === 'sending'}
        className="w-full rounded-xl bg-gold px-6 py-4 text-base font-bold uppercase tracking-wide text-navy transition-colors disabled:opacity-60"
      >
        {state === 'sending' ? 'Unlocking…' : 'Unlock my Assessment'}
      </button>
    </form>
  )
}
