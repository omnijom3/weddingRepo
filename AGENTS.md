# AGENTS.md

Wedding RSVP site: React 19 + Vite + TypeScript SPA with an AWS Amplify Gen 2 backend (Cognito auth + AppSync/GraphQL data).

## Commands

- `npm run dev` — Vite dev server
- `npm run build` — `tsc && vite build` (run this before committing; it is the typecheck + bundler gate)
- `npm run typecheck` — `tsc -p .` (covers `src/` only)
- `npm run lint` — `eslint .` (ignores `dist`, `amplify`, `amplify_outputs.json`)
- `npm run format` — prettier on `src/**/*.{ts,tsx,css}` (singleQuote, trailingComma all, printWidth 100)
- `npm test` / `npx vitest run` — jsdom, setup file `src/test/setup.ts`

## Layout

- `src/` — frontend (routes in `src/pages/`, Amplify client in `src/lib/amplifyClient.ts`)
- `amplify/` — backend definition (`data/resource.ts` schema, `auth/resource.ts`, `backend.ts`)
- `scripts/` — standalone node scripts run with `tsx` (NOT part of `tsc` build; `tsconfig.json` includes only `src`)
- `public/photos/` — Rosie/Joe/Both cutouts used on the RSVP photo pass

## Amplify backend

- Data models (`amplify/data/resource.ts`): `Household`, `RSVP`, `Progress`, `NotificationSignup`.
- Auth groups: `admins` (read admin data), `seeder` (create/update households). Guest access uses the default `identityPool` auth mode; the seeder script must use `authMode: 'userPool'`.
- `amplify_outputs.json` is generated and gitignored. Regenerate it by deploying the backend (`npx ampx sandbox` / `npx ampx pipeline-deploy`). The committed-in-workspace copy can be stale vs. the schema — trust `amplify/data/resource.ts`, not the introspection JSON.
- CI: `amplify.yml` runs `npm run build` for the frontend and `npx ampx pipeline-deploy` for the backend.

## Invite pipeline (order matters)

1. Create `guests.csv` from `guests.example.csv` (columns: `household_id`, `greeting_name`, `side`, `guests` (semicolon-separated), optional `has_plus_one`).
2. `npx tsx scripts/generate-invites.ts` — writes `invites/codes.json`, `invites/invites.csv`, QR images and `invites/qr-sheets.html` (A4, 15 codes per page, labelled by `household_id`). Codes are stable across re-runs (reads existing `codes.json`); add `--fresh` to generate all-new codes (backs up the old `codes.json` and clears stale QR files). All-new codes require reseeding the backend.
3. `SEEDER_EMAIL=... SEEDER_PASSWORD=... GUESTS_CSV=guests.csv npx tsx scripts/seed-households.ts` — upserts households into the backend (requires a Cognito user in the `seeder` group and a valid `amplify_outputs.json`).

## Gotchas

- **Public repo.** `guests.csv`, `invites/`, and `amplify_outputs*` contain private data and are gitignored. Never force-add them.
- **Demo mode** (dev only): invite code `demo` (`/i/demo`) bypasses Amplify and uses `src/data/demoHousehold.ts` + localStorage. Guarded by `import.meta.env.DEV`.
- **RSVP feature flag**: `VITE_RSVP_ENABLED` (in `src/lib/featureFlags.ts`); when unset, `/rsvp` renders `NotificationSignupForm` instead of the RSVP. Prod builds force it on via `amplify.yml`.
- **Notification dedupe**: notification sign-ups are keyed by `signupKey` (`email:<lowercased email>`, or a random key for phone-only) so repeat email sign-ups are ignored.
- **RSVP write lock**: `saveRsvps` refuses writes in production when `VITE_RSVP_ENABLED` is off, and applies a short client-side cooldown per household.
- **Validation mode**: set `VITE_VALIDATION_MODE=true` at build time to verify printed QR codes safely. It skips progress tracking, refuses RSVP/plus-one/notification writes, keeps the remembered household code in memory only (no `sessionStorage`), and skips the intro. The special `demo` household (code `demo`, `/i/demo`) bypasses these limits so the full flow can be tested; it needs a matching `Household` row in the backend. Unset validation mode and redeploy after verification.
- Housekeeping backlog (backend attach, Cognito users, email sending decision, etc.) is tracked in `TODO.md`; check it before assuming something is unfinished.
