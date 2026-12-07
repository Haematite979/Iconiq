# iconiq.

**iconiq** is a design-services and online-courses platform for Shina, a graphic designer in
Lagos, Nigeria. Visitors can hire Shina (pick one or more design types → inquiry → prefilled
WhatsApp/email), browse a black-and-white portfolio, and buy self-paced design courses
(checkout → gated lessons → progress tracking). The whole site runs on a strict
black-and-white design system — pure `#000000` and `#FFFFFF`, square corners, 2px borders, no
shadows; portfolio and course imagery is the only color.

## Stack

- **Next.js 16** (App Router) + **TypeScript 5** — pages, API routes, server-side session auth
- **Tailwind CSS 4** — B/W design system in `src/app/globals.css` (fonts via `next/font/google`:
  Funnel Display for headings, DM Sans for body/UI)
- **Prisma + SQLite** — file database at `db/iconiq.db`, schema in `prisma/schema.prisma`
- **Auth** — DB-backed sessions (`Session` table), httpOnly SameSite=Lax cookie, tokens stored
  hashed (sha256), 30-day expiry, passwords hashed with scrypt (`src/lib/password.ts`)
- **Payments** — demo card gateway by default (server-side validation + OTP), optional Paystack
  and Stripe via env vars

## Run it

```bash
npm install
npx prisma db push        # create db/iconiq.db from prisma/schema.prisma
npx tsx prisma/seed.ts    # seed services, portfolio, courses, lessons, demo users
npm run dev               # http://0.0.0.0:3000 (dev server, hot reload)
```

Production build: `npm run build && npm run start` (same port 3000).

## Seeded accounts

| Role   | Email                | Password      |
| ------ | -------------------- | ------------- |
| Admin  | admin@iconiq.design  | `iconiq-admin` |
| Student| student@iconiq.design| `student123`   |

- **Admin** → `/admin`: dashboard tiles (new inquiries, enrollments, revenue), inquiries table
  with status control (new / in-progress / done), orders table, and full CRUD for services,
  portfolio items, courses and lessons. Non-admins get a 404.
- **Student** → `/account`: enrolled courses with progress bars, inquiry history, sign out.

## Environment variables

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | no | `2348012345678` | WhatsApp number for prefilled inquiry messages (international format, no `+`) |
| `NEXT_PUBLIC_CONTACT_EMAIL` | no | `hello@iconiq.design` | Email used in `mailto:` links |
| `NEXT_PUBLIC_APP_URL` | no | `http://localhost:3000` | Base URL for metadata/sitemap and payment callbacks |
| `PAYSTACK_SECRET_KEY` | no | unset | When set, Paystack checkout appears at runtime (`/api/checkout/paystack`) |
| `STRIPE_SECRET_KEY` | no | unset | When set, Stripe Checkout appears at runtime (`/api/checkout/stripe`) |
| `STRIPE_WEBHOOK_SECRET` | only for Stripe webhooks | unset | Verifies `x-stripe-signature` on `/api/webhook/stripe` |

See `.env.example`. Copy it to `.env` and fill in what you need.

## Payment modes

| Mode | When | Flow |
| --- | --- | --- |
| **Demo card gateway** (default, zero env vars) | always | Card form validated server-side (Luhn number, MM/YY in the future, CVC 3–4 digits) → OTP step (demo code **424242**) → order paid → enrollment granted. Use any Luhn-valid test number, e.g. `4084 0840 8408 4081`. |
| **Paystack** | `PAYSTACK_SECRET_KEY` set | `transaction/initialize` (amount in kobo, NGN) → hosted authorization page → `charge.success` webhook verified with HMAC-SHA512 (`x-paystack-signature`) grants enrollment idempotently. |
| **Stripe** | `STRIPE_SECRET_KEY` set | Checkout Session (hosted) → `checkout.session.completed` webhook verified with HMAC-SHA256 (`x-stripe-signature`, `t.v1`) grants enrollment idempotently. |

Provider selection happens at runtime on the checkout page: the demo gateway is always offered;
Paystack/Stripe buttons appear only when their keys are configured.

## Project structure

```
prisma/schema.prisma        data model (User, Session, Service, PortfolioItem, Inquiry,
                            Course, Lesson, Enrollment, Order, LessonProgress)
prisma/seed.ts              seed script (npx tsx prisma/seed.ts)
db/iconiq.db                SQLite database file
src/app/
  layout.tsx                fonts, metadata, sticky B/W header + inverted footer
  page.tsx                  landing: hero + services/portfolio/courses/about/testimonials
  globals.css               the design system (Tailwind 4 theme + component classes)
  services/                 multi-select services grid (?types= query param)
  inquiry/                  inquiry form → POST /api/inquiries → WhatsApp/email confirmation
  portfolio/                filter chips + white lightbox modal
  courses/                  list + [slug] detail (curriculum, sticky price card)
  courses/[slug]/checkout/  auth gate + runtime provider selection (demo/paystack/stripe)
  courses/[slug]/learn/     lesson player (gated; sidebar, video frame, mark complete)
  login/ signup/ account/   auth pages + student dashboard
  admin/                    admin dashboard (tiles, tables, CRUD managers)
  api/                      inquiries, auth, progress, checkout/*, webhook/*, admin/*
  sitemap.ts robots.ts      SEO
src/components/             B/W components (header, footer, hero + studio mock, forms, admin)
src/lib/                    db, auth/sessions, password hashing, payments, formatting
src/middleware.ts           guards /admin, /account, /courses/*/learn* (cookie check)
```

## Key routes

| Route | What it does |
| --- | --- |
| `/` | Landing page (hero with studio mock, services, portfolio, courses, about, testimonials) |
| `/services` | 8 design types, multi-select, sticky "n selected" bar → inquiry |
| `/inquiry?types=a,b` | Inquiry form (preselected types) → saved to DB → prefilled WhatsApp/email |
| `/portfolio` | Filterable gallery + lightbox |
| `/courses`, `/courses/<slug>` | Course list and detail (curriculum, free preview, sticky price card) |
| `/courses/<slug>/checkout` | Demo card + OTP (default) or Paystack/Stripe when configured |
| `/courses/<slug>/learn/[lessonId]` | Lesson player — enrolled users only (except `isPreview` lessons) |
| `/account` | Enrollments + progress, inquiry history |
| `/admin` | Admin-only dashboard (tiles, inquiries status, orders, CRUD) |
| `/api/inquiries` | `POST` — create inquiry |
| `/api/progress` | `POST` — toggle lesson completion (enrolled users) |
| `/api/checkout/demo`, `/api/checkout/demo/otp` | Demo gateway steps |
| `/api/checkout/paystack`, `/api/checkout/stripe` | Hosted-gateway initialization (env-gated) |
| `/api/webhook/paystack`, `/api/webhook/stripe` | Signature-verified webhooks, idempotent enrollment |
| `/api/auth/login|signup|logout` | Session auth |
| `/api/admin/*` | Admin CRUD (services, portfolio, courses, lessons, inquiry status) |

## Design system quick reference

- Colors: pure black `#000` and white `#FFF` only — no greys; separation via borders, spacing
  and inverted black sections
- Type: Funnel Display (headings, bold) + DM Sans (body); display 72 → H1 48 → H2 32 → H3 22 →
  body 16 → caption 13 semibold uppercase (fluid with `clamp()` on mobile)
- Components: square corners, 2px borders, no shadows, min-height 48px controls, focus-visible
  = 3px currentColor outline with 3px offset, inverted (white-on-black) sections
- Spacing scale: 4 / 8 / 16 / 24 / 32 / 48 / 72
