import { recordAuditEvent } from '@/lib/audit'
import { issueLoginToken, type LoginProduct } from '@/lib/auth/login-token'
import { programLogin, loginEmailHtml, loginEmailText } from '@/lib/auth/program-login'

// ---------------------------------------------------------------------------
// Sending a sign-in link, and sending any other plain transactional email.
//
// Lifted out of app/api/access/login/route.ts unchanged so that a second
// caller — the LIAP book check, and the owner's preorder review — sends the
// same email through the same provider, with the same failure auditing,
// rather than growing its own copy that drifts.
// ---------------------------------------------------------------------------

const FROM =
  process.env.MAGIC_LINK_FROM_EMAIL ||
  process.env.RESEND_FROM_EMAIL ||
  'info@wisergenerations.com'

export interface EmailMessage {
  subject: string
  html: string
  text: string
}

async function sendViaResend(apiKey: string, toEmail: string, message: EmailMessage): Promise<number> {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: `Wiser Generations <${FROM}>`,
      to: [toEmail],
      subject: message.subject,
      html: message.html,
      text: message.text,
    }),
  })
  return res.status
}

async function sendViaMandrill(apiKey: string, toEmail: string, message: EmailMessage): Promise<number> {
  const res = await fetch('https://mandrillapp.com/api/1.0/messages/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      key: apiKey,
      message: {
        from_email: FROM,
        from_name: 'Wiser Generations',
        to: [{ email: toEmail, type: 'to' }],
        subject: message.subject,
        html: message.html,
        text: message.text,
      },
    }),
  })
  return res.status
}

/**
 * Sends one email. Never throws: a failure is logged and audited, because the
 * caller has usually already done the thing the email reports.
 */
export async function sendEmail(toEmail: string, message: EmailMessage): Promise<boolean> {
  const resendKey = process.env.RESEND_API_KEY
  const mandrillKey = process.env.MANDRILL_API_KEY
  const provider = resendKey ? 'resend' : mandrillKey ? 'mandrill' : null

  if (!provider) {
    console.warn('[email] no email provider configured; message not sent')
    await recordAuditEvent({
      eventType: 'login.email_failed',
      metadata: { result: 'no_provider_configured' },
    })
    return false
  }

  try {
    const status =
      provider === 'resend'
        ? await sendViaResend(resendKey!, toEmail, message)
        : await sendViaMandrill(mandrillKey!, toEmail, message)

    if (status < 200 || status >= 300) {
      console.error(`[email] ${provider} rejected the send: HTTP ${status}`)
      await recordAuditEvent({
        eventType: 'login.email_failed',
        metadata: { result: `${provider}_http_${status}` },
      })
      return false
    }
    return true
  } catch (err) {
    console.error(`[email] ${provider} send threw:`, err)
    await recordAuditEvent({
      eventType: 'login.email_failed',
      metadata: { result: `${provider}_unreachable` },
    })
    return false
  }
}

export function siteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL || 'https://www.wisergenerations.com'
}

/** The sign-in email for a program, built from its owner-approved wording. */
export function magicLinkMessage(
  product: LoginProduct,
  loginUrl: string,
  firstName: string | null
): EmailMessage {
  return {
    subject: programLogin(product).emailSubject,
    html: loginEmailHtml(product, loginUrl, firstName),
    text: loginEmailText(product, loginUrl, firstName),
  }
}

/** Issues a one-time sign-in link for `email` and emails it. */
export async function sendSignInLink(input: {
  email: string
  product: LoginProduct
  firstName?: string | null
  redirectTo?: string | null
}): Promise<boolean> {
  const { token } = await issueLoginToken({
    email: input.email,
    product: input.product,
    redirectTo: input.redirectTo ?? undefined,
  })
  return sendEmail(
    input.email,
    magicLinkMessage(input.product, `${siteUrl()}/api/access/login?token=${token}`, input.firstName ?? null)
  )
}
