-- ============================================================
-- Coachly — Seed data (for local/dev testing)
-- Run AFTER schema.sql. Adjust UUIDs / auth linkage as needed.
-- NOTE: In production, profiles are created via the auth signup
--       flow + a trigger; this seed is illustrative only.
-- ============================================================

-- Demo institute
insert into institutes (id, name, slug, phone, email, plan)
values ('11111111-1111-1111-1111-111111111111',
        'Sunrise Academy', 'sunrise-academy', '+919000000000', 'admin@sunrise.test', 'growth')
on conflict (id) do nothing;

-- Demo batch
insert into batches (id, institute_id, name, description)
values ('22222222-2222-2222-2222-222222222222',
        '11111111-1111-1111-1111-111111111111',
        'NEET 2026 Morning', 'Morning batch for NEET aspirants')
on conflict (id) do nothing;

-- Demo students
insert into students (id, institute_id, full_name, phone, guardian_name, guardian_phone, enrollment_no)
values
 ('33333333-3333-3333-3333-333333333333',
  '11111111-1111-1111-1111-111111111111',
  'Arjun Sharma', '+919111111111', 'Sunita Sharma', '+919222222222', 'SA-001'),
 ('44444444-4444-4444-4444-444444444444',
  '11111111-1111-1111-1111-111111111111',
  'Priya Verma', '+919333333333', 'Ramesh Verma', '+919444444444', 'SA-002')
on conflict (id) do nothing;

-- Enroll students into batch
insert into batch_students (batch_id, student_id, institute_id)
values
 ('22222222-2222-2222-2222-222222222222','33333333-3333-3333-3333-333333333333','11111111-1111-1111-1111-111111111111'),
 ('22222222-2222-2222-2222-222222222222','44444444-4444-4444-4444-444444444444','11111111-1111-1111-1111-111111111111')
on conflict do nothing;

-- Demo fee plan + invoice
insert into fee_plans (id, institute_id, name, amount, installments)
values ('55555555-5555-5555-5555-555555555555',
        '11111111-1111-1111-1111-111111111111', 'Annual NEET Fee', 60000, 3)
on conflict (id) do nothing;

insert into fee_invoices (institute_id, student_id, fee_plan_id, amount, due_date, status)
values ('11111111-1111-1111-1111-111111111111',
        '33333333-3333-3333-3333-333333333333',
        '55555555-5555-5555-5555-555555555555', 20000, current_date + 15, 'pending')
on conflict do nothing;
