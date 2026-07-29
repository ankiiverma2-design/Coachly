# Coachly — Backend Integration Guide

Everything except the UI is built. This guide shows how to wire it all up so you **only build screens in Lovable** and call the ready-made helpers.

---

## What's already built (no coding needed from you)

| Layer | File(s) | What it does |
|-------|---------|--------------|
| Database | `supabase/schema.sql` | 16 tables + full RLS (tenant isolation) |
| Auth trigger | `supabase/migrations/0001_auth_profile_trigger.sql` | Auto-creates profile on signup + `create_institute` RPC |
| Types | `src/types/database.types.ts` | TypeScript types for every table |
| Client | `src/lib/supabase.ts` | Shared Supabase client |
| Auth helpers | `src/lib/auth.ts` | signUp / signIn / OTP / getMyProfile / createInstitute |
| Data API | `src/lib/api/*.ts` | Typed CRUD for students, batches, courses, tests, attendance, fees |
| Payments | `supabase/functions/create-razorpay-order`, `razorpay-webhook` | Razorpay order + verified webhook |
| Notifications | `supabase/functions/notify` | WhatsApp/SMS via MSG91 |

---

## Step-by-step setup

### 1. Apply the DB to your Supabase project

> **Using Lovable's built-in Supabase?** You don't need to create a new project.
> Just apply the schema to the project Lovable is connected to.

**Easiest — one paste:** open the Supabase **SQL Editor** and paste the entire
[`supabase/setup.sql`](../supabase/setup.sql) file, then **Run**. It contains the
schema + auth trigger + seed data merged in the correct order (idempotent).

```bash
# Or via CLI:
supabase login
supabase link --project-ref <your-ref>
supabase db push
```

### 2. Set secrets for edge functions
```bash
# Fill .env.local first (see .env.example), then:
supabase secrets set --env-file .env.local
```

### 3. Deploy edge functions
```bash
npm run functions:deploy
# (razorpay-webhook is deployed with --no-verify-jwt automatically)
```

### 4. Point Razorpay webhook to your function
In the Razorpay dashboard → Webhooks:
- URL: `https://<ref>.supabase.co/functions/v1/razorpay-webhook`
- Events: `payment.captured`, `payment.failed`
- Secret: same value as `RAZORPAY_WEBHOOK_SECRET`

### 5. Build the UI in Lovable
- Connect Lovable's **Supabase integration**.
- Copy `src/lib/` and `src/types/` into your Lovable project (or connect this repo).
- Follow `docs/LOVABLE_GUIDE.md` prompts — but tell Lovable to **use the existing helpers in `src/lib/api`** instead of writing its own Supabase calls.

---

## How the frontend calls the backend

Give Lovable this note so it uses your helpers:

> Use the pre-built helpers in `src/lib/api` and `src/lib/auth.ts`. Don't write raw Supabase queries. Get the current user's `institute_id` and `role` from `getMyProfile()`.

### Examples

**Sign up an institute owner + create the institute**
```ts
import { signUp, createInstitute } from "@/lib/auth";

await signUp({ email, password, fullName, role: "admin" });
// after email/session is active:
const { data: instituteId } = await createInstitute({ name, slug });
```

**List / create students**
```ts
import { listStudents, createStudent } from "@/lib/api";

const { data } = await listStudents(instituteId, search);
await createStudent(instituteId, { full_name: "Arjun", phone: "+9190..." });
```

**Run a test with auto-grading**
```ts
import { getTestWithQuestions, startAttempt, saveAnswers, autoGrade, submitAttempt } from "@/lib/api";

const { test, questions } = await getTestWithQuestions(testId);
const { data: attempt } = await startAttempt(instituteId, testId, studentId);
// ... on submit:
const { score, maxScore, hasSubjective } = autoGrade(questions.data!, answers, test.data!.negative_marking);
await submitAttempt(attempt!.id, answers, score, maxScore, !hasSubjective);
```

**Collect a fee (Razorpay)**
```ts
import { createRazorpayOrder } from "@/lib/api";

const { data } = await createRazorpayOrder(invoiceId);
// data = { orderId, amount, currency, keyId }
// → open Razorpay Checkout with these. The webhook marks it paid.
```

**Send a WhatsApp/SMS alert**
```ts
import { supabase } from "@/lib/supabase";

await supabase.functions.invoke("notify", {
  body: { to: guardianPhone, message: "Arjun was absent today.", channel: "whatsapp" },
});
```

---

## Security guarantees

- **RLS** means every query is automatically scoped to the caller's institute. Even if the frontend forgets a filter, users can't see other tenants' data.
- **Payments** are only marked paid by the signature-verified webhook — a malicious client can't fake a payment.
- **Secrets** (Razorpay/MSG91) live only in edge function secrets, never in the browser bundle.

---

## Storage buckets to create

In Supabase → Storage, create:
- `lesson-files` (public) — lesson attachments (used by `uploadAttachment`)
- `logos` (public) — institute logos
- `avatars` (public) — user avatars

That's it — build the screens, call the helpers, ship. 🚀
