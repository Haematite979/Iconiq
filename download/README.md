# iconiq — Creative Studio (v6.5)

Mobile-style web app: single-file client + zero-dependency Node backend.
Paid courses are gated by **accounts + server-held content**: lesson materials
are never shipped in the client bundle — the server decrypts them per-request,
only for accounts holding a verified entitlement. Completing every lesson of a
course unlocks a **server-signed completion certificate** (exportable PNG,
publicly verifiable).

## Run

    cd server
    node server.js            # http://localhost:8787  (PORT env to change)

Open http://localhost:8787 — the client is served by the same origin
(no CORS, cookies stay HttpOnly).

## Payment gateway

| Mode | When | Behaviour |
|---|---|---|
| Demo (default) | no env vars | Built-in gateway: Luhn/expiry/CVC validated **server-side**, demo cards `••42` succeeds, `••0002` declined, `••9995` insufficient funds. Card details are validated then discarded — only brand + last4 remain on the session row. |
| Stripe | `IQ_STRIPE_SECRET=sk_test_...` | `POST /api/checkout` returns a hosted Stripe Checkout URL; entitlements are granted by the webhook. Card data never touches this server (PCI-safer). |
| Stripe webhook | `IQ_STRIPE_WEBHOOK_SECRET=whsec_...` | `POST /api/webhook/stripe` verifies the `Stripe-Signature` HMAC, rejects replays (`webhook_events` table), grants entitlements idempotently. |

## Course completion certificates

- Lesson progress is recorded **per account** (`lesson_progress` table) as the
  user marks lessons complete — the client mirrors marks to `POST /api/progress`
  and reconciles on sign-in, so progress follows the account across devices.
- `POST /api/certificate/:courseId` issues a certificate **only** when recorded
  progress covers every lesson of the course (the lesson total comes from the
  encrypted vault itself). One certificate per account per course, idempotent.
- Each certificate carries an ID (`ICQ-CERT-XXXX-XXXX`) and an HMAC-SHA256
  signature over `(id, userId, courseId, name, issuedAt)` keyed from the server
  key — clients can mint nothing. `GET /api/certificates/verify/:id` is public
  (no sign-in) and reveals only the printed name, course and date.
- Client: claim sheet on the course page (name is frozen at issue time),
  canvas-rendered PNG export, share/verify link, Profile → My Certificates,
  a live “Certificate unlocked” entry in Updates, and a `#/verify/:id` page.

## Architecture

- `index.html` — the whole client (storefront, checkout UI, auth sheet, lesson viewer).
  Contains **zero paid content**; decrypted lessons live in RAM for the session only.
- `server/server.js` — Node ≥ 22.5, no npm dependencies (`node:sqlite`, `node:crypto`).
- `server/data/materials.enc.json` — all lesson materials, AES-256-GCM encrypted at rest.
- `server/data/secret.key` — 32-byte server key (0600). Regenerate + re-run the build
  script for production (`scripts/make_server_vault.mjs` in the workspace).

## Security model

- Accounts: scrypt (N=16384) password hashing, generic login errors, HttpOnly
  SameSite=Lax session cookies (token hashed at rest), per-IP rate limits on
  auth/checkout. Use `X-Forwarded-Proto: https` (or a real proxy) to add the
  `Secure` cookie flag.
- Entitlements: per-account rows in SQLite; `/api/materials/:courseId` returns
  401 (no session) / 403 (not purchased) and decrypts only on a hit.
- Client ledger: offline receipts are FNV-signed; on sign-in they are verified
  server-side and merged into the account — forged receipts are rejected.
- Body limits, `no-store` on API responses, parameterized SQL throughout.

## What to verify

1. Register → earlier device-local purchases sync automatically.
2. Buy a course (demo gateway) → lessons stream from the server.
3. Sign out → content re-locks. Wipe storage, sign in on a "new" browser →
   purchases and materials are still there (they belong to the account).
