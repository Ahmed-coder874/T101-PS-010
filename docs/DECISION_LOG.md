# Decision Log — PolicyFlow (T101-PS-010)

This log records the key design decisions behind PolicyFlow and the reasoning
for each. Each entry states the decision, the alternatives considered and the
consequence.

## D-01 — Single Base44 application as the delivery vehicle

**Decision.** Deliver the system as one Base44 application (TanStack Start +
React 19, server-rendered on Cloudflare Workers) rather than a separate
service plus a thin client.

**Why.** The brief is a working policy-administration system, not a set of
disconnected pieces. One deployable gives us authentication, a data store
with row-level security, server-side functions and hosting in a single
artifact, so there is one thing to run and demo.

**Consequence.** The business rules run in JavaScript inside server functions.
They are written as pure, framework-free functions (see D-02) so they can be
lifted into a separate service later without rewriting the logic.

## D-02 — Rules engine as pure, dependency-free functions

**Decision.** Put all underwriting, premium, GST and lifecycle mathematics in
`src/lib/insurance-rules.js` as pure functions with no I/O and no imports.

**Why.** Pure functions are deterministic and can be unit-tested directly,
without a database, a server or a build step. This is what lets the test
suite prove correctness against the rule book.

**Consequence.** The same engine can be called from server functions, a CLI
or a future Python port.

## D-03 — Money in integer paise, rounded half-up

**Decision.** Compute every monetary figure in integer paise (1/100 of a
rupee) and round half-up to two decimals at the boundary.

**Why.** Floating-point rupees drift (0.1 + 0.2 is not 0.3). Working in
integer paise makes premium, GST and interest arithmetic exact and
reproducible, the same guarantee a Decimal type gives.

**Consequence.** Rounding is centralised in `round2`; every other function
works on paise internally.

## D-04 — Every decision carries rule IDs

**Decision.** Each underwriting, revival, surrender and claim result returns
the `rule_ids` (BR-01 … BR-35) that produced it.

**Why.** The brief specifies numbered business rules; a result is only
auditable if it says which rules fired. This makes every output traceable and
defensible at evaluation.

**Consequence.** Reviewers can map each decision to the exact clauses.

## D-05 — Separate entities per lifecycle artifact, with an append-only ledger

**Decision.** Model Proposal, UnderwritingResult, Policy, PolicyLedger,
PremiumPayment, RevivalRequest, SurrenderRequest and DeathClaim as distinct
entities, and record every financial or state event in `PolicyLedger`.

**Why.** Policy administration is an audit problem. Keeping proposals,
decisions, policies and money movements separate, and journaling every event,
means the state of any policy can be reconstructed and explained.

**Consequence.** No financial figure is overwritten silently; it is posted to
the ledger.

## D-06 — Explicit policy state machine with one transition function

**Decision.** Policies move through ISSUED → IN_GRACE → (LAPSED | PAID_UP) →
REVIVED, and terminally to SURRENDERED / CLAIMED / MATURED. All transitions go
through a single `evaluatePolicy(policy, today)`.

**Why.** Ad-hoc status edits cause inconsistent grace, lapse and paid-up
behaviour. One function that derives the next state from dates and payments
guarantees the same rules apply everywhere (BR-23 … BR-26).

**Consequence.** Status is always a function of the data, never a manual flag.

## D-07 — Registering a proposal never approves it

**Decision.** Creating a proposal stores it as PENDING. Underwriting is a
separate, explicit action that produces an `UnderwritingResult`.

**Why.** Registration and approval must be distinct steps so a proposal can be
captured without being decided, and so every decision is recorded.

**Consequence.** The engine is pure: underwriting returns a decision but does
not mutate the proposal (asserted in the test suite).

## D-08 — Duplicate protection (BR-33, BR-34)

**Decision.** A proposal can produce exactly one policy (BR-33), and an
instalment already receipted cannot be posted again (BR-34), enforced by
checking existing records before each write.

**Why.** Double issuance and double posting are the classic integrity
failures in policy administration; guarding them at the write boundary keeps
the ledger trustworthy.

## D-09 — Grace, lapse and paid-up (BR-23 … BR-26)

**Decision.** Grace is 30 days for yearly and half-yearly and 15 days for
monthly, inclusive of the due date. A premium unpaid after grace lapses the
policy the next day, except an endowment with at least two full years of
premiums, which becomes paid-up at a pro-rated sum assured.

**Why.** These are the specified servicing rules; the inclusive grace and the
endowment paid-up branch are the edge cases the sample pack targets.

## D-10 — Revival (BR-27, BR-28)

**Decision.** Revival is allowed within five years of the first unpaid
premium, charges arrears plus GST at the renewal rate plus 9% annual simple
interest, and requires a fresh medical questionnaire beyond six months.

**Why.** This mirrors the brief's revival economics and the medical
re-underwriting trigger.

## D-11 — Surrender (BR-29)

**Decision.** Guaranteed surrender value is 0% below three years, then 30%
(years 3-4), 50% (years 5-7) and 90% (year 8 onwards) of eligible premiums,
excluding first-year premiums.

**Why.** The percentages and the first-year exclusion are specified; applying
them to premiums paid minus the first year avoids paying a value in the
acquisition year.

## D-12 — Death claims (BR-30 … BR-32)

**Decision.** A death during grace is admitted with the unpaid premium
deducted; a lapsed term policy pays nothing; a lapsed endowment pays its
paid-up value; suicide within 12 months of issue or revival settles 80% of
premiums and no sum assured.

**Why.** These rules decide real money; encoding them explicitly and testing
each branch removes ambiguity at adjudication.

## D-13 — Security: per-entity row-level security, no committed secrets

**Decision.** Every entity carries row-level security so records are private
to their owner; secrets live only in the Base44 dashboard and are never
committed (`.env.example` holds placeholders only; `base44/.app.jsonc` and
`.env*` are gitignored).

**Why.** The system holds personal and financial data; access must be scoped
and credentials must never enter the repository.

## D-14 — Test suite on Node's built-in runner

**Decision.** Write the tests with `node:test` and `node:assert`, run via
`npm test` (or `node --test tests/`), with no extra dependencies.

**Why.** The tests must be runnable by anyone who clones the repo with no
setup beyond Node. Because the engine is dependency-free (D-02), the suite
imports it directly and needs no build step.

## D-15 — Repository as the single source of truth

**Decision.** Keep all source in the `T101-PS-010` repository on `main`, and
push updates through the authorised GitHub connector without ZIPs or a
terminal, excluding secrets and `base44/.app.jsonc`.

**Why.** The repository is what the evaluation inspects; keeping it current
and secret-free is the submission contract.
