# Plan — QR linking, notify register, homepage gate

Decided 2026-11-28. See `AGENTS.md` and `TODO.md` for repo context.

## 1. Link QR codes to households and upload to the database

The QR→household link already exists in the pipeline: each QR encodes `<base>/i/<code>`, and
`<code>` is the `Household.householdCode` primary key. Remaining work is operational, not code:

1. Attach the correct AWS account + Amplify app locally.
2. Deploy the backend to regenerate `amplify_outputs.json` (`npx ampx sandbox` dev /
   `npx ampx pipeline-deploy` prod). The committed-in-workspace file is stale (schema mismatch).
3. Create Cognito users (admin-create-only is enforced): one in `admins`, one in `seeder`.
4. `npx tsx scripts/generate-invites.ts` (needs `guests.csv`) → `invites/codes.json`,
   `invites/invites.csv`, QR `png`/`svg`. Base URL stays hardcoded to
   `https://rosieandjoewedding.com` (decision).
5. `SEEDER_EMAIL=… SEEDER_PASSWORD=… GUESTS_CSV=guests.csv npx tsx scripts/seed-households.ts`
   → upserts households keyed by the same codes.
6. Verify `/i/<code>` loads the household, RSVP submits, row appears in `/admin`.

## 2. Email / notify register

Already implemented; kept on `/rsvp` only (decision).

- Confirm `VITE_RSVP_ENABLED` is unset/false so `NotificationSignupForm` renders instead of RSVP.
- Optional hardening: dedupe repeat signups (currently each submit inserts a new row).
- Needed before go-live (out of scope): choose sending mechanism (SES vs. manual CSV export).

## 3. Homepage becomes the access gate

- `src/components/AccessGate.tsx` — invite-code entry form + "Admin sign in" link to `/admin`.
  On valid code: `rememberHouseholdCode(code)` then navigate to `/i/<code>`.
- `src/components/RequireInvite.tsx` — renders children when an invite code is remembered,
  otherwise renders `AccessGate`. Applied to `/`, `/schedule`, `/rsvp`, `/travel`, `/faq`.
  `/i/:code` and `/admin` stay public.
- `src/App.tsx` — wrap guest routes; `/` redirects to `/i/<remembered>` when a code exists.
- `src/components/Layout.tsx` — hide guest nav links while there is no invite session.
- Tests for the gate + routing; confirm `Invite.test.tsx` still passes.

### Edge cases

- `sessionStorage` code is client-trusted — same protection level as today (invite code is the
  only gate; acknowledged in TODO).
- Owner/admin uses `/admin` directly (its own Cognito login).
- Clearing storage returns guests to the gate (rescan QR or type the code).

## Other TODO items on the radar

- **Revoke/rotate the leaked GitHub PAT** in the git remote URL, then re-add the remote cleanly.
- `vitest run` hangs after passing — run test files individually.
- Browser checks: `/rsvp` photo pass, Replay intro, Travel/FAQ mobile widths.
- Plus-one blank-name handling; notifications data retention; demo-mode cleanup.
- Public repo: never commit `guests.csv`, `invites/`, `amplify_outputs*`.
