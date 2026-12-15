# PolicyFlow — Life Insurance Policy Administration

PolicyFlow is a life-insurance policy administration system built on Base44
(TanStack Start + React 19, server-rendered, hosted on Cloudflare Workers).
It manages the full policy lifecycle: proposals, underwriting, issuance,
premium collection, the policy ledger, revival, surrender, death claims
and reporting.

> Project reference: T101-PS-010
> Live app: https://massive-smart-policy-flow.base44.app

## Submission artifacts

| Artifact | Location |
| --- | --- |
| Design document (PDF) | [`docs/Design_Document.pdf`](docs/Design_Document.pdf) |
| Decision log | [`docs/DECISION_LOG.md`](docs/DECISION_LOG.md) |
| Test suite | [`tests/`](tests/) — run with `npm test` |
| Demo video (5 minutes) | **[PASTE DEMO VIDEO LINK HERE]** |

> Replace the demo-video placeholder above with a shareable link (view access
> for anyone with the link) before submitting.

## Quick start

```bash
npm ci            # install dependencies
npm test          # run the business-rule test suite
base44 login      # one-time per machine
base44 link       # one-time per clone
base44 dev        # local backend + app together
```

## Testing

```bash
npm test
# equivalent, without npm:
node --test tests/rules.test.js
```

The suite (`tests/rules.test.js`) runs on Node's built-in test runner with no
extra dependencies and checks every rule in the rule book (BR-01 … BR-35):
entry-age and term limits, sum-assured limits, female rating age, the
smoker/BMI/hypertension/occupation loadings, the 150% maximum-loading
boundary, medical postponement (90 days and the large-sum-assured rule), the
large-sum-assured discount, premium-frequency factors, GST for term and
endowment plans, grace and lapse, paid-up conversion, revival (interest,
window and medicals), surrender values and death-claim adjudication.

## Architecture note

This repository contains the Base44 web application. All insurance business
rules (underwriting, premium and GST, grace, lapse, paid-up, revival,
surrender, death-claim) are implemented as pure, framework-free functions in
[`src/lib/insurance-rules.js`](src/lib/insurance-rules.js) and called from the
server functions in `src/lib/`. Money is computed in integer paise and rounded
half-up to two decimals, so the arithmetic is exact and matches a
Decimal-based implementation.

Because the rules engine is a dependency-free ES module, it is unit-tested
directly by the Node test runner without any build step.

## Tech stack

- TanStack Start (React 19, file-based routes, server functions and server routes)
- Tailwind CSS + shadcn/ui, Lucide icons, Recharts
- Base44 platform: authentication, database (entities), AI gateway, hosting

## Project layout

| Path | Purpose |
| --- | --- |
| `src/routes/` | Pages (file-based routing) |
| `src/components/` | UI — shadcn primitives in `ui/`, feature components grouped by area |
| `src/lib/` | Client and server code (`*.server.js` is server-only); `insurance-rules.js` is the rules engine |
| `base44/entities/` | Database schemas (JSON) with row-level security |
| `base44/config.jsonc` | App configuration |
| `docs/` | Design document (PDF) and decision log |
| `tests/` | Business-rule test suite |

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
