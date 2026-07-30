# Coachly — API Reference

Coachly has no traditional REST server. Its "API" is three layers, all built in this repo:

1. **Edge Functions** — HTTP endpoints on Supabase (payments + notifications).
2. **Postgres RPCs** — callable functions via `supabase.rpc(...)`.
3. **Data API helpers** — typed functions in `src/lib` that wrap Supabase table calls (RLS-protected).

This reference is generated from the code in `supabase/functions/`, `supabase/migrations/`, and `src/lib/`.

---

## 1. Edge Functions (HTTP)

Base URL: `https://<project-ref>.supabase.co/functions/v1`

### `POST /create-razorpay-order`
Creates a Razorpay order for a fee invoice and records a pending payment.

- **Auth:** requires a valid user JWT (Authorization: Bearer <token>).
- **Body:** `{ "invoice_id": "<uuid>" }`
- **200:** `{ "orderId": string, "amount": number, "currency": "INR", "keyId": string }`
- **Errors:** `400` missing invoice_id · `404` invoice not found · `409` already paid · `502` Razorpay error

```ts
const { data } = await supabase.functions.invoke("create-razorpay-order", {
  body: { invoice_id },
});
// hand data.orderId + data.keyId to Razorpay Checkout
```

---

### `POST /razorpay-webhook`
Called by **Razorpay** (not your client). The only trusted source for marking invoices paid.

- **Auth:** none (deployed with `--no-verify-jwt`); instead verifies the
  `x-razorpay-signature` header via HMAC-SHA256 using `RAZORPAY_WEBHOOK_SECRET`.
- **Events handled:** `payment.captured`, `payment.failed`
- **Effect:** updates `payments.status` and recomputes `fee_invoices.amount_paid` + `status` (`paid`/`partial`).
- **200:** `ok` · **401:** invalid signature

> Configure in Razorpay Dashboard → Webhooks with the URL above.

---

### `POST /notify`
Sends an SMS or WhatsApp message via MSG91.

- **Auth:** requires a valid user JWT.
- **Body:** `{ "to": string | string[], "message": string, "channel"?: "sms" | "whatsapp" }`
- **200:** `{ "ok": true, ... }` (in dev without `MSG91_AUTH_KEY` it returns `{ ok: true, skipped: true }`)
- **Errors:** `400` missing fields · `502` provider error

```ts
await supabase.functions.invoke("notify", {
  body: { to: guardianPhone, message: "Arjun was absent today.", channel: "whatsapp" },
});
```

---

## 2. Postgres RPCs

Call with `supabase.rpc(name, args)`.

### `create_institute(p_name, p_slug, p_phone?, p_email?) → uuid`
Creates an institute and promotes the current user to its **admin** (atomic). Used in owner onboarding.

- **Auth:** authenticated user (raises if not).
- **Returns:** the new `institute_id`.

```ts
const { data: instituteId } = await supabase.rpc("create_institute", {
  p_name: "Sunrise Academy", p_slug: "sunrise-academy",
});
```

Helper wrappers (`src/lib/auth.ts`): `createInstitute({ name, slug, phone?, email? })`.

---

## 3. Data API helpers (`src/lib`)

Typed wrappers over Supabase tables. All calls are scoped to the caller's institute by **RLS**. Import from `@/lib/api` (or `@/lib/auth` for auth).

### Auth — `src/lib/auth.ts`
| Function | Description |
|----------|-------------|
| `signUp({ email, password, fullName, phone?, role?, instituteId? })` | Sign up; trigger creates the profile |
| `signIn(email, password)` | Email/password login |
| `signInWithOtp(phone)` / `verifyOtp(phone, token)` | Phone OTP login |
| `signOut()` | Log out |
| `getMyProfile()` | Current user's `profiles` row (role + institute_id) |
| `createInstitute({ name, slug, phone?, email? })` | Create institute + become admin |

### Students & Batches — `src/lib/api/students.ts`
| Function | Description |
|----------|-------------|
| `listStudents(instituteId, search?)` | List/search students |
| `getStudent(id)` | Single student |
| `createStudent(instituteId, input)` | Create student |
| `updateStudent(id, input)` / `deleteStudent(id)` | Update / delete |
| `bulkCreateStudents(instituteId, rows)` | CSV bulk import |
| `listBatches(instituteId)` | List batches |
| `createBatch / updateBatch / deleteBatch` | Batch CRUD |
| `listBatchStudents(batchId)` | Students in a batch |
| `addStudentToBatch / removeStudentFromBatch` | Manage enrollment |
| `addTeacherToBatch(instituteId, batchId, teacherId)` | Assign teacher |

### Courses & Lessons — `src/lib/api/courses.ts`
| Function | Description |
|----------|-------------|
| `listCourses(instituteId, status?)` | List courses (optionally by status) |
| `createCourse / updateCourse / deleteCourse` | Course CRUD |
| `listLessons(courseId)` | Lessons in a course (ordered) |
| `createLesson / updateLesson / deleteLesson` | Lesson CRUD |
| `reorderLessons(orders)` | Persist drag-and-drop order |
| `uploadAttachment(instituteId, file)` | Upload to Storage, returns public URL |

### Tests / Assessments — `src/lib/api/tests.ts`
| Function | Description |
|----------|-------------|
| `listTests(instituteId)` | List tests |
| `getTestWithQuestions(testId)` | Test + ordered questions |
| `createTest / updateTest` | Test CRUD |
| `createQuestion / updateQuestion / deleteQuestion` | Question CRUD |
| `startAttempt(instituteId, testId, studentId)` | Start/resume an attempt |
| `saveAnswers(attemptId, answers)` | Autosave answers |
| `autoGrade(questions, answers, negativeMarking?)` | Pure client-side grader → `{ score, maxScore, hasSubjective }` |
| `submitAttempt(attemptId, answers, score, maxScore, graded)` | Submit + record score |
| `testLeaderboard(testId)` | Ranked attempts for a test |

### Attendance — `src/lib/api/attendance.ts`
| Function | Description |
|----------|-------------|
| `markAttendance(instituteId, batchId, sessionDate, marks, markedBy?)` | Upsert attendance for a batch/date |
| `getBatchAttendance(batchId, sessionDate)` | Attendance for a batch on a date |
| `studentAttendanceSummary(studentId)` | `{ total, present, percentage }` |

### Fees & Payments — `src/lib/api/fees.ts`
| Function | Description |
|----------|-------------|
| `listFeePlans(instituteId)` | List fee plans |
| `createFeePlan(instituteId, input)` | Create a fee plan |
| `listInvoices(instituteId, studentId?)` | List invoices |
| `assignFeePlan(instituteId, studentId, plan, firstDueDate)` | Generate invoices per installment |
| `updateInvoice(id, input)` | Update an invoice |
| `createRazorpayOrder(invoiceId)` | Invoke the order edge function |
| `outstandingDues(instituteId)` | Total dues (dashboards) |
| `collectedThisMonth(instituteId)` | Captured payments this month (dashboards) |

---

## Data model & security

- Every table has `institute_id`; **Row Level Security** restricts rows to the caller's institute.
- Write access is role-based: admins manage students/batches/fees; staff (admin+teacher) manage academics; students write only their own `test_attempts`.
- Full schema + policies: [`../supabase/schema.sql`](../supabase/schema.sql) · types: [`../src/types/database.types.ts`](../src/types/database.types.ts).
