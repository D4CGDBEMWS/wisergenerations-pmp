import CONFIG from '@/content/config/book-check.json'

// ---------------------------------------------------------------------------
// The book access check. Owner ruling, 11 December 2026.
//
// A reader who got Living Is a Project somewhere other than this website —
// a bookshop, Amazon, an event, a gift — answers one question that only
// someone holding the book can answer, and is let in at once. No order
// number, no waiting for a person.
//
// The trade-off was chosen knowingly: somebody who borrowed a copy can also
// pass. What it buys is that no reader waits, and the owner reviews nothing.
//
// What passing grants is narrow. The answer unlocks the assessment for the
// email address given, and the reader still has to click the sign-in link
// sent to that address. So a correct answer cannot be used to get into anyone
// else's account, and cannot reveal whether an address is already a customer.
//
// The questions and answers live in content/config/book-check.json so the
// owner can change them without a developer. An unconfigured question (no
// answers) is skipped; with none configured the check reports itself
// unavailable and the page offers the ask-a-person form instead.
// ---------------------------------------------------------------------------

export interface BookQuestion {
  id: string
  prompt: string
  hint?: string
  answers: string[]
}

interface RawQuestion {
  id?: unknown
  prompt?: unknown
  hint?: unknown
  answers?: unknown
}

/**
 * Lower-case, accents removed, anything that is not a letter or digit turned
 * into a space, runs of spaces collapsed. "  Chapter-One! " → "chapter one".
 */
export function normalizeAnswer(raw: string): string {
  return raw
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[‘’']/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/** Questions that can actually be answered: id, prompt and at least one answer. */
export function configuredQuestions(raw: readonly RawQuestion[] = CONFIG.questions as RawQuestion[]): BookQuestion[] {
  const seen = new Set<string>()
  const out: BookQuestion[] = []
  for (const q of raw) {
    const id = typeof q.id === 'string' ? q.id.trim() : ''
    const prompt = typeof q.prompt === 'string' ? q.prompt.trim() : ''
    const answers = Array.isArray(q.answers)
      ? q.answers.filter((a): a is string => typeof a === 'string').map(normalizeAnswer).filter(Boolean)
      : []
    if (!id || !prompt || answers.length === 0 || seen.has(id)) continue
    seen.add(id)
    out.push({
      id,
      prompt,
      hint: typeof q.hint === 'string' && q.hint.trim() ? q.hint.trim() : undefined,
      answers,
    })
  }
  return out
}

/** True when at least one question is ready to be asked. */
export function bookCheckAvailable(): boolean {
  return configuredQuestions().length > 0
}

/**
 * The question to show. Random, so a reader who reloads may get a different
 * one, which makes a shared answer slightly less useful. The answers are
 * never part of what is returned to the page.
 */
export function pickQuestion(random: () => number = Math.random): Pick<BookQuestion, 'id' | 'prompt' | 'hint'> | null {
  const questions = configuredQuestions()
  if (questions.length === 0) return null
  const q = questions[Math.floor(random() * questions.length) % questions.length]!
  return { id: q.id, prompt: q.prompt, hint: q.hint }
}

/** Whether `answer` is accepted for question `questionId`. Unknown ids never pass. */
export function checkAnswer(questionId: string, answer: string, questions: BookQuestion[] = configuredQuestions()): boolean {
  const q = questions.find((candidate) => candidate.id === questionId)
  if (!q) return false
  const given = normalizeAnswer(answer)
  return given.length > 0 && q.answers.includes(given)
}
