# Deploying Coachly

A step-by-step walkthrough. There are **two parts**: the **frontend** (built + hosted via Lovable, or Render) and the **backend** (Supabase database + edge functions).

> **Simplest path:** build the UI in Lovable and click **Publish** — Lovable hosts it for you. Use Render only if you specifically want to host the frontend there.

---

## Part 1 — Backend (Supabase)

You do this once, regardless of where the frontend is hosted.

### 1.1 Apply the database
1. Open the **SQL Editor** in your Supabase project (or the one Lovable connected).
2. Paste the entire [`supabase/setup.sql`](supabase/setup.sql) and click **Run**.
   - This creates all tables, RLS policies, the auth trigger, and demo seed data.
3. (Production) Re-run without the seed section, or delete the demo rows.

### 1.2 Create storage buckets
In Supabase → **Storage**, create (all public):
- `lesson-files`
- `logos`
- `avatars`

### 1.3 Deploy edge functions (only needed for payments/notifications)
```bash
supabase login
supabase link --project-ref <your-ref>

# set secrets from your .env.local
supabase secrets set --env-file .env.local

# deploy (webhook is deployed with --no-verify-jwt automatically)
npm run functions:deploy
```

### 1.4 Configure the Razorpay webhook
In the Razorpay Dashboard → **Webhooks**:
- URL: `https://<your-ref>.supabase.co/functions/v1/razorpay-webhook`
- Events: `payment.captured`, `payment.failed`
- Secret: same value as `RAZORPAY_WEBHOOK_SECRET`

---

## Part 2A — Frontend via Lovable (recommended)

1. In [Lovable](https://lovable.dev), connect the GitHub repo **`ankiiverma2-design/Coachly`**.
2. Connect the **Supabase integration** (or let Lovable use its connected project).
3. Build the UI using the prompts in [`docs/LOVABLE_GUIDE.md`](docs/LOVABLE_GUIDE.md).
4. Click **Publish** in Lovable → your app goes live on a Lovable URL.
5. (Optional) Add a custom domain in Lovable's settings.

**Done.** No build config or servers to manage.

---

## Part 2B — Frontend via Render (optional)

Use this only if you want to host the frontend on Render instead of Lovable.

> ⚠️ **Order matters:** Render builds the app from source (`npm run build` → `dist/`).
> This only works **after** the Vite frontend exists in the repo (i.e., after Lovable
> has generated and committed the UI). Deploying before that will fail at the build step.

### 2B.1 The blueprint
The repo already includes [`render.yaml`](render.yaml) — a static-site blueprint that:
- runs `npm install && npm run build`
- serves the `dist/` folder
- rewrites all routes to `index.html` (SPA support)

### 2B.2 Create the service
1. On [Render](https://render.com) → **New** → **Blueprint**.
2. Select the **`ankiiverma2-design/Coachly`** repo, `main` branch.
3. Render reads `render.yaml` and proposes the `coachly` static site.

### 2B.3 Set environment variables
In the Render service → **Environment**, add:
| Key | Value |
|-----|-------|
| `VITE_SUPABASE_URL` | your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | your Supabase anon key |
| `VITE_RAZORPAY_KEY_ID` | your Razorpay key id (public) |

(`VITE_APP_NAME` is preset to `Coachly` in the blueprint.)

### 2B.4 Deploy
Click **Apply** / **Deploy**. Render builds and serves the site. Every push to `main`
triggers an automatic redeploy.

---

## Environment variables reference

See [`.env.example`](.env.example) for the full list. Client-safe (`VITE_*`) vars can
live in the host's env; **secrets** (`RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`,
`MSG91_AUTH_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) must ONLY be set as **Supabase edge
function secrets** — never in the frontend host.

---

## Post-deploy checklist

- [ ] `supabase/setup.sql` applied; tables + RLS present
- [ ] Storage buckets created
- [ ] Can sign up an institute owner and log in
- [ ] Edge functions deployed (if using payments)
- [ ] Razorpay webhook configured + test payment captured
- [ ] Frontend published (Lovable) or deployed (Render)
- [ ] Custom domain configured (optional)
