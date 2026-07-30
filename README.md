# 🎓 Coachly

**A multi-tenant SaaS platform for coaching institutes & tutors in India.**

Manage students, batches, courses, online tests, attendance, fees, and communication — all in one place. Built India-first: UPI/Razorpay payments, GST invoices, WhatsApp/SMS alerts, and a mobile-first experience.

---

## 🧭 What's in this repo

This repo is the **source of truth** for the product: specs, database schema, and build guides. The **frontend is built with [Lovable](https://lovable.dev)** and the **backend runs on [Supabase](https://supabase.com)**.

```
coachly-saas/
├── README.md                  ← you are here
├── .env.example               ← environment variables template
├── docs/
│   ├── PRD.md                 ← product requirements (features, roles, roadmap)
│   ├── DATABASE_SCHEMA.md      ← DB design, ERD, how to apply
│   └── LOVABLE_GUIDE.md        ← copy-paste prompts to build the frontend
└── supabase/
    ├── setup.sql              ← ONE-PASTE: schema + trigger + seed combined
    ├── schema.sql             ← full Postgres schema + RLS (run in Supabase)
    └── seed.sql               ← demo data for dev/testing
```

---

## 🏗️ Architecture

```
   Frontend (Lovable)                Backend (Supabase)
┌────────────────────────┐        ┌────────────────────────────┐
│ React + Vite + TS      │        │ Postgres + RLS (multi-tenant)│
│ Tailwind + shadcn/ui   │◄──────►│ Auth (email + phone OTP)     │
│ TanStack Query         │  SDK   │ Storage (notes/videos)       │
│ Role-aware dashboards  │        │ Edge Functions (Deno)        │
└────────────────────────┘        └──────────────┬──────────────┘
                                                  │
                            ┌─────────────────────┼───────────────────┐
                            │                     │                   │
                       ┌─────┴─────┐      ┌────────┴───────┐   ┌────────┴──────┐
                       │ Razorpay  │      │ MSG91          │   │ Storage/CDN   │
                       │ (payments)│      │ (WhatsApp/SMS) │   │ (attachments) │
                       └───────────┘      └────────────────┘   └───────────────┘
```

---

## 🚀 Quick start

### 1. Set up the backend (Supabase)
1. Open the Supabase **SQL Editor** (Lovable's connected project, or a new one).
2. Paste the entire [`supabase/setup.sql`](supabase/setup.sql) and **Run** — that's the whole DB in one shot.
3. If using your own project: copy your **Project URL** + **anon key** into `.env.local`.

### 2. Configure environment
```bash
cp .env.example .env.local
# fill in Supabase, Razorpay, and MSG91 values
```

### 3. Build the frontend (Lovable)
1. Open [Lovable](https://lovable.dev) and connect the **Supabase integration**.
2. Follow [`docs/LOVABLE_GUIDE.md`](docs/LOVABLE_GUIDE.md) — paste the prompts module by module.
3. Connect Lovable to this GitHub repo so generated code is versioned here.

### 4. Add server-side logic (Supabase Edge Functions)
Create `create-razorpay-order`, `razorpay-webhook`, and `notify` — see the [Lovable guide, section 10](docs/LOVABLE_GUIDE.md#10-edge-functions-to-create-in-supabase-server-side).

---

## 🧩 Core modules

| Module | Description |
|--------|-------------|
| 👥 Students & Batches | Enroll students, organize into batches, assign teachers |
| 📚 Courses & Content | Notes, PDFs, video lessons with publish workflow |
| 📝 Test Engine | MCQ/subjective tests, auto-grading, analytics ⭐ |
| ✅ Attendance | Mark attendance + auto parent alerts |
| 💰 Fees & Payments | Fee plans, Razorpay (UPI/cards), GST receipts ⭐ |
| 📊 Dashboards | Role-specific KPIs and charts |
| 📢 Communication | Announcements + WhatsApp/SMS notifications |

Full details in [`docs/PRD.md`](docs/PRD.md).

---

## 🔐 Security

- **Row Level Security** on every table enforces strict tenant isolation.
- Role-based write access (admin / teacher / student).
- Payment confirmation happens **only** via a signature-verified Razorpay webhook — never trusted from the client.
- Secrets (Razorpay/MSG91) live in Supabase Edge Function secrets, never in the client bundle.

---

## 💰 Pricing tiers (planned)

| Plan | ₹/month | Students |
|------|---------|----------|
| Starter | 999 | up to 100 |
| Growth | 2,999 | up to 500 |
| Pro | 7,999 | Unlimited + white-label |

---

## 🗺️ Roadmap

- **Phase 1 (MVP):** Auth · Students/Batches · Courses · Test engine
- **Phase 2:** Fees + Razorpay · Attendance + alerts · Dashboards
- **Phase 3:** Live classes · Advanced analytics · Mobile app

---

## 📚 More docs

- [docs/NEXT_STEPS.md](docs/NEXT_STEPS.md) — 👈 **start here** to continue the build (handoff guide)
- [CONTRIBUTING.md](CONTRIBUTING.md) — dev setup & how to run checks
- [DEPLOY.md](DEPLOY.md) — step-by-step Render + Lovable walkthrough
- [docs/API.md](docs/API.md) — endpoint / helper reference
- [docs/PRD.md](docs/PRD.md) · [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md) · [docs/LOVABLE_GUIDE.md](docs/LOVABLE_GUIDE.md) · [docs/INTEGRATION.md](docs/INTEGRATION.md)

---

## 📄 License

[MIT](LICENSE) © 2026 ankiiverma2-design

---

*Built with ❤️ for India's educators.*
