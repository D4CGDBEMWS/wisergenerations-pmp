'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { useTurnstile } from '@/components/useTurnstile'

// ---------------------------------------------------------------------------
// The book access check form. One question about the book, one email address.
// A correct answer unlocks the assessment and emails a sign-in link; the
// reader is told to check their inbox, nothing more.
// ---------------------------------------------------------------------------

interface Props {
  questionId: string
  prompt: string
  hint?: string
}

const INPUT =
  'mt-2 min-h-[48px] w-full rounded-lg border border-gray-300 px-4 text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy'

export function BookCheckForm({ questionId, prompt, hint }: Props) {
  const turnstileRef = useRef<HTMLDivElement>(null)
  const { token, reset, required } = useTurnstile(turnstileRef)

  const [email, setEmail] = useState('')
  const [answer, setAnswer] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState<string | null>(null)
  const [fallback, setFallback] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (required && !token) {
      setError('Please complete the verification check below before continuing.')
      return
    }

    setState('sending')
    try {
      const res = await fetch('/api/liap/book-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, answer, questionId, turnstileToken: token }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error ?? 'Something went wrong. Please try again.')
        setFallback(Boolean(data.fallback))
        setState('idle')
        reset()
        return
      }
      setState('sent')
    } catch {
      setError('You appear to be offline. Please try again once reconnected.')
      setState('idle')
      reset()
    }
  }

  if (state === 'sent') {
    return (
      <div role="status" className="mt-10 rounded-xl border-l-4 border-emerald-600 bg-emerald-50 p-5">
        <h2 className="text-lg font-bold text-emerald-900">You&rsquo;re in. Check your email.</h2>
        <p className="mt-2 leading-relaxed text-emerald-900">
          We&rsquo;ve unlocked your Life Project-Ready&trade; Assessment and sent a secure sign-in
          link to <strong>{email}</strong>. Open it on this device to start.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-emerald-900">
          Nothing there after a few minutes? Check your spam or promotions folder, or{' '}
          <Link href="/living-is-a-project/access" className="font-semibold underline">
            send a new link
          </Link>
          .
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="mt-10 space-y-6" noValidate>
      {error && (
        <div role="alert" className="rounded-lg border-l-4 border-red-600 bg-red-50 p-4 text-sm font-medium text-red-800">
          {error}
          {fallback && (
            <>
              {' '}
              <Link href="/living-is-a-project/verify-preorder" className="font-semibold underline">
                Ask a person instead
              </Link>
              .
            </>
          )}
        </div>
      )}

      <div>
        <label htmlFor="bc-answer" className="block font-semibold text-navy">
          {prompt}
        </label>
        {hint && (
          <p id="bc-answer-hint" className="mt-1 text-sm text-gray-500">
            {hint}
          </p>
        )}
        <input
          id="bc-answer"
          type="text"
          required
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby={hint ? 'bc-answer-hint' : undefined}
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          className={INPUT}
        />
      </div>

      <div>
        <label htmlFor="bc-email" className="block font-semibold text-navy">
          Your email address
        </label>
        <p id="bc-email-hint" className="mt-1 text-sm text-gray-500">
          We&rsquo;ll unlock the assessment on this address and send your sign-in link here.
        </p>
        <input
          id="bc-email"
          type="email"
          required
          autoComplete="email"
          aria-describedby="bc-email-hint"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={INPUT}
        />
      </div>

      <div ref={turnstileRef} className="min-h-[65px]" />

      <button
        type="submit"
        disabled={state === 'sending'}
        className="inline-flex min-h-[52px] w-full items-center justify-center rounded-xl bg-navy px-8 font-bold text-white transition-colors hover:bg-brand-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:opacity-60 sm:w-auto"
      >
        {state === 'sending' ? 'Checking…' : 'Unlock my assessment'}
      </button>
    </form>
  )
}
