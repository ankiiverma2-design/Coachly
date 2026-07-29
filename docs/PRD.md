# Coachly — Product Requirements Document (PRD)

> **A multi-tenant SaaS platform for coaching institutes & tutors in India.**
> Manage students, batches, courses, tests, attendance, fees, and communication — all in one place.

- **Version:** 1.0 (MVP spec)
- **Last updated:** 2026-07-29
- **Frontend:** Built with Lovable (React + Vite + Tailwind + shadcn/ui)
- **Backend:** Supabase (Postgres + Auth + Storage + Edge Functions)
- **Payments:** Razorpay
- **Notifications:** WhatsApp / SMS (MSG91)

---

## 1. Vision & Problem

India has **millions** of coaching institutes and independent tutors (JEE, NEET, UPSC, CA, banking, school tuition, skill academies). Most still run on paper registers, Excel sheets, and WhatsApp groups.

**Coachly** gives every institute an affordable, all-in-one digital operating system:
- Track students, batches, and attendance
- Deliver courses, notes, and video lectures
- Run online tests with auto-grading and analytics
- Collect fees online (UPI/cards) with automatic reminders
- Communicate with students and parents via WhatsApp/SMS

**Positioning:** Affordable, India-first (GST invoices, UPI, regional languages, WhatsApp), mobile-friendly.

---

## 2. Target Users & Personas

| Persona | Role | Key needs |
|---------|------|-----------|
| **Ravi** | Institute Owner / Admin | Revenue visibility, fee collection, staff & batch management |
| **Meena** | Teacher | Take attendance, upload notes, create & grade tests |
| **Arjun** | Student | Access courses, attempt tests, see results & schedule |
| **Sunita** | Parent | Track attendance, fees, performance of their child |

---

## 3. Roles & Permissions (RBAC)

| Capability | Super Admin | Institute Admin | Teacher | Student | Parent |
|-----------|:-----------:|:---------------:|:-------:|:-------:|:------:|
| Manage institute settings | ✅ | ✅ | ❌ | ❌ | ❌ |
| Manage staff/teachers | ✅ | ✅ | ❌ | ❌ | ❌ |
| Manage batches & students | ✅ | ✅ | 🟡 (own batches) | ❌ | ❌ |
| Create courses & content | ✅ | ✅ | ✅ | ❌ | ❌ |
| Take attendance | ✅ | ✅ | ✅ | ❌ | ❌ |
| Create & grade tests | ✅ | ✅ | ✅ | ❌ | ❌ |
| Attempt tests | ❌ | ❌ | ❌ | ✅ | ❌ |
| Manage fees | ✅ | ✅ | ❌ | ❌ | ❌ |
| Pay fees | ❌ | ❌ | ❌ | ✅ | ✅ |
| View own child data | ❌ | ❌ | ❌ | ❌ | ✅ |
| Platform-wide admin | ✅ | ❌ | ❌ | ❌ | ❌ |

🟡 = scoped access (only their assigned batches)

---

## 4. Multi-Tenancy Model

- Every institute is a **tenant** (`institutes` table).
- Every domain row carries an `institute_id`.
- **Row Level Security (RLS)** in Postgres enforces that a user only ever sees data belonging to their institute.
- A `Super Admin` (platform operator) can see across tenants for support/billing.

See `docs/DATABASE_SCHEMA.md` and `supabase/schema.sql` for the enforced policies.

---

## 5. Feature Modules

### 5.1 Authentication & Onboarding
- Email/password + phone OTP login (Supabase Auth).
- Institute signup flow: create institute → owner becomes Admin → invite teachers/students.
- Invite by email/phone with role assignment.

### 5.2 Student & Batch Management
- CRUD students (name, phone, email, guardian info, enrollment date).
- Batches (e.g., "NEET 2026 Morning"), assign students & teachers.
- Bulk import students via CSV.

### 5.3 Course & Content Management
- Courses → Subjects → Chapters → Lessons.
- Upload PDFs, notes, and video links (stored in Supabase Storage / external video).
- Publish/draft states; assign content to batches.

