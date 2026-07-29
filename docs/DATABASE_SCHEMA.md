# Coachly — Database Schema

Backend is **Supabase (Postgres)**. The full DDL lives in [`../supabase/schema.sql`](../supabase/schema.sql); dev seed data in [`../supabase/seed.sql`](../supabase/seed.sql).

## How to apply

**Option A — One paste (easiest):**
1. Open the Supabase **SQL Editor** (in the project Lovable is connected to, or a new one).
2. Paste the entire [`../supabase/setup.sql`](../supabase/setup.sql) → **Run**.
   It merges the schema + auth trigger + seed data in the right order.
3. If using your own project: copy your **Project URL** and **anon key** into `.env.local`.

**Option B — Supabase CLI:**
```bash
supabase login
supabase link --project-ref <your-ref>
supabase db push          # applies schema.sql via migrations
```

---

## Multi-tenancy & security model

- Every tenant-scoped table has an `institute_id`.
- **Row Level Security (RLS)** is enabled on every table.
- Helper functions read the caller's institute & role from `profiles`:
  - `current_institute_id()` — the caller's institute.
  - `current_role_name()` — the caller's role.
  - `is_super_admin()`, `is_admin()`, `is_staff()` — role checks.
- **Read** access = same institute (super admin sees all).
- **Write** access:
  - Admin-only tables: batches, students, enrollments, fees, payments, announcements.
  - Staff (admin + teacher): courses, lessons, tests, questions, attendance.
  - Students: can insert/update **their own** `test_attempts`.

---

## Entity Relationship (overview)

```
institutes (tenant root)
  ├── profiles (auth.users 1:1 → role + institute)
  ├── batches
  │     ├── batch_students ──── students
  │     └── batch_teachers ──── profiles(teacher)
  ├── students
  │     ├── attendance
  │     ├── test_attempts
  │     └── fee_invoices ──── payments
  ├── courses ──── lessons
  ├── tests ──── questions
  │        └── test_attempts
  ├── fee_plans ──── fee_invoices
  └── announcements
```

---

## Tables at a glance

| Table | Purpose | Key columns |
|-------|---------|-------------|
| `institutes` | Tenant / coaching institute | `slug`, `plan`, `gstin` |
| `profiles` | User → institute + role (extends `auth.users`) | `role`, `institute_id` |
| `batches` | Class groups | `name`, `start_date` |
| `students` | Student records | `full_name`, `guardian_phone`, `profile_id` |
| `batch_students` | Student ↔ batch (M:N) | composite PK |
| `batch_teachers` | Teacher ↔ batch (M:N) | composite PK |
| `courses` | Course container | `title`, `status` |
| `lessons` | Course content (notes/video) | `course_id`, `video_url` |
| `attendance` | Per-session attendance | `session_date`, `status` |
| `tests` | Assessments | `duration_minutes`, `negative_marking` |
| `questions` | Test questions | `type`, `options`, `correct` |
| `test_attempts` | Student attempts + scores | `answers`, `score` |
| `fee_plans` | Fee templates | `amount`, `installments` |
| `fee_invoices` | Per-student dues | `amount_paid`, `status`, `due_date` |
| `payments` | Razorpay transactions | `razorpay_payment_id`, `status` |
| `announcements` | Institute/batch messages | `batch_id` (null = institute-wide) |

---

## Enums

| Enum | Values |
|------|--------|
| `user_role` | super_admin, admin, teacher, student, parent |
| `attendance_status` | present, absent, late, excused |
| `fee_status` | pending, partial, paid, overdue, cancelled |
| `question_type` | mcq, multi_select, true_false, subjective |
| `content_status` | draft, published, archived |

---

## Notes for implementation

- **New user signup:** create the `auth.users` row (Supabase Auth), then insert a matching `profiles` row with `institute_id` + `role`. Consider a Postgres trigger `on auth.users insert` to auto-create the profile.
- **Payments:** always confirm via a **Razorpay webhook** in a Supabase Edge Function (verify signature server-side) before marking an invoice paid — never trust the client.
- **Storage:** lesson attachments and institute logos go in Supabase Storage buckets; store the path/URL in the row.
