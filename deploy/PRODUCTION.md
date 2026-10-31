# iconiq — Production Runbook

Single VPS, two containers, zero npm dependencies:

    Internet ──▶ Caddy (auto-HTTPS, Let's Encrypt) ──▶ app (node server.js, SQLite)

All persistent state lives in `deploy/data/` on the host: the SQLite database,
the server signing key (`secret.key`, 0600) and the encrypted materials vault.

---

## Resources needed

| Resource | Requirement | Notes / example cost |
|---|---|---|
| VPS | 1 vCPU · 1 GB RAM · 10 GB SSD · Ubuntu 24.04 | Hetzner CX22 ≈ €4/mo, DigitalOcean $6/mo, Fly.io similar — the stack idles under 100 MB RAM |
| Runtime | Docker Engine + compose plugin | `curl -fsSL https://get.docker.com \| sh` |
| Domain | Any registrar | One A record → VPS IPv4 (and AAAA if present) |
| Ports | 80 + 443 open inbound | Let's Encrypt HTTP-01 + TLS |
| Payments | Stripe account (optional) | Live keys → `IQ_STRIPE_SECRET` + webhook; omit for demo gateway |
| Backups | Any disk/S3 target | `deploy/backup.sh` nightly cron, 14-day retention |
| Email | **Not wired yet** | OTP is demo (`424242`) until the email feature ships — do not take real payments before then |

## One-time deploy (≈ 15 minutes)

    # 1. on the VPS — get the code
    git clone https://github.com/Haematite979/Iconiq.git iconiq && cd iconiq

    # 2. fresh signing key + sealed materials (never ship the repo's demo key)
    ./deploy/provision.sh

    # 3. configure the domain (and Stripe keys if any)
    cp deploy/.env.production.example deploy/.env
    nano deploy/.env                 # set IQ_DOMAIN=courses.yourdomain.com

    # 4. point DNS: A record → this VPS IP, then bring the stack up
    cd deploy && docker compose up -d --build

    # 5. verify
    curl -fs https://courses.yourdomain.com/ | head -c 120   # client HTML
    docker compose logs -f caddy                             # cert issuance

Caddy obtains and renews TLS certificates automatically; cookies get their
`Secure` flag because the proxy sends `X-Forwarded-Proto: https`.

## Upgrades

    cd /srv/iconiq && git pull
    cd deploy && docker compose up -d --build     # reuses deploy/data — no data loss

Rotate the signing key only if it leaked (`FRESH_KEY=1 ./deploy/provision.sh`,
then rebuild): certificates issued before a rotation stop verifying.

## Backups

    # crontab -e
    17 3 * * * /srv/iconiq/deploy/backup.sh >> /var/log/iconiq-backup.log 2>&1

Online `VACUUM INTO` snapshot (WAL-safe, no downtime), nightly, 14 days kept.
Restore = stop app, replace `deploy/data/iconiq.db`, start.

## Security notes

- Signing key is generated **on the server** (0600) and never committed.
- Passwords: scrypt; sessions: HttpOnly + SameSite=Lax + Secure; token hashed at rest.
- Per-IP rate limits on auth/checkout; body limits; parameterized SQL.
- Stripe webhook: set the endpoint to `https://<domain>/api/webhook/stripe`
  in the Stripe dashboard and put the signing secret in `deploy/.env`.

## Known gaps before real customers

1. **OTP email** — checkout OTP is fixed `424242` (demo). Wire an email
   provider before selling anything.
2. Demo gateway cards accept obviously fake numbers — fine for testing only.
3. Single node / single disk: SQLite is fine to thousands of students; add
   monitoring (any uptime checker) and off-site backups for real durability.