### 5.4 Test / Assessment Engine ⭐
- Question bank (MCQ, multi-select, true/false, subjective).
- Build tests with time limits, negative marking, section-wise structure (JEE/NEET style).
- Auto-grading for objective questions; manual grading for subjective.
- Result analytics: score, percentile, rank within batch, topic-wise strengths/weaknesses.

### 5.5 Attendance
- Mark attendance per batch/session (present/absent/late).
- Auto WhatsApp/SMS alert to parents on absence.
- Attendance reports & percentage per student.

### 5.6 Fee Management ⭐
- Fee plans (one-time / installments), assign to students.
- Online payment via **Razorpay** (UPI, cards, netbanking).
- Auto due-date reminders (WhatsApp/SMS).
- GST-compliant receipts & financial reports.

### 5.7 Communication
- Announcements (institute-wide / batch-wide).
- WhatsApp/SMS notifications (attendance, fees, test results).
- In-app notification center.

### 5.8 Dashboards & Analytics
- **Admin:** revenue, collections vs dues, enrollment trends, attendance overview.
- **Teacher:** batch performance, upcoming tests, pending grading.
- **Student/Parent:** attendance %, fee status, test results, schedule.

---

## 6. Non-Functional Requirements

| Area | Requirement |
|------|-------------|
| **Performance** | Dashboard loads < 2s on 4G; test engine handles 500 concurrent attempts per institute. |
| **Security** | RLS on every table; secrets server-side only; Razorpay webhook signature verification. |
| **Scalability** | Multi-tenant; start on Supabase free/pro, scale vertically then read-replicas. |
| **Availability** | Target 99.5% uptime for MVP. |
| **Localization** | English + Hindi first; architecture ready for regional languages. |
| **Mobile** | Fully responsive (most Indian users are mobile-first). |
| **Compliance** | GST invoices; store minimal PII; data retention policy defined per institute. |

---

## 7. Tech Stack

| Layer | Choice | Notes |
|-------|--------|-------|
| Frontend | React + Vite + Tailwind + shadcn/ui | Generated & iterated via **Lovable** |
| State/Data | TanStack Query + Supabase JS client | |
| Backend | Supabase (Postgres, Auth, Storage) | RLS-enforced multi-tenancy |
| Server logic | Supabase Edge Functions (Deno) | Payments, webhooks, notifications |
| Payments | Razorpay | India-standard (UPI/cards/netbanking) |
| Notifications | MSG91 (WhatsApp + SMS) | Twilio as alternative |
| Hosting | Lovable/Vercel (frontend) + Supabase (backend) | |

---

## 8. Monetization

Subscription tiers billed to institutes (via Razorpay subscriptions):

| Plan | Price (₹/mo) | Students | Features |
|------|-------------|----------|----------|
| **Starter** | 999 | up to 100 | Core modules, 1 admin, 3 teachers |
| **Growth** | 2,999 | up to 500 | + Analytics, WhatsApp credits, unlimited teachers |
| **Pro** | 7,999 | Unlimited | + White-label, priority support, API access |

Add-ons: extra WhatsApp/SMS credits, extra storage, live-class minutes.

---

## 9. Build Roadmap

### Phase 1 — MVP (core value)
1. Auth + multi-tenant setup + RBAC
2. Student & batch management
3. Course/content management
4. Test engine (MCQ + auto-grade + basic results)

### Phase 2 — Revenue features
5. Fee management + Razorpay
6. Attendance + WhatsApp alerts
7. Dashboards & analytics

### Phase 3 — Scale
8. Live classes (Jitsi/Zoom)
9. Advanced analytics (rank/percentile, topic mastery)
10. Mobile app (React Native / Expo)

---

## 10. Success Metrics (North Star)

- **Activation:** % of new institutes that add ≥ 10 students within 7 days.
- **Retention:** monthly active institutes; churn < 5%/mo.
- **Revenue:** MRR, ARPU per institute.
- **Engagement:** tests created/week, fees collected online, attendance marked daily.

---

## 11. Out of Scope (for MVP)

- Native mobile apps (web-responsive first).
- Live video classes (Phase 3).
- AI-generated question papers (future).
- Marketplace / cross-institute content sharing.

---

*See also: `docs/DATABASE_SCHEMA.md`, `docs/LOVABLE_GUIDE.md`, `supabase/schema.sql`.*
