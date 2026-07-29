# Coachly — Lovable Build Guide

This guide gives you **copy-paste prompts** to build the Coachly frontend in [Lovable](https://lovable.dev), wired to your Supabase backend. Build **one module per prompt** for best results — Lovable works better with focused, incremental prompts than one giant request.

---

## 0. Before you start

1. Create your Supabase project and run [`../supabase/schema.sql`](../supabase/schema.sql) (see `DATABASE_SCHEMA.md`).
2. In Lovable, connect the **Supabase integration** (Settings → Integrations → Supabase). This lets Lovable use your tables, Auth, and RLS directly.
3. Keep the [`PRD.md`](./PRD.md) open — paste relevant sections into Lovable when it needs product context.

> **Tip:** After each prompt, test the result, then start the next prompt referencing what already exists ("Building on the existing dashboard…").

---

## 1. Project kickoff prompt

```
Build "Coachly", a multi-tenant SaaS for coaching institutes in India.
Stack: React + Vite + TypeScript + Tailwind + shadcn/ui, connected to Supabase.
Design: clean, modern, mobile-first. Primary color deep indigo (#4F46E5),
accent amber. Rounded cards, soft shadows, generous whitespace. Use an
Inter/Poppins font. Include a collapsible sidebar layout for the dashboard.

Roles: super_admin, admin, teacher, student, parent (stored in the `profiles`
table, column `role`, plus `institute_id` for tenant scoping).

Create the app shell:
- Public marketing landing page (hero, features, pricing tiers ₹999/₹2,999/₹7,999, CTA).
- Auth pages (login, signup) using Supabase Auth (email/password + phone OTP).
- A role-aware dashboard layout with sidebar navigation that changes by role.
- A reusable protected-route wrapper that reads the user's profile/role.
```

---

## 2. Auth & onboarding prompt

```
Implement authentication with Supabase Auth:
- Signup flow: user signs up → creates an `institutes` row → their `profiles`
  row is set to role 'admin' and linked via institute_id.
- Login/logout with session persistence.
- An "invite member" screen where an admin invites teachers/students by
  email/phone and assigns a role.
- Redirect users to the correct dashboard based on their role after login.
Use the `profiles`, `institutes` tables. Respect RLS.
```

---

## 3. Student & batch management prompt

```
Build the Students and Batches module (admin + teacher access):
- Students list with search, filters, pagination; add/edit/delete student
  (fields: full_name, phone, email, guardian_name, guardian_phone, enrollment_no).
- Bulk import students via CSV.
- Batches list + create batch (name, description, start/end date).
- Batch detail page: assign/remove students (batch_students) and teachers
  (batch_teachers).
Use tables: students, batches, batch_students, batch_teachers. Enforce
institute_id scoping (RLS handles it — always insert institute_id).
```

---

## 4. Courses & content prompt

```
Build the Courses module (staff can edit, students can view published):
- Courses list + create/edit (title, description, status: draft/published/archived).
- Course detail with ordered lessons (drag to reorder → `position`).
- Lesson editor: rich text content, video_url, file attachment (Supabase Storage),
  publish/draft toggle.
- Student view: only published courses/lessons for their institute.
Tables: courses, lessons.
```

---

## 5. Test engine prompt ⭐

```
Build the Test/Assessment engine:
Admin/teacher:
- Create test (title, duration_minutes, total_marks, negative_marking, batch,
  start/end window, status).
- Question builder supporting types: mcq, multi_select, true_false, subjective.
  For objective, store options as JSON [{id,text}] and correct answer id(s).
  Include a `topic` field and `marks`.
Student:
- Test-taking screen with countdown timer, question navigation, autosave answers,
  and submit. Store attempt in `test_attempts` (answers JSON).
- Auto-grade objective questions on submit (apply negative_marking); mark
  subjective for manual grading.
Results:
- Student sees score + per-question correctness.
- Teacher sees batch leaderboard, average score, and topic-wise weak areas.
Tables: tests, questions, test_attempts.
```

---

## 6. Attendance prompt

```
Build Attendance (staff access):
- Select a batch + date → mark each student present/absent/late/excused.
- Save to `attendance` (unique per batch+student+session_date).
- Attendance report per student (percentage) and per batch (daily summary).
- On marking a student absent, queue a WhatsApp/SMS alert to guardian_phone
  (call a Supabase Edge Function `notify` — stub it for now).
Table: attendance.
```

---

## 7. Fees & payments prompt ⭐

```
Build Fee Management (admin) + student payment:
- Fee plans (name, amount, installments).
- Assign a plan to a student → generates fee_invoices (respect installments).
- Invoices list with status (pending/partial/paid/overdue) and due dates.
- Student/parent: "Pay now" → create Razorpay order via a Supabase Edge
  Function `create-razorpay-order`, open Razorpay checkout, then a webhook
  Edge Function `razorpay-webhook` verifies the signature and updates
  `payments` + `fee_invoices.amount_paid`/status.
- GST-style receipt (PDF/printable) after payment.
Tables: fee_plans, fee_invoices, payments.
NEVER mark an invoice paid from the client — only via the verified webhook.
```

---

## 8. Dashboards & analytics prompt

```
Build role-specific dashboards:
- Admin: KPI cards (total students, active batches, this-month collections,
  outstanding dues), revenue chart, recent enrollments, fee-due list.
- Teacher: my batches, upcoming tests, pending grading, batch performance.
- Student/Parent: attendance %, fee status, recent test results, schedule.
Use charts (recharts). Pull aggregates from Supabase (views or client queries).
```

---

## 9. Communication prompt

```
Build Announcements + notification center:
- Admin/teacher create announcements (institute-wide or batch-specific).
- Users see a notifications bell + list.
- Wire WhatsApp/SMS sending through a Supabase Edge Function `notify`
  (MSG91 integration; stub the API call, read keys from env server-side).
Table: announcements.
```

---

## 10. Edge Functions to create in Supabase (server-side)

These are **not** built in Lovable's client — create them in Supabase (Edge Functions, Deno):

| Function | Purpose |
|----------|---------|
| `create-razorpay-order` | Create a Razorpay order for an invoice; return order_id to client. |
| `razorpay-webhook` | Verify Razorpay signature, mark payment captured + update invoice. |
| `notify` | Send WhatsApp/SMS via MSG91 (attendance/fee/test alerts). |
| `on-signup` (or DB trigger) | Auto-create a `profiles` row when a user signs up. |

Keep `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and `MSG91_AUTH_KEY`
as Supabase Edge Function secrets — never in the client bundle.

---

## Recommended build order

1. Kickoff + Auth (1, 2)
2. Students & Batches (3)
3. Courses (4)
4. Test engine (5)  ← core value, spend time here
5. Attendance (6)
6. Fees & Payments (7) + Edge Functions (10)
7. Dashboards (8)
8. Communication (9)

Ship Phase 1 (steps 1–4) first, get feedback, then continue.
