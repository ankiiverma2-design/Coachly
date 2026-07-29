-- ============================================================
-- Coachly — Supabase Schema (Postgres)
-- Multi-tenant coaching/EdTech SaaS
-- Run this in the Supabase SQL editor (or via `supabase db push`).
-- ============================================================
-- Conventions:
--   * Every tenant-scoped table has `institute_id`.
--   * RLS is enabled on every table and enforces tenant isolation.
--   * Helper functions read the caller's institute & role from `profiles`.
-- ============================================================

-- ---------- Extensions ----------
create extension if not exists "pgcrypto";      -- gen_random_uuid()

-- ---------- Enums ----------
do $$ begin
  create type user_role as enum ('super_admin', 'admin', 'teacher', 'student', 'parent');
exception when duplicate_object then null; end $$;

do $$ begin
  create type attendance_status as enum ('present', 'absent', 'late', 'excused');
exception when duplicate_object then null; end $$;

do $$ begin
  create type fee_status as enum ('pending', 'partial', 'paid', 'overdue', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type question_type as enum ('mcq', 'multi_select', 'true_false', 'subjective');
exception when duplicate_object then null; end $$;

do $$ begin
  create type content_status as enum ('draft', 'published', 'archived');
exception when duplicate_object then null; end $$;

-- ============================================================
-- CORE TENANCY
-- ============================================================

create table if not exists institutes (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  slug          text unique not null,
  logo_url      text,
  phone         text,
  email         text,
  address       text,
  gstin         text,                              -- GST number (India)
  plan          text not null default 'starter',   -- starter | growth | pro
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Profiles extend Supabase auth.users (1:1). This is the source of truth
-- for a user's institute + role, used by RLS helper functions.
create table if not exists profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  institute_id  uuid references institutes(id) on delete cascade,
  role          user_role not null default 'student',
  full_name     text,
  phone         text,
  avatar_url    text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists idx_profiles_institute on profiles(institute_id);

-- ============================================================
-- RLS HELPER FUNCTIONS
-- ============================================================

-- Returns the institute_id of the currently authenticated user.
create or replace function current_institute_id()
returns uuid
language sql stable security definer set search_path = public
as $$
  select institute_id from profiles where id = auth.uid();
$$;

-- Returns the role of the currently authenticated user.
create or replace function current_role_name()
returns user_role
language sql stable security definer set search_path = public
as $$
  select role from profiles where id = auth.uid();
$$;

-- Is the current user a super admin (platform operator)?
create or replace function is_super_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce((select role = 'super_admin' from profiles where id = auth.uid()), false);
$$;

-- Is the current user an admin (or super admin)?
create or replace function is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce((select role in ('admin','super_admin') from profiles where id = auth.uid()), false);
$$;

-- Can the current user manage (staff-level: admin or teacher)?
create or replace function is_staff()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce((select role in ('admin','super_admin','teacher') from profiles where id = auth.uid()), false);
$$;

-- ============================================================
-- DOMAIN TABLES
-- ============================================================

-- ---------- Batches ----------
create table if not exists batches (
  id            uuid primary key default gen_random_uuid(),
  institute_id  uuid not null references institutes(id) on delete cascade,
  name          text not null,                     -- e.g. "NEET 2026 Morning"
  description   text,
  start_date    date,
  end_date      date,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists idx_batches_institute on batches(institute_id);

-- ---------- Students ----------
create table if not exists students (
  id             uuid primary key default gen_random_uuid(),
  institute_id   uuid not null references institutes(id) on delete cascade,
  profile_id     uuid references profiles(id) on delete set null, -- linked login (optional)
  full_name      text not null,
  phone          text,
  email          text,
  guardian_name  text,
  guardian_phone text,
  enrollment_no  text,
  enrolled_on    date default current_date,
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists idx_students_institute on students(institute_id);

-- ---------- Student ↔ Batch (many-to-many) ----------
create table if not exists batch_students (
  batch_id     uuid not null references batches(id) on delete cascade,
  student_id   uuid not null references students(id) on delete cascade,
  institute_id uuid not null references institutes(id) on delete cascade,
  joined_on    date default current_date,
  primary key (batch_id, student_id)
);
create index if not exists idx_batch_students_institute on batch_students(institute_id);

-- ---------- Teacher ↔ Batch (many-to-many) ----------
create table if not exists batch_teachers (
  batch_id     uuid not null references batches(id) on delete cascade,
  teacher_id   uuid not null references profiles(id) on delete cascade,
  institute_id uuid not null references institutes(id) on delete cascade,
  primary key (batch_id, teacher_id)
);
create index if not exists idx_batch_teachers_institute on batch_teachers(institute_id);

-- ---------- Courses / Content ----------
create table if not exists courses (
  id            uuid primary key default gen_random_uuid(),
  institute_id  uuid not null references institutes(id) on delete cascade,
  title         text not null,
  description   text,
  status        content_status not null default 'draft',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists idx_courses_institute on courses(institute_id);

create table if not exists lessons (
  id            uuid primary key default gen_random_uuid(),
  institute_id  uuid not null references institutes(id) on delete cascade,
  course_id     uuid not null references courses(id) on delete cascade,
  title         text not null,
  content       text,                              -- rich text / markdown
  video_url     text,
  attachment_url text,                             -- Supabase Storage path
  position      int not null default 0,
  status        content_status not null default 'draft',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists idx_lessons_institute on lessons(institute_id);
create index if not exists idx_lessons_course on lessons(course_id);

-- ---------- Attendance ----------
create table if not exists attendance (
  id            uuid primary key default gen_random_uuid(),
  institute_id  uuid not null references institutes(id) on delete cascade,
  batch_id      uuid not null references batches(id) on delete cascade,
  student_id    uuid not null references students(id) on delete cascade,
  session_date  date not null default current_date,
  status        attendance_status not null default 'present',
  marked_by     uuid references profiles(id) on delete set null,
  created_at    timestamptz not null default now(),
  unique (batch_id, student_id, session_date)
);
create index if not exists idx_attendance_institute on attendance(institute_id);
create index if not exists idx_attendance_student on attendance(student_id);

-- ---------- Tests / Assessments ----------
create table if not exists tests (
  id               uuid primary key default gen_random_uuid(),
  institute_id     uuid not null references institutes(id) on delete cascade,
  batch_id         uuid references batches(id) on delete set null,
  title            text not null,
  description      text,
  duration_minutes int not null default 60,
  total_marks      int not null default 0,
  negative_marking numeric(4,2) not null default 0,  -- e.g. 0.25
  starts_at        timestamptz,
  ends_at          timestamptz,
  status           content_status not null default 'draft',
  created_by       uuid references profiles(id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists idx_tests_institute on tests(institute_id);

create table if not exists questions (
  id            uuid primary key default gen_random_uuid(),
  institute_id  uuid not null references institutes(id) on delete cascade,
  test_id       uuid not null references tests(id) on delete cascade,
  type          question_type not null default 'mcq',
  body          text not null,
  options       jsonb,                              -- [{id, text}] for objective
  correct       jsonb,                              -- correct option id(s)
  marks         numeric(5,2) not null default 1,
  topic         text,                               -- for topic-wise analytics
  position      int not null default 0,
  created_at    timestamptz not null default now()
);
create index if not exists idx_questions_institute on questions(institute_id);
create index if not exists idx_questions_test on questions(test_id);

create table if not exists test_attempts (
  id            uuid primary key default gen_random_uuid(),
  institute_id  uuid not null references institutes(id) on delete cascade,
  test_id       uuid not null references tests(id) on delete cascade,
  student_id    uuid not null references students(id) on delete cascade,
  answers       jsonb,                              -- {question_id: response}
  score         numeric(6,2),
  max_score     numeric(6,2),
  started_at    timestamptz not null default now(),
  submitted_at  timestamptz,
  graded        boolean not null default false,
  unique (test_id, student_id)
);
create index if not exists idx_attempts_institute on test_attempts(institute_id);
create index if not exists idx_attempts_student on test_attempts(student_id);

-- ---------- Fees ----------
create table if not exists fee_plans (
  id            uuid primary key default gen_random_uuid(),
  institute_id  uuid not null references institutes(id) on delete cascade,
  name          text not null,                      -- e.g. "Annual NEET Fee"
  amount        numeric(10,2) not null,
  installments  int not null default 1,
  created_at    timestamptz not null default now()
);
create index if not exists idx_fee_plans_institute on fee_plans(institute_id);

create table if not exists fee_invoices (
  id            uuid primary key default gen_random_uuid(),
  institute_id  uuid not null references institutes(id) on delete cascade,
  student_id    uuid not null references students(id) on delete cascade,
  fee_plan_id   uuid references fee_plans(id) on delete set null,
  amount        numeric(10,2) not null,
  amount_paid   numeric(10,2) not null default 0,
  due_date      date,
  status        fee_status not null default 'pending',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists idx_invoices_institute on fee_invoices(institute_id);
create index if not exists idx_invoices_student on fee_invoices(student_id);

create table if not exists payments (
  id                   uuid primary key default gen_random_uuid(),
  institute_id         uuid not null references institutes(id) on delete cascade,
  invoice_id           uuid not null references fee_invoices(id) on delete cascade,
  amount               numeric(10,2) not null,
  razorpay_payment_id  text,
  razorpay_order_id    text,
  method               text,                        -- upi | card | netbanking
  status               text not null default 'created', -- created | captured | failed
  paid_at              timestamptz,
  created_at           timestamptz not null default now()
);
create index if not exists idx_payments_institute on payments(institute_id);

-- ---------- Announcements / Notifications ----------
create table if not exists announcements (
  id            uuid primary key default gen_random_uuid(),
  institute_id  uuid not null references institutes(id) on delete cascade,
  batch_id      uuid references batches(id) on delete cascade, -- null = institute-wide
  title         text not null,
  body          text,
  created_by    uuid references profiles(id) on delete set null,
  created_at    timestamptz not null default now()
);
create index if not exists idx_announcements_institute on announcements(institute_id);

-- ============================================================
-- updated_at trigger
-- ============================================================
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

do $$
declare t text;
begin
  foreach t in array array[
    'institutes','profiles','batches','students','courses','lessons',
    'tests','fee_invoices'
  ] loop
    execute format(
      'drop trigger if exists trg_%s_updated on %s;
       create trigger trg_%s_updated before update on %s
       for each row execute function set_updated_at();', t, t, t, t);
  end loop;
end $$;

-- ============================================================
-- ENABLE RLS + POLICIES
-- ============================================================
-- Strategy:
--   SELECT: rows within the caller's institute (or super_admin sees all).
--   WRITE : admins for admin data; teachers for academic data; students for own attempts.
-- ============================================================

-- Enable RLS on all tables
do $$
declare t text;
begin
  foreach t in array array[
    'institutes','profiles','batches','students','batch_students','batch_teachers',
    'courses','lessons','attendance','tests','questions','test_attempts',
    'fee_plans','fee_invoices','payments','announcements'
  ] loop
    execute format('alter table %s enable row level security;', t);
  end loop;
end $$;

-- ---------- institutes ----------
drop policy if exists institutes_select on institutes;
create policy institutes_select on institutes for select
  using (is_super_admin() or id = current_institute_id());

drop policy if exists institutes_update on institutes;
create policy institutes_update on institutes for update
  using (is_super_admin() or (id = current_institute_id() and is_admin()));

-- ---------- profiles ----------
drop policy if exists profiles_select on profiles;
create policy profiles_select on profiles for select
  using (is_super_admin() or institute_id = current_institute_id() or id = auth.uid());

drop policy if exists profiles_update on profiles;
create policy profiles_update on profiles for update
  using (id = auth.uid() or (institute_id = current_institute_id() and is_admin()));

drop policy if exists profiles_insert on profiles;
create policy profiles_insert on profiles for insert
  with check (id = auth.uid() or is_admin());

-- ---------- Generic tenant tables ----------
-- SELECT for anyone in the same institute; WRITE per-role.
-- We generate SELECT policies for all tenant tables uniformly.
do $$
declare t text;
begin
  foreach t in array array[
    'batches','students','batch_students','batch_teachers','courses','lessons',
    'attendance','tests','questions','test_attempts','fee_plans','fee_invoices',
    'payments','announcements'
  ] loop
    -- SELECT: same institute or super admin
    execute format('drop policy if exists %s_select on %s;', t, t);
    execute format(
      'create policy %s_select on %s for select
         using (is_super_admin() or institute_id = current_institute_id());', t, t);
  end loop;
end $$;

-- WRITE policies (INSERT/UPDATE/DELETE) — admin-managed tables
do $$
declare t text;
begin
  foreach t in array array[
    'batches','students','batch_students','batch_teachers',
    'fee_plans','fee_invoices','payments','announcements'
  ] loop
    execute format('drop policy if exists %s_write on %s;', t, t);
    execute format(
      'create policy %s_write on %s for all
         using (is_admin() and institute_id = current_institute_id())
         with check (is_admin() and institute_id = current_institute_id());', t, t);
  end loop;
end $$;

-- WRITE policies — academic tables editable by staff (admin + teacher)
do $$
declare t text;
begin
  foreach t in array array['courses','lessons','tests','questions'] loop
    execute format('drop policy if exists %s_write on %s;', t, t);
    execute format(
      'create policy %s_write on %s for all
         using (is_staff() and institute_id = current_institute_id())
         with check (is_staff() and institute_id = current_institute_id());', t, t);
  end loop;
end $$;

-- attendance: staff can write
drop policy if exists attendance_write on attendance;
create policy attendance_write on attendance for all
  using (is_staff() and institute_id = current_institute_id())
  with check (is_staff() and institute_id = current_institute_id());

-- test_attempts: staff can write (grading); students can insert/update their own
drop policy if exists test_attempts_staff_write on test_attempts;
create policy test_attempts_staff_write on test_attempts for all
  using (is_staff() and institute_id = current_institute_id())
  with check (is_staff() and institute_id = current_institute_id());

drop policy if exists test_attempts_student_write on test_attempts;
create policy test_attempts_student_write on test_attempts for insert
  with check (
    institute_id = current_institute_id()
    and student_id in (select id from students where profile_id = auth.uid())
  );

drop policy if exists test_attempts_student_update on test_attempts;
create policy test_attempts_student_update on test_attempts for update
  using (
    institute_id = current_institute_id()
    and student_id in (select id from students where profile_id = auth.uid())
  );

-- ============================================================
-- DONE. Seed data lives in supabase/seed.sql
-- ============================================================
