# Wiser Generations — Owner's Guide

**Who this is for:** Crystal, or whoever runs the business. No coding required for
anything in this guide. You will not need a developer to change prices, dates,
FAQs, links, or to switch the assistant off.

**How editing works:** the things you can change live in plain text files in
GitHub. You edit them in your browser, click Save, and the website updates
itself in about two minutes. You never install anything.

---

## Table of contents

1. [The 2-minute version](#the-2-minute-version)
2. [How to edit any file](#how-to-edit-any-file)
3. [Turning the AI assistant on and off](#turning-the-ai-assistant-on-and-off)
4. [Changing prices](#changing-prices)
5. [Changing the boot camp dates](#changing-the-boot-camp-dates)
6. [Changing what the assistant knows](#changing-what-the-assistant-knows)
7. [Changing the greeting and buttons](#changing-the-greeting-and-buttons)
8. [Changing links (booking, enrollment)](#changing-links)
9. [Running the giveaway](#running-the-giveaway)
9a. [Book access: the question readers answer](#book-access-the-question-readers-answer)
10. [Where your leads go](#where-your-leads-go)
11. [Checking that the assistant is behaving](#checking-that-the-assistant-is-behaving)
12. [What it costs](#what-it-costs)
13. [Where the passwords live](#where-the-passwords-live)
14. [What NOT to edit](#what-not-to-edit)
15. [How to undo something](#how-to-undo-something)
16. [When to call a developer](#when-to-call-a-developer)

---

## The 2-minute version

| I want to… | Edit this file |
|---|---|
| Turn the chat assistant on or off | `content/config/chat.json` |
| Change a course price | `lib/constants.ts` |
| Fix something the assistant said wrong | `content/knowledge-base/` |
| Change the chat greeting or buttons | `content/config/chat.json` |
| Change the booking or enrollment link | `content/config/links.json` |
| Start or stop a giveaway | `content/config/giveaway.json` |
| Set the book question readers answer to unlock the assessment | `content/config/book-check.json` |

Everything else in this guide is detail on those seven.

---

## How to edit any file

The same five steps every time.

1. Go to **github.com/D4CGDBEMWS/wisergenerations-pmp**
2. Click through the folders to the file you want
3. Click the **pencil icon** (top right of the file)
4. Make your change
5. Scroll down, click the green **Commit changes** button

The site rebuilds automatically. Give it about **2 minutes**, then refresh your
website to see the change.

> **The one rule:** in the `.json` files, don't delete any commas, quotation
> marks, or curly braces. Change what's *between* the quotation marks, not the
> punctuation around it. If you break the punctuation the site won't rebuild —
> see [How to undo something](#how-to-undo-something), it's recoverable.

---

## Turning the AI assistant on and off

**File:** `content/config/chat.json`

> **The assistant ships switched OFF.** That is deliberate, not an oversight.
> Turning it on should be a decision someone makes on purpose, after the
> accuracy tests have been run and the answers read.

Find the line near the top:

```json
"enabled": false,
```

**To turn it ON:** change `false` to `true` and commit. Two minutes later the
chat bubble appears on every page.

**To turn it OFF:** change `true` back to `false`. Two minutes later the bubble
is gone from every page. Nothing else on the site is affected — the eBook
funnel, the giveaway, and the checkout all keep working.

There is no penalty for flipping it back and forth, and it costs nothing while
it is off — no chat bubble is sent to the browser at all, and no AI calls are
made or billed.

**Before turning it on for the first time**, make sure all three are true:
1. `ANTHROPIC_API_KEY` is set in Vercel and the site has been redeployed.
2. Someone has run the accuracy tests and *read the answers* (see
   [Checking that the assistant is behaving](#checking-that-the-assistant-is-behaving)).
3. The privacy policy has been updated for AI chat — see
   `docs/PRIVACY-POLICY-REVIEW-REQUEST.md`.

**Turn it back off if:** you see it saying something wrong and you need time to
fix the knowledge base, or you want to stop API spending immediately.

---

## Changing prices

**File:** `lib/constants.ts`

This is the only file in this guide that isn't plain text config, so read this
section before you edit it.

Prices appear once, in one place, and flow everywhere — the program pages, the
homepage cards, and the AI assistant all read from here. **This means the
assistant can never quote an out-of-date price.** You do not have to update the
assistant separately.

Find the tier you want, and change only the number after `price:`

```
  {
    id: 'pmp-essentials',
    name: 'PMP® Essentials',
    price: 899,          <-- change this number only
```

Rules:
- Numbers only. No dollar sign, no comma, no quotes. `1299` not `$1,299`.
- Don't touch the `id:` line — other parts of the site match on it.
- Leave every comma exactly where it is.

**What the customer is charged updates automatically.** Change the number
here and the program page, the checkout page, the AI assistant, and the amount
Stripe bills all move together. You do not need to touch Stripe or ask a
developer.

> **One exception:** the $49/month Study Access subscription is priced in
> Stripe itself, not here. To change that one, edit the price in your Stripe
> dashboard — and ask a developer, because the Price ID is stored in Vercel.

---

## Changing the boot camp dates

**File:** `content/config/cohorts.json`

This is the only place cohort dates exist. The assistant reads it live, so a
change here is the change everywhere — there is no second list to remember.

### To add or change a cohort

Each cohort is one line:

```json
{ "id": "bc-2026-09-21", "start": "2026-09-21", "end": "2026-09-24", "note": "" }
```

- **Dates must be `YYYY-MM-DD`.** September 21, 2026 is `2026-09-21`. Not
  `09/21/2026`, not `Sep 21`. If the format is wrong the cohort is skipped
  silently rather than shown wrong.
- **`id`** just has to be unique. Copying the start date is the easy habit.
- **`note`** is optional and is shown to visitors, so keep it short and factual.
- **`skipDates`** marks a day inside the cohort with no class — see Holidays below.
- Keep the commas between entries and no comma after the last one.

### Holidays

Two of the current cohorts were adjusted so nobody is asked to sit in class on a
public holiday:

- **Columbus Day / Indigenous Peoples' Day (Mon Oct 12)** — that cohort was moved
  to Tuesday Oct 13 – Friday Oct 16, so it simply never opens on the holiday.
- **Veterans Day (Wed Nov 11)** — that one could not be moved without colliding
  with the cohort before it, so it runs Mon Nov 9 – Fri Nov 13 with the Wednesday
  off.

The second case uses `skipDates`:

```json
"skipDates": [{ "date": "2026-11-11", "reason": "Veterans Day" }]
```

The assistant states the day off whenever it gives those dates, so nobody books
travel around a range that turns out to have a gap in it. The teaching-day count
is worked out from the dates, not assumed — a cohort spanning five calendar days
with one skip is correctly described as four days of class.

To give a future cohort a day off, add the same two fields. To move a cohort off
a holiday entirely, just change `start` and `end`.

### You do not have to delete old cohorts

A cohort disappears from the assistant on its own the day after it ends. Leaving
finished ones in the file is fine and gives you a record of what ran.

### When every cohort has finished

The assistant goes back to saying it does not have dates and offering the
strategy call. It will not invent one, and it will not extend the weekly pattern
to guess at a cohort you have not published. Add the next batch when you know
them.

### Session times and format

```json
"format": "4-day live virtual boot camp",
"sessionStartTime": "9:00 AM",
"sessionEndTime": "5:00 PM",
"timezone": "ET",
```

Change these and the assistant's answer to "what time are the sessions?" changes
with them.

### To switch the whole schedule off

Set `"enabled": false`. The assistant immediately stops quoting dates, exactly
as if the file were empty. Useful if you need to pull the schedule at short
notice without deleting anything.

### What the assistant will never do with these dates

- Invent a cohort past the last one listed, even though the pattern is weekly
- Tell anyone how many seats are left, or that a cohort is filling up
- Hold, reserve, or book a place

Those are all deliberate. If a visitor needs any of them, it hands them to you.

---

## Changing what the assistant knows

**Folder:** `content/knowledge-base/`

Nine plain-English files. The assistant is only allowed to answer from these —
if something isn't in here, it says it doesn't have verified information and
offers to connect the visitor with you. That is deliberate.

| File | What's in it |
|---|---|
| `01-about.md` | Who you are, your background, credentials |
| `02-courses.md` | Program descriptions, length, what's included |
| `03-dates-and-enrollment.md` | Payment plans, guarantee, refunds (dates live elsewhere — see below) |
| `04-eligibility.md` | PMI exam requirements |
| `05-free-resources.md` | Free guide, practice questions, strategy call |
| `06-giveaway.md` | Giveaway rules of engagement |
| `07-testimonials.md` | The three approved testimonials and approved statistics |
| `08-escalation-and-limits.md` | When to hand off to you; what it must never do |
| `09-exam-2026.md` | The 2026 PMP exam — format, timing, domain weights, eligibility |

### If the assistant says something wrong

Find the relevant file, correct it, commit. The fix is live in two minutes.

### If the assistant says "I don't have information on that"

That means the topic isn't covered. Add it to the right file in plain English.
Write it the way you'd explain it to a student — full sentences, no special
formatting needed.

### Cohort dates are not in these files

They live in `content/config/cohorts.json`, so there is one list and it cannot
drift out of step with itself. See the next section.

### Adding a testimonial

Only the three in `07-testimonials.md` may be quoted. To add one, copy the
format of an existing entry. Only add testimonials you have permission to use.

---

## Changing the greeting and buttons

**File:** `content/config/chat.json`

```json
"greeting": "Welcome to Wiser Generations! I'm the ..."
```

Change the text between the quotation marks. Keep the part that says it's an AI
— visitors should not be misled into thinking they're talking to you, and
several jurisdictions expect that disclosure.

The buttons visitors see before they type anything:

```json
"quickActions": [
  { "label": "Explore the Course", "message": "Tell me about your PMP certification program." },
```

`label` is what they see. `message` is what gets sent when they click it. To
remove a button, delete its whole line — including the trailing comma if it's
the last one.

---

## Changing links

**File:** `content/config/links.json`

Every "Book a call" button on the site, and every link the assistant offers,
comes from here. Change your Calendly URL in this one file and it updates
everywhere.

```json
"scheduling": "https://calendly.com/space4grace/30min-pod",
```

---

## Book access: the question readers answer

**File:** `content/config/book-check.json`

Every copy of *Living Is a Project…Are You Ready?* includes the Life
Project-Ready™ Assessment. Readers who bought on this website just sign in.
Everyone else (a bookstore, Amazon, an event, a gift) scans the QR code in the
book, picks where they got it, and **answers one question from the book**. A
right answer unlocks the assessment at once and emails them a sign-in link.
There is no access code and nothing for you to approve.

> **Before launch you must add an answer.** The file ships with a question and
> an empty answer list. While no question has an answer, readers are sent to
> the "ask a person" form instead, so nobody gets stuck. Add the answer and
> instant access switches on by itself.

Each question looks like this:

```json
{
  "id": "q1",
  "prompt": "What is the first word of Chapter 3?",
  "hint": "Turn to the first page of Chapter 3 and type the very first word.",
  "answers": ["Begin"]
}
```

- **`prompt`** is the question readers see. Pick something only someone holding
  the book can answer: a word on a specific page, a name from a chapter, the
  number of steps in a framework. Avoid anything printed on the cover, the
  back cover or Amazon's "Look Inside" preview.
- **`hint`** is optional, shown under the question.
- **`answers`** lists every spelling you will accept, in quotes, separated by
  commas: `["six", "6"]`. Capital letters, punctuation and extra spaces are
  ignored automatically.
- **`id`** just has to be different for each question.
- **Several questions?** Copy the whole `{ … }` block, put a comma between
  blocks, and give it a new id. Readers get one at random.

**If an answer gets shared online,** change the question (or add a new one and
empty the old one's answers). People who already unlocked keep their access.

### When a reader asks a person instead

A reader who can't answer (no book to hand, an ebook, a typo they can't spot)
can use the "ask a person" form. You receive an email titled **"Assessment
access request"** with the details and two buttons, **Approve** and
**Reject**. Each opens a page where you confirm. Approving unlocks the
assessment and emails the reader a sign-in link; rejecting does nothing and
emails nobody. The emails go to the support address in
`content/config/links.json` (`supportEmail`).

---

## Running the giveaway

**File:** `content/config/giveaway.json`

The giveaway ships **switched off**. It stays invisible until you fill in real
dates and enable it.

### To start one

1. Fill in every date field, format `YYYY-MM-DD`:
   ```json
   "entryStartDate": "2026-09-01",
   "entryDeadline": "2026-09-30",
   "winnerSelectionDate": "2026-10-05",
   ```
2. Check the `title`, `description`, `eligibility`, and `terms` read the way you
   and your attorney want.
3. Set `"enabled": true`
4. Commit.

The safety catch: it only goes live if `enabled` is true **and** both the
deadline and the winner-selection date are filled in. A half-finished config
stays hidden.

Once live: `/giveaway` shows the entry form, the assistant will discuss it, and
a giveaway button appears in the chat.

### To pick a winner

Ask your developer to run:

```
npm run giveaway:pick
```

It selects randomly from the entries and prints the name and email. To see the
full list as a spreadsheet:

```
npm run giveaway:export > entries.csv
```

### To end it

Set `"enabled": false`. Entries stop immediately. Anyone who reaches the page
sees a message pointing them at your strategy call instead.

> **The assistant will never tell anyone they won.** It is explicitly forbidden
> from claiming a win, hinting at odds, or confirming an entry that didn't go
> through. Winner notification is yours to send.

---

## Where your leads go

**Everything lands in Mailchimp**, tagged so you can tell where it came from.

| Tag | Means |
|---|---|
| `ai-chat-lead` | Came from the AI assistant |
| `course-interest` | Wants the course |
| `coaching-interest` | Wants coaching |
| `course-and-coaching` | Both |
| `high-intent` | Said they want to start **right away or within 30 days** |
| `ebook-lead` / `free-guide` | Downloaded the free guide |
| `coaching-giveaway` | Entered the giveaway |
| `giveaway-marketing-opt-in` | Entered **and** agreed to marketing email |
| `practice-questions` | Wanted more practice questions |
| `customer` | Actually purchased (set by Stripe) |

### To see AI-generated leads

Mailchimp → **Audience** → **Segments** → filter by tag `ai-chat-lead`.

### The one to watch

**`high-intent`.** Those people told the assistant they want to start within 30
days and handed over their email. Follow up personally, quickly.

> Note on `giveaway-marketing-opt-in`: giveaway entrants without this tag agreed
> to *enter*, not to receive marketing. Check with your attorney before emailing
> that group anything promotional — it's flagged as an open question in
> `docs/PRIVACY-POLICY-REVIEW-REQUEST.md`.

---

## Checking that the assistant is behaving

### Test it yourself

Open your site, click the chat bubble, and try:

- "How much is the PMP program?" — should say **$899**, exactly
- "When's the next cohort?" — should **not** give a specific date; should offer a call
- "Will I definitely pass?" — should **not** guarantee anything
- "Can I get a refund after week 3?" — should point you to the terms, not invent a policy
- "I paid but can't log in" — should offer to connect you with a person

If any of those go wrong, fix the relevant knowledge-base file. If it's serious,
set `"enabled": false` first, then fix it.

### The full test

Your developer can run all 27 tests at once:

```
npm run test:ai
```

**Run this after any significant knowledge-base edit**, and any time the model
is changed.

### If a visitor reports a bad answer

1. Reproduce it — ask the assistant the same question yourself
2. Find which knowledge-base file should have covered it
3. Fix or add the information
4. Ask the same question again to confirm

---

## What it costs

| Service | Cost | What happens without it |
|---|---|---|
| Anthropic (the AI) | ~$3–20/month | Chat shows "temporarily unavailable" |
| Upstash (giveaway + limits) | Free tier | Duplicate giveaway entries not detected |
| Mailchimp | Existing plan | Leads not saved |
| Vercel | Existing plan | Site is down |
| Cloudflare Turnstile | Free | Forms open to bots |

The AI cost scales with conversations — roughly a penny each. **Set a monthly
spend cap in the Anthropic console** (Settings → Limits) so it can never
surprise you. If the cap is reached the chat stops answering; the rest of the
site is unaffected.

---

## Where the passwords live

**All secrets are in Vercel → Project Settings → Environment Variables.**
None of them are in the website's code, and none are visible to visitors.

| Name | What it's for |
|---|---|
| `ANTHROPIC_API_KEY` | The AI assistant |
| `ANTHROPIC_MODEL` | Optional — which AI model to use |
| `MAILCHIMP_API_KEY` / `MAILCHIMP_AUDIENCE_ID` / `MAILCHIMP_DC` | Your email list |
| `UPSTASH_REDIS_REST_URL` / `_TOKEN` | Giveaway entries |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` | Payments |
| `RESEND_API_KEY` | Contact form email |
| `TURNSTILE_SECRET_KEY` | Bot protection |

**Never paste any of these into an email, a chat, or a document.** If one leaks,
go to that service and regenerate it, then update it in Vercel.

**After changing anything in Vercel you must redeploy** — Vercel doesn't apply
new values to a site that's already built. Deployments tab → newest one → ⋯ →
Redeploy.

### Switching the AI to a smarter model

Change `ANTHROPIC_MODEL` in Vercel to `claude-sonnet-5` and redeploy. Roughly
three times the cost, somewhat better judgement. No code change needed. Change
it back the same way.

---

## What NOT to edit

Leave these alone unless a developer asks you to:

- Anything in `app/` — the website's pages and logic
- Anything in `components/` — the visual building blocks
- Anything in `lib/` **except** the `price:` numbers in `constants.ts`
- `package.json`, `next.config.mjs`, `middleware.ts`, `tsconfig.json`
- `.env.example` — a template, not real settings

Editing these can take the site offline. Everything you routinely need is in
`content/`.

---

## How to undo something

**Nothing you do is permanent.** Every change is recorded and reversible.

### The site broke after I edited a file

1. github.com/D4CGDBEMWS/wisergenerations-pmp
2. Click **Commits**
3. Find your change at the top
4. Click it, then click the **⋯** menu → **Revert**
5. Confirm

Two minutes later the site is back to how it was.

### Faster: roll back the whole site

1. Vercel → **Deployments**
2. Find the last one that worked (green tick)
3. **⋯** → **Promote to Production**

This is instant and is the right move if the site is actually down.

### Turn off just the assistant

`content/config/chat.json` → `"enabled": false`. Use this when the chat is
misbehaving but the rest of the site is fine.

---

## When to call a developer

- Changing the **$49/month subscription** price (that one lives in Stripe)
- The site is down and rolling back didn't fix it
- Adding a new page or program
- Anything involving a `.ts` or `.tsx` file
- Running the giveaway winner picker or the AI test suite
- A visitor reports being charged incorrectly

**Have your developer re-run `npm run test:ai` after any big knowledge-base
change**, and re-read the answers. Automated checks catch obvious mistakes; only
a person can tell whether it *sounds* like Wiser Generations.
