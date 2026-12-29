# Plan 07 — Funded fusion confirmation and cloud auto-dispatch

**Depends on:** Plan 02's Fusion Drives identity. **Exit:** one funded valid departure per
confirmation, and one automatic departure when a reserved cloud project becomes ready.
Disable the old second manual launch only when this path works for existing live target types.

## 07A — Atomic confirmation for a ready destination

- [SettlerTransportService](../../../../src/app/core/systems/settler-transport.service.ts),
  [root transport facade](../../../../src/app/core/services/game-state/settler-transport-state.facade.ts)
  and [transport reducer](../../../../src/app/core/services/game-state/settler-transport.reducer.ts):
  reroute confirmation through one synchronized operation. Reprice/revalidate latest target,
  route, bed capacity and funded reservation. Fusion + ready means reserve and dispatch in the
  same candidate transaction; commit state, material debit, flight/identity and ledger once.
  If confirmation is stale/invalid, do not leave an accidental new reservation. Below fusion,
  reserve and retain the funded chemical-window behavior and existing flights.
- Use typed outcomes: rejected with player-facing blocker, reserved pending, or launched.
  Never treat a successful reservation as a flight. Reuse `quoteTransport`/launch reducer so
  no path pays for already committed support again or counts anyone as a resident before
  arrival. Keep authorized costs, pool conservation, project and incoming-bed reservations.
- [Settler controls](../../../../src/app/features/planet-panel/colonization/settler-transport.component.html)
  and associated component/read presenters: remove the redundant Fusion launch button, show
  actual departure/arrival or pending reason, and keep chemical-window information when
  applicable. Audit all founding/allocation entry points, including [ColonizationService](../../../../src/app/core/systems/colonization.service.ts)
  and Terminator/Venus target views, not just this template.

## 07B — Readiness, retries and chronology

- [Cloud transaction](../../../../src/app/core/services/game-state/cloud-settlement-state.transaction.ts)
  keeps project payment and passenger reservation together. Dispatch when the final required
  delivery has been accepted and the settlement is truly commissioned, not when a component
  is merely queued or on its way. Use the real month boundary from
  [Mercury arrivals](../../../../src/app/core/systems/mercury-build-year-processor.service.ts).
  Ensure the root operation can consume the matching allocation without undoing completed
  infrastructure when the flight is blocked.
- [Year processor](../../../../src/app/core/systems/colonization/colonization-year-processor.ts),
  [year coordinator](../../../../src/app/core/systems/simulation-year-coordinator.service.ts)
  and transport facade: share the idempotent dispatch attempt between final delivery, processed
  Fusion Drives completion/retry and hydration reconciliation. Define stable same-boundary
  order relative to arrivals, research and the annual Mercury ledger so resumed and catch-up
  runs match stepped runs. Current fusion launch rejects a date other than `gameYear()` and
  records the displayed year. Replace that constraint with the authoritative processed date
  for internal operations; keep public commands from backdating. Preserve route transit
  durations; use the same exact departure/arrival facts for save validation and orrery feed.
- Allocation consumption plus stable flight identity prevents duplicates. A ready but ineligible
  or unaffordable order stays visibly pending. Retry at deterministic readiness/research/funding
  checkpoints (and load), with no refund/relaunch on repeat callbacks or RAF polling.
- **Decide before activation:** conversion of already reserved chemical orders when fusion unlocks,
  and retry timing for invalid/unfunded cloud orders. Recommend revalidating and dispatching
  already-confirmed eligible reservations without increasing the authorized amount, keeping
  any blocked orders actionable. Do not strand them when removing manual launch; do not touch
  flights already in transit. Confirm how month-exact dispatch maps to existing annual arrival
  credit and preserve that policy rather than silently changing colony accounting.

## Verification

- Run `npm test -- --watch=false --include='**/settler-*transport*.spec.ts' --include='**/venus-cloud-settlement-live.integration.spec.ts' --include='**/mercury-build-year-cloud.integration.spec.ts'`.
  Extend real-state paths for ready/unfinished cloud, final delivery before/after Drives,
  insufficient funds, lost eligibility, repeated commands/notifications, exact hydrate and
  stepped vs catch-up including a year boundary. Assert actual flight date, debit/ledger,
  unchanged pool on rejection and no residents until arrival. Include affected landing and
  Terminator specs. Build, then manually run one chemical and one fusion founding plus a
  cloud build with the panel closed during final delivery.
