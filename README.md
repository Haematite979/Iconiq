# iconiq

Mobile-style creative-studio web app: single-file client + zero-dependency Node backend.

- **`download/`** — the app. `index.html` (whole client), `server/server.js` (Node ≥ 22.5, no npm dependencies), `server/data/` (AES-256-GCM encrypted lesson materials), `README.md` (full docs: run, payment gateway, security model).
- **`scripts/`** — build & test tooling (vault builder, apply scripts, end-to-end certificate tests).
- **`index.html`** — earlier standalone client build (v6.2), kept for reference.

## Quick start

    cd download/server
    node server.js        # http://localhost:8787

Full documentation: [`download/README.md`](download/README.md)
