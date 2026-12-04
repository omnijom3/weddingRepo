# Wedding site: remaining work

Status as of 2026-11-28. Branch: `main`.

## Blocking: guest list

- [x] Create `guests.csv` in the project root (copy `guests.example.csv`, replace with real households).
- [x] Check `household_id` values are unique and will not change once invites are generated.
- [x] Run the invite generator fresh on 2026-12-04: `npx tsx scripts/generate-invites.ts --fresh` (base URL is hardcoded to `https://rosieandjoewedding.com`).
- [x] Check `invites/invites.csv`, `invites/qr/` and `invites/qr-sheets.html`.
- [ ] Print and scan the QR sheets before sending/attaching them (see the QR verification section below).
- [x] Keep `invites/codes.json` safe. Losing it changes every printed link.

**Heads up:** the plus-one column is optional. Add `has_plus_one` (or `has plus one`) to the CSV header if you want plus-ones. Any value other than empty or `false` enables one.

## Backend (AWS, Amplify Gen 2)

- [x] Get the right AWS account active on this machine (account `948004918191`, region `eu-west-1`).
- [x] Regenerate `amplify_outputs.json` by deploying the backend (sandbox deploy on 2026-11-28 applied the `admins`/`seeder` groups and admin-only sign-up).
- [x] Create the admin Cognito user (in the `admins` group): `omnijom@gmail.com`.
- [x] Create the seeder Cognito user (in the `seeder` group): `josephomeara@hotmail.com`.
- [ ] Run the seed: `SEEDER_EMAIL=... SEEDER_PASSWORD=... GUESTS_CSV=guests.csv npx tsx scripts/seed-households.ts`. **All household codes changed on 2026-12-04**, so if the backend was already seeded, clear the old `Household` rows first to avoid duplicates under the old codes.
- [ ] Test admin login, household list, RSVP view and CSV export against the real backend.
- [ ] Test the guest flow end to end on a real invite link: intro, envelope, RSVP, progress steps.

## Feature: plus-ones

Requested: guests with a `has plus one` value other than `false` or empty can add a plus-one on the RSVP form. The plus-one has a blank name field, which is added to the household when submitted.

- [x] Confirm the CSV format: column `has_plus_one` (or `has plus one`); any value other than empty or `false` enables it.
- [x] Parser: add the column to `scripts/generate-invites.ts` and carry it into the seed.
- [x] Data model: store the plus-one flag on `Household`, and let the RSVP form add an extra guest with a blank name.
- [x] RSVP form: show the plus-one section only for eligible households. It uses the same attending and meal fields as other guests.
- [x] Decide how a plus-one with a blank name is stored (the name must be filled in before submit, or it is saved as "Plus one" plus the household name).
- [x] Admin export: include plus-ones in the household and RSVP CSVs.
- [x] Tests for parsing, form behaviour and export.

## Feature: RSVP feature flag and notification sign-up

Requested: until the flag is removed, anyone visiting `/rsvp` sees a simple form instead of the RSVP. That form collects an email and/or phone number (at least one required) and the household code, saved to a notifications list so you can email people when the RSVP opens or is updated.

- [x] Choose the flag mechanism (environment variable, a constant in `src/data/`, or a remote flag). Simplest: a constant plus `VITE_RSVP_ENABLED`.
- [x] Add a `NotificationSignup` model (householdCode, email, phone, createdAt). Guests can create, admins can read.
- [x] Build the sign-up form, with validation requiring at least one of email or phone.
- [x] Add a CSV export for the notifications list in the admin page.
- [ ] Decide how emails are sent later (e.g. SES) and who owns that. Sending is out of scope for now.
- [x] Tests for the flag, validation and submission.
- [x] Set `VITE_RSVP_ENABLED=true` in `amplify.yml`. Validation mode is currently on for QR/demo testing, so real guests cannot submit until it is turned off.

## Feature: homepage access gate

Requested: the base homepage should require access, so guests only get in via their QR/invite link unless they are the admin.

- [x] `AccessGate` component: invite-code entry form plus an "Admin sign in" link to `/admin`.
- [x] `RequireInvite` wrapper gating `/`, `/schedule`, `/rsvp`, `/travel`, `/faq`; `/i/:code` and `/admin` stay public.
- [x] `/` redirects to `/i/<remembered code>` when an invite is remembered, otherwise shows the gate.
- [x] Hide guest nav links in `Layout` until an invite code is remembered (`useRememberedHouseholdCode` hook).
- [x] Tests for the gate and the wrapper (`AccessGate.test.tsx`, `RequireInvite.test.tsx`).

