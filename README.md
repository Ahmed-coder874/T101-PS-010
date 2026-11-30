# PolicyFlow — Life Insurance Policy Administration

PolicyFlow is a life-insurance policy administration system built on Base44
(TanStack Start + React 19, server-rendered, hosted on Cloudflare Workers).
It manages the full policy lifecycle: proposals, underwriting, issuance,
premium collection, the policy ledger, revival, surrender, death claims
and reporting.

> Project reference: T101-PS-010
> Live app: https://massive-smart-policy-flow.base44.app

## Architecture note

This repository contains the Base44 web application only. All insurance
business rules (underwriting, premium and GST, grace, lapse, paid-up,
revival, surrender, death-claim) run as server functions inside this app,
with money computed in paise to avoid rounding drift.

There is **no Python FastAPI backend and no standalone CSV engine** in this
repository. If you add one, place it under `backend/` and call it from the
server functions in `src/lib/`.

## Tech stack

- TanStack Start (React 19, file-based routes, server functions and server routes)
- Tailwind CSS + shadcn/ui, Lucide icons, Recharts
- Base44 platform: authentication, database (entities), AI gateway, hosting

## Project layout

| Path | Purpose |
| --- | --- |
| `src/routes/` | Pages (file-based routing) |
| `src/components/` | UI — shadcn primitives in `ui/`, feature components grouped by area |
| `src/lib/` | Client and server code (`*.server.js` is server-only) |
| `base44/entities/` | Database schemas (JSON) with row-level security |
| `base44/config.jsonc` | App configuration |

## Entities

Proposal, UnderwritingResult, Policy, PolicyLedger, PremiumPayment,
RevivalRequest, SurrenderRequest, DeathClaim, BusinessProfile, User.

## Run locally

```bash
npm ci
base44 login   # one-time per machine
base44 link    # one-time per clone
base44 dev     # local backend + app together
```

## Build and publish

```bash
npm run build   # -> dist/client (assets) + dist/server (the Worker)
base44 deploy   # or publish from the Base44 builder
```

There is no `index.html`: the HTML document is rendered on the server from
`src/routes/__root.jsx`. The build runs through the Cloudflare Vite plugin,
so dev and build both execute server code in `workerd`.

## Security

- `.env*`, `node_modules`, `dist`, `.wrangler`, `.tanstack`,
  `src/routeTree.gen.ts` and `base44/.app.jsonc` are gitignored.
- Server-side secrets are managed in the Base44 dashboard
  (Settings > Secrets) and read with `secrets.get("NAME")` from
  `base44:runtime`. Never commit real secrets.
- Every entity has row-level security; records are private to their owner.

See `AGENTS.md` for the full developer guide.
