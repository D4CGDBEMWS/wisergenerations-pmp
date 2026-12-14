import { timingSafeEqual } from 'crypto'

// ---------------------------------------------------------------------------
// The book code. Owner ruling, 14 December 2026.
//
// Page 12 of Living Is a Project…Are You Ready?™ prints one code. A reader who
// enters it with their email gets the Life Project-Ready™ Assessment at once,
// wherever they bought the book.
//
// ── WHY ONE CODE AND NOT ONE PER COPY ──────────────────────────────────────
//
// The book is printed on demand. Every copy is identical, so a code unique to
// each copy cannot be printed inside it. One shared code is the honest version
// of the promise on page 12.
//
// ── WHY IT LIVES IN AN ENVIRONMENT VARIABLE ────────────────────────────────
//
// A shared code can be passed around. If it is, the owner changes
// LIAP_BOOK_CODE in Vercel and redeploys; nothing else changes. Readers who
// already redeemed it keep their access, because access is an entitlement
// row, not the code. Unset means no code is accepted.
//
// The comparison ignores case, spaces and dashes, because a reader typing
// "legacy 2027" from a page should not be turned away.
// ---------------------------------------------------------------------------

/** "Legacy-2027 " -> "LEGACY2027". */
export function normalizeBookCode(input: unknown): string {
  return String(input ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
}

/** True when the configured code exists and the input matches it. */
export function matchesBookCode(
  input: unknown,
  configured: string | undefined = process.env.LIAP_BOOK_CODE
): boolean {
  const want = normalizeBookCode(configured)
  const got = normalizeBookCode(input)
  if (!want || got.length !== want.length) return false
  return timingSafeEqual(Buffer.from(got), Buffer.from(want))
}