## Code state

- [ ] **Uncommitted work:** the Replay intro button (`src/pages/Home.tsx`, `src/pages/Invite.tsx`, `src/pages/Invite.test.tsx`), the dev-only `/i/demo` replay (`src/pages/Invite.tsx`), the name whitespace cleanup (`scripts/generate-invites.ts` and its test), and the homepage access gate (`src/components/AccessGate.tsx`, `src/components/RequireInvite.tsx`, `src/App.tsx`, `src/components/Layout.tsx`, `src/lib/households.ts`, plus new tests). Commit once checked.
- [x] Browser-check the photo pass on `/rsvp` for Rosie, Joe and Both. (Photo pass removed on request.)
- [ ] Browser-check the Replay intro button on a real invite.
- [ ] Check the Travel and FAQ pages with the cream panel, including narrow mobile widths.
- [x] Photo pass removed from the RSVP form; side is still stored from the household for reporting.

## New features (2026-11-30)

- [x] Add-to-calendar `.ics` download and countdown on the home invitation card.
- [x] Notification sign-ups dedupe on email (case-insensitive); phone-only sign-ups are not deduped.
- [x] Admin dashboard totals (attending, declined, awaiting, plus-ones, dietary, meals).
- [x] Admin household search and filters, plus a resend-invite action (mailto when an email is known, otherwise copy link).
- [x] RSVP writes are locked in production while `VITE_RSVP_ENABLED` is off, with a short client-side cooldown.
- [ ] Deploy the updated `NotificationSignup` schema (`signupKey` identifier + guest `get` permission) before go-live.

## Feature: QR verification (2026-12-04)

- [x] Regenerate all invite codes fresh and regenerate the QR PNG/SVG files.
- [x] Add `invites/qr-sheets.html`: A4 pages, max 15 QR codes per page, labelled by `household_id`.
- [x] Add `VITE_VALIDATION_MODE`: no progress tracking, no RSVP/plus-one/notification writes, no persisted invite state, no intro.
- [x] Add a prod `demo` household at `/i/demo` that bypasses validation for full-flow testing.
- [x] Set `VITE_VALIDATION_MODE=true` in Amplify and redeploy for validation.
- [ ] Print the QR sheets and scan each one; confirm the validation banner shows the matching household and nothing is written.
- [ ] Unset `VITE_VALIDATION_MODE` and redeploy after demo/QR testing to open the RSVP to all guests.

## Test suite

- [x] `npx vitest run` hang fixed: `assignCodes` test used a code generator that always returned the same value, causing an infinite loop. Suite now exits cleanly (14 files / 58 tests, including validation-mode and QR-sheet coverage).
- [x] Re-run typecheck, eslint and prettier before committing (2026-12-04).

## Security and privacy

- [ ] Invite codes are the only protection for each household's data. Anyone with a code can read that household and write RSVPs for it. Accept this or add a stronger check before go-live.
- [ ] The GitHub repo is **public**. Guest CSVs, `invites/`, `amplify_outputs.json`, and `cognito-users.txt` must stay out of git. They are gitignored; re-check before each push.
- [ ] Notifications data (emails and phone numbers) is personal data. Decide retention and who can export it.

## Cleanup

- [ ] Decide whether to remove the partial Python install (`C:\Python312`) and the stray `~umpy` folder under `AppData\Roaming\Python\Python312\site-packages`. Not needed for the site.
- [ ] Remove `demo` branch-only behaviour if it is not wanted in production (`src/lib/households.ts` and `src/data/demoHousehold.ts` are dev-only).

## Done (for reference)

- Homepage access gate: invite-code entry, admin link, guest routes gated, nav hidden without an invite.
- Admin area: read-only login, household list, progress tracking, RSVP view, CSV export.
- Progress model recorded at invite opened, intro complete, envelope opened, and RSVP submitted.
- Seed script and invite generator.
- Schedule readability, active nav state, RSVP nav link matches others.
- Photo pass uses Rosie, Joe and Both cutouts.
- Pushed to GitHub: commit `3f1b47a` on `feature/JOE-0212` (now merged to `main`).
