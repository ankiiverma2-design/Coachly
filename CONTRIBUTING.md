# Contributing to Coachly

Thanks for contributing! This guide covers local setup, project layout, and how to run checks.

---

## Prerequisites

- **Node.js** ≥ 18 (LTS recommended)
- **npm** (or pnpm/yarn)
- **Supabase CLI** — [install guide](https://supabase.com/docs/guides/cli) (for DB + edge functions)
- A **Supabase** project (or Lovable's connected project)
- Optional: **Razorpay** test keys, **MSG91** key (for payments/notifications)

---

## Project layout

```
Coachly/
├── src/
│   ├── types/database.types.ts   # DB types (mirror of the schema)
│   └── lib/
│       ├── supabase.ts           # shared Supabase client
│       ├── auth.ts               # auth + institute helpers
│       └── api/                  # typed data helpers per module
├── supabase/
│   ├── setup.sql                 # one-paste: schema + trigger + seed
│   ├── schema.sql                # schema + RLS
│   ├── migrations/               # incremental migrations
│   ├── functions/                # edge functions (Deno)
│   └── config.toml               # Supabase CLI config
└── docs/                         # PRD, DB, API, Lovable, deploy guides
```

> The **frontend UI** is generated in [Lovable](https://lovable.dev) — see `docs/LOVABLE_GUIDE.md`.

---

## Local setup

```bash
# 1. Clone
git clone https://github.com/ankiiverma2-design/Coachly.git
cd Coachly

# 2. Install deps
npm install

# 3. Configure env
cp .env.example .env.local
# fill in Supabase (+ optionally Razorpay / MSG91) values

# 4. Apply the database
#    Easiest: paste supabase/setup.sql into the Supabase SQL Editor and Run.
#    Or via CLI:
supabase link --project-ref <your-ref>
supabase db push
```

---

## Running edge functions locally

```bash
# Serve all functions locally
npm run functions:serve      # -> supabase functions serve

# Set secrets (from .env.local) for deployed functions
npm run secrets:set

# Deploy
npm run functions:deploy
```

---

## Running checks

This repo is backend/shared code; there is no test suite yet. Recommended checks:

```bash
# Type-check the shared library (after `npm install`)
npx tsc --noEmit

# Format / lint edge functions with Deno (if installed)
deno fmt supabase/functions
deno lint supabase/functions
```

### Adding tests

When you add tests, prefer:
- **Vitest** for `src/lib` unit tests (e.g. `autoGrade` in `src/lib/api/tests.ts`).
- Place tests next to source as `*.test.ts`.
- Add a script: `"test": "vitest run"` in `package.json`, then run `npm test`.

> Tip: `autoGrade()` is pure and side-effect-free — a great first unit test target.

---

## Coding conventions

- **TypeScript** everywhere; keep functions small and typed.
- Always pass `institute_id` on inserts (RLS enforces isolation, but scoping keeps intent clear).
- Never mark invoices paid from the client — only via the verified Razorpay webhook.
- Keep secrets server-side (edge function secrets), never in client code.

---

## Branch & PR workflow

1. Branch from `main`: `git checkout -b feat/<short-name>`
2. Commit with clear messages (imperative mood: "Add fee reminder job").
3. Open a PR into `main` with a summary + what you tested.
4. Keep PRs focused and small where possible.

---

## Questions?

Open an issue on GitHub. Happy building! 🎓
