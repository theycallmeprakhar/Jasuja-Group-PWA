# SIGMA BUILDERS — Codex Kickoff (Backend + Production App)

Put `Sigma_Builders_V1_Blueprint.md` in the repo as `docs/requirements.md`, `SIGMA_04_Infrastructure_Adjustments.md` as `docs/infrastructure.md`, and this file as `AGENTS.md`. The blueprint is the source of truth for product rules. `docs/infrastructure.md` OVERRIDES the blueprint wherever it mentions Supabase, Supabase Cron or Edge Functions (hosting is Vercel, database Neon, email Resend). Any other conflict: the blueprint wins; record it in `docs/decisions.md`.

## Rules for every run
1. Read `docs/requirements.md` fully before changing anything. Work on ONE phase per run (blueprint section 16, P0 to P9). Stop at the phase's exit gate.
2. Stack (docs/infrastructure.md): Next.js (App Router), React, TypeScript, Neon Postgres with Drizzle migrations, Better Auth, private S3-compatible object storage, Resend email, Vercel Cron, Zod, React Three Fiber, Vitest, Playwright, deployed on Vercel. Add no other framework or service without recording an ADR. Verify every item marked (verify) in docs/infrastructure.md against live documentation and record the result.
3. Security first: deny by default; authorise in a server policy layer AND with Postgres RLS (transaction-local settings, least-privilege app role, FORCE RLS; see docs/infrastructure.md); never trust a client-supplied role or building id; secrets server-only; private object storage with short-lived presigned URLs; audit log on every sensitive mutation (blueprint sections 3, 9, 10).
4. Money: integer paise or NUMERIC(12,2), never floats. Ledger is append-only. Verified payments, allocations and receipts are created in ONE idempotent transaction (section 7.2). Financial changes need Builder approval (section 7.7).
5. Time: store UTC, evaluate schedules in Asia/Kolkata, show locale formats (en-IN, hi-IN, mr-IN).
6. Do not invent: table names, endpoints or env vars beyond the blueprint without recording them in `docs/decisions.md`. Check installed package versions and read the library docs in `node_modules` before using an unfamiliar API. Unknown = `TODO` + a question in `docs/decisions.md`, not a guess.
7. Honest reporting: run lint, typecheck, unit, integration and the relevant Playwright tests and paste the real results. Never state something passes unless you ran it. No mock success.
8. Frontend: the Google AI Studio prototype lives in `src/ui-prototype/` (branch `prototype`). Do not rewrite its components. Wire them to real data through `src/services/api.ts` and adapters; keep the prop types matching blueprint section 5.2. Scene data comes ONLY from `GET /api/portfolio/scene`, `/api/buildings/:id/scene`, `/api/units/:id/summary` (permission-filtered, minimal fields).
9. Secrets: create `.env.example` only; never commit `.env`, real tenant files or database dumps.
10. After each phase output only: files changed, commands run with results, decisions taken, open questions (max 15 lines).

## Decisions I (the owner) have not made. Do NOT choose silently; ask in `docs/decisions.md`
- Palette default: `emerald` (blueprint) or `mono` (black/white)
- Object storage provider (default Cloudflare R2), error monitoring, Vercel/Neon regions, production domain
- Whether to pilot after P4-P5 before building P6-P9

## Phase prompts (paste one at a time)

**P0:** "Read AGENTS.md and docs/requirements.md. Do phase P0 only: repo `sigma-builders-property-pwa`, Next.js skeleton, Vercel + Neon wiring (pooled and direct connection strings, `staging` branch, DB roles script), Drizzle setup, env separation (local/preview/production with typed env validation and `.env.example` from docs/infrastructure.md), CI (lint, typecheck, unit, migration check, build), design tokens imported from src/ui-prototype/styles/tokens.css, i18n skeleton for en/hi/mr, ADR folder. Run CI locally and report real results. Stop at the P0 exit gate."

**P1:** "Phase P1 only: Better Auth on Neon (email/password + Google, email verification and password reset sent through Resend, optional TOTP), role assignment tables, secure Builder bootstrap CLI from environment (no public sign-up to Builder, no hardcoded credentials), tenant `pending` state, `lib/authz` policy layer, RLS with transaction-local settings and the least-privilege app role. Write negative tests (IDOR, role tampering, URL/ID tampering). Report real results."

**P2:** "Phase P2 only: buildings, floors, units, building_3d_configs, unit_3d_mappings, manager_building_assignments, tenant applications, tenancy lifecycle, Excel import skeleton with validation preview. CRUD + access tests."

**P3:** "Phase P3 only: private object storage with presigned upload/download and download audit, agreements with versions, expiry states, reminder pipeline foundation (notification_events, outbox, deliveries, idempotency keys)."

**P4:** "Phase P4 only: billing periods and invoices, manual utility charges, payment submissions, verify/reject with the atomic verified payment + allocation + ledger + receipt transaction, partial payments, financial change requests and Builder approvals, deposits. Include concurrency and idempotency tests (no double posting)."

**P5:** "Phase P5 only: maintenance tickets, assignment, ticket events/comments, work logs, expenses, move-in/out checklists and key handover, announcements with targeting and read state."

**P6:** "Phase P6 only: notifications (in-app, Resend email with webhooks, web push), preferences, Vercel Cron jobs (UTC expressions for Asia/Kolkata times, CRON_SECRET-protected, idempotent batches), EN/HI/MR templates, reports and PDF/XLSX export jobs with injection safeguards."

**P7:** "Phase P7 only: build the real 3D explorer from the three scene endpoints using the prototype components; model configurator for Builder; list fallback; verify unit mapping uses database ids and that no private fields reach the browser."

**P8:** "Phase P8 only: PWA manifest, service worker (push + controlled updates, online-only, offline fallback page), install guidance, update prompt that preserves unsaved forms, accessibility and reduced-motion pass."

**P9:** "Phase P9 only: security hardening, Neon restore + scheduled dump + object backup, restore drill into a new branch/test bucket, the end-to-end acceptance script (docs/infrastructure.md section 13), staging then production deployment, go/no-go checklist."
