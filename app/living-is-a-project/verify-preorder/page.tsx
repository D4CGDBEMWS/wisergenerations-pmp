import Link from 'next/link'
import { VerifyPreorderForm } from '@/components/liap/VerifyPreorderForm'

export const metadata = {
  title: 'Ask us to unlock your assessment | Wiser Generations',
  description: 'Got Living Is a Project…Are You Ready? somewhere else? Ask us to unlock your assessment.',
}

// ---------------------------------------------------------------------------
// §25. For customers who preordered somewhere other than here.
//
// The page is honest that this is reviewed by a person and takes time. A form
// that implied instant access and then did not deliver it would generate
// exactly the support load it was meant to avoid.
// ---------------------------------------------------------------------------

export default function VerifyPreorderPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-14 sm:px-8 sm:py-20">
      <h1 className="text-3xl font-bold leading-tight text-navy sm:text-4xl">
        Ask a person to unlock it
      </h1>
      <p className="mt-4 leading-relaxed text-gray-700">
        The Life Project-Ready™ Assessment comes with every copy of{' '}
        <em>Living Is a Project&hellip;Are You Ready?</em>, wherever you got it. Have the book with
        you? <Link href="/living-is-a-project/activate" className="font-semibold text-navy underline">Answer one question from it</Link>{' '}
        and you&rsquo;re in right away. Otherwise, send us the details below.
      </p>
      <p className="mt-3 text-sm leading-relaxed text-gray-500">
        A person checks each one, so this is not instant. We&rsquo;ll email you when it&rsquo;s
        done, usually within two business days.
      </p>

      <VerifyPreorderForm />
    </main>
  )
}
