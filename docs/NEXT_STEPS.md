# Coachly — Next Steps / Handoff Guide

A single place that says **what's done**, **what's left**, and **exactly how to continue** — whether you pick this up in Lovable, on a new machine, or with another tool/teammate.

---

## Where things stand

### ✅ Done (in this repo)
- **Product spec** — `docs/PRD.md`
- **Database** — `supabase/schema.sql` + `supabase/setup.sql` (one-paste) + auth trigger migration
- **Backend logic** — edge functions for Razorpay order, webhook, and notifications (`supabase/functions/`)
- **Shared code** — Supabase client, auth helpers, and typed data API (`src/lib/`) + types (`src/types/`)
- **Deploy config** — `render.yaml`
- **Docs** — API reference, integration, deploy, contributing, Lovable prompt guide
- **Licensing** — MIT `LICENSE`

### ⛔ Not done yet (the remaining work)
1. **Frontend UI** — no screens/pages exist yet (Lovable builds these).
2. **Live Supabase project** — schema not yet applied to a real project.
3. **Edge functions not deployed** — needed for payments/notifications.
4. **Third-party accounts** — Razorpay + MSG91 keys not yet added.
5. **Hosting** — app not published/deployed.
6. **Tests** — none yet (optional).

---

## Continue here → step by step

### Step 0 — Get the code (on any machine/platform)
```bash
git clone https://github.com/ankiiverma2-design/Coachly.git
cd Coachly
npm install
cp .env.example .env.local   # fill values as you get them
```

### Step 1 — Stand up the database (15 min)
1. Create a Supabase project (or use Lovable's connected one).
2. Open **SQL Editor** → paste all of [`supabase/setup.sql`](../supabase/setup.sql) → **Run**.
3. Create Storage buckets (public): `lesson-files`, `logos`, `avatars`.
4. Grab your **Project URL** + **anon key** → put in `.env.local` (and Lovable/Render env).

✔️ Checkpoint: tables visible in Supabase → Table Editor; RLS enabled.

### Step 2 — Build the frontend in Lovable
1. Connect the repo `ankiiverma2-design/Coachly` in Lovable.
2. Connect Lovable's **Supabase integration**.
3. Paste this instruction first:
   > Use the existing backend in `src/lib` (client, auth, `src/lib/api`). Don't write raw Supabase queries. Get role + institute_id from `getMyProfile()`. Build UI only.
4. Then paste prompts from [`docs/LOVABLE_GUIDE.md`](./LOVABLE_GUIDE.md) **one module at a time**:
   `kickoff+auth → students/batches → courses → test engine → attendance → fees → dashboards`.

✔️ Checkpoint: you can sign up an institute owner, log in, and add a student.

### Step 3 — Payments & notifications (when you reach the Fees module)
1. Create a **Razorpay** account → get test `key_id` / `key_secret` / webhook secret.
2. Create an **MSG91** account → get auth key (for WhatsApp/SMS).
3. Add all secrets to `.env.local`, then:
   ```bash
   supabase login
   supabase link --project-ref <your-ref>
   supabase secrets set --env-file .env.local
   npm run functions:deploy
   ```
4. Add the Razorpay webhook (see [`DEPLOY.md`](../DEPLOY.md#14-configure-the-razorpay-webhook)).

✔️ Checkpoint: a test payment moves an invoice to `paid`.

### Step 4 — Publish / deploy
- **Easiest:** click **Publish** in Lovable → done.
- **Or Render:** after the frontend exists in the repo, create a Blueprint from `render.yaml`, add `VITE_*` env vars, deploy. (See [`DEPLOY.md`](../DEPLOY.md#part-2b--frontend-via-render-optional).)

✔️ Checkpoint: app reachable at a public URL.

### Step 5 — (Optional) Tests & polish
- Add Vitest and unit-test `autoGrade()` first (pure function).
- Add a landing page, custom domain, and logo.
- Tighten fee reminders / WhatsApp templates for production.

---

## Recommended build order (Phases)

| Phase | Modules | Goal |
|-------|---------|------|
| **1 — MVP** | Auth · Students/Batches · Courses · Test engine | Core value, usable product |
| **2 — Revenue** | Fees + Razorpay · Attendance + alerts · Dashboards | Get paid, engage parents |
| **3 — Scale** | Live classes · Advanced analytics · Mobile app | Grow |

---

## Handoff checklist

Copy this into an issue/PR when handing off:

- [ ] Repo cloned, `npm install` runs clean
- [ ] `supabase/setup.sql` applied to a Supabase project
- [ ] Storage buckets created
- [ ] `.env.local` filled (Supabase at minimum)
- [ ] Frontend connected + building in Lovable
- [ ] Auth + one CRUD flow working end to end
- [ ] Razorpay + MSG91 accounts created (before Phase 2)
- [ ] Edge functions deployed + webhook configured
- [ ] App published (Lovable) or deployed (Render)

---

## Where to look for what

| Need | File |
|------|------|
| What the product does | `docs/PRD.md` |
| Build the UI | `docs/LOVABLE_GUIDE.md` |
| Wire backend ↔ frontend | `docs/INTEGRATION.md` |
| API / helper reference | `docs/API.md` |
| Database design | `docs/DATABASE_SCHEMA.md` |
| Deploy | `DEPLOY.md` |
| Contribute / run locally | `CONTRIBUTING.md` |

You're never blocked — every remaining step is written down above. 🚀
