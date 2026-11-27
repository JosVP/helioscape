# Plan 06 handoff — preparation only — 2026-11-22

Read this handoff **plus source**, not previous chat transcripts. Prior dependency status:
[05-handoff.md](05-handoff.md). Independent unfunded contracts/kernels implemented; **live Plan06 slices
remain unactivated**. No commit created; earlier Plan01–05 work preserved.

## Files changed

32 new TypeScript files:

- [Target/draft/flight/count model](../../../../src/app/core/models/colonization-settler.model.ts),
  [guards](../../../../src/app/core/models/colonization-settler.validation.ts),
  [target query model](../../../../src/app/core/models/colonization-settler-target-query.model.ts),
  [query guards](../../../../src/app/core/models/colonization-settler-target-query.validation.ts),
  [fact coherence](../../../../src/app/core/models/colonization-settler-target-facts.ts),
  [definition guards](../../../../src/app/core/models/colonization-settler-definitions.validation.ts),
  [reach guards](../../../../src/app/core/models/colonization-settler-reach.validation.ts),
  [timing model](../../../../src/app/core/models/colonization-settler-timing.model.ts),
  [timing guards](../../../../src/app/core/models/colonization-settler-timing.validation.ts).
- Kernels: [accounting](../../../../src/app/core/systems/colonization/colonization-settler-accounting.ts),
  [target availability](../../../../src/app/core/systems/colonization/colonization-settler-target-availability.ts),
  [annual availability](../../../../src/app/core/systems/colonization/colonization-settler-annual-availability.ts),
  [launch schedule](../../../../src/app/core/systems/colonization/colonization-settler-launch-schedule.ts),
  [events/status](../../../../src/app/core/systems/colonization/colonization-settler-launch-events.ts),
  [cycle math](../../../../src/app/core/systems/colonization/colonization-settler-launch-math.ts),
  [analytical precision](../../../../src/app/core/systems/colonization/colonization-settler-analytical-precision.ts),
  [travel/fusion timing](../../../../src/app/core/systems/colonization/colonization-settler-transit-timing.ts).
- Co-located specs for target/count/query guards, accounting, availability, schedule/events, precision and
  travel; additional [ownership](../../../../src/app/core/systems/colonization/colonization-settler-target-ownership.spec.ts),
  [target boundary](../../../../src/app/core/systems/colonization/colonization-settler-target-boundary.spec.ts),
  [partition stress](../../../../src/app/core/systems/colonization/colonization-settler-partition-stress.spec.ts),
  [timing stress](../../../../src/app/core/systems/colonization/colonization-settler-timing-stress.spec.ts),
  [analytical stress](../../../../src/app/core/systems/colonization/colonization-settler-analytical-stress.spec.ts)
  and shared [fixtures](../../../../src/app/core/systems/colonization/colonization-settler-test-fixtures.ts).
- Updated [06 plan](06-settlers-transport.md), [index](README.md), [TODO](../../TODO.md),
  [core map](../../../code-map/core-state-and-data.md), [model map](../../../code-map/models-and-static-data.md)
  and this handoff. No active runtime/schema/content/UI file changed.

## Public APIs / signals / models

- `PreparedSettlerTarget`: existing settlement, full pending ordinary founding or cloud project payload;
  explicit world/IDs/name/focus/region or site/environment/preset. `PreparedUnfundedSettlerDraft`,
  `HypotheticalSettlerFlight` retain target/count and canonical `launchedYear`/`arrivalYear`/propulsion.
  These contain **no verified payment facts** and are not a future paid save schema.
- `getSettlerAccounting()` sums unallocated/allocated Earth, in-flight and actual residents separately
  with BigInt/safe-integer checks. Duplicate sources/targets reject; source draft cannot coexist with its
  flight without an approved partial-dispatch contract. Zero draft retained, never interpreted as cancellation.
- `getSettlerTargetAvailability()` validates complete supplied records/projects/claims/catalogs first.
  Existing targets resolve latest world/ID; pending ordinary claims prove exact payload/reservation ownership
  before excluding only own claim hypothetically. Other blockers stay; projects never become reach anchors.
  Available means unfunded target readiness, **not launch permission**.
- `getSettlerAnnualAvailability()` requires explicit rate, proposes compressed grant dates/count/total for
  (afterYear, throughYear]; no year-by-year allocation, unlock inference or implicit 2,000/year tuning.
- `prepareSettlerLaunchSchedule()`, `isPreparedSettlerLaunchSchedule()`, `getLaunchWindowStatus()`,
  `getSettlerLaunchEvents()`, `getSettlerLaunchEventAt()` share one provenance-validated source. Periodic
  inputs or analytical orbit/alignment-versus-close inputs supplied explicitly; compressed ranges/random
  access preserve fractional event dates and (afterYear, throughYear] boundaries with constant-cost math.
- Analytical precision helpers validate actual recovered alignment and a conservative shared source/horizon
  error envelope. Unsupported phase/date resolution rejects; no widened window or hidden epsilon dispatch.
- `getSettlerTransitTiming()`, `prepareFusionCommit()` require supplied duration/explicit departure or
  commit; positive travel retained, zero duration gated. Fusion unlock alone generates no allocation/dispatch.
- Strict unknown-input guards/result contracts; copied/frozen proposals and untouched inputs.
  **No new signals, timers, root mutations, funded receipts, real dispatch or arrival application.**

## Save schema / approvals / failures

- **Save schema unchanged.** Active planet queues/transits remain prototype records. JSON tests cover
  prepared metadata only; no migrations, versions, old-shape aliases or compatibility defaults.
- **No approvals resolved.** D2 payment/reservation/shortfall/edit/cancel rules, annual rate/scope/unlock
  timing and authoritative transport/window mapping remain missing. 2,000/year remains proposed; synthetic
  rates/schedules do not approve live tuning. D1 throughput/import mapping and other D3–D10 gates unchanged.
- Full Plan05A coordinator/input/command/save closure and 05 atomic funding are not implemented. No live
  annual grant, target queue replacement, paid arrival, panel progress/notification or shipment cutover.
  Existing analytical panel versus fixed-modulo dispatcher mismatch remains tracked solely in TODO.
- **Known failing specs: none.** Main verification: 15 focused suites / 121 tests; full **329 suites /
  2,727 tests**; production build passed; diagnostics/scoped whitespace clean; all 32 new files <=200 lines.
  Browser interaction/screenshots unavailable. Inherited loader EOF whitespace outside source scope unchanged.
- Review fixed large opposite-angle false alignments and far-horizon events outside actual physical window;
  source phase and requested-horizon guards cover status, empty/ranged queries and random access uniformly.

## Exact next plan / first files to inspect

Next numbered package: **[07 — Venus cloud sites, descent and underwater](07-venus-environments.md)**.
Only independent preparation may proceed: live 07 also depends on incomplete 05/06, D5/D7 environment/
landing approval and D10 cloud development. Inspect [prepared site model](../../../../src/app/core/models/colonization-site.model.ts),
[target checks](../../../../src/app/core/systems/colonization/colonization-settler-target-availability.ts),
[characteristics](../../../../src/app/core/systems/colonization/colonization-characteristics.ts),
[cloud service](../../../../src/app/core/systems/colonization/venus-cloud-settlement.service.ts),
[cloud reducer](../../../../src/app/core/services/game-state/cloud-settlement-state.reducer.ts),
[cloud timing](../../../../src/app/core/systems/colonization/venus-cloud-settlement-timing.ts),
[Venus transition service](../../../../src/app/core/systems/colonization/venus-settlement-transition.service.ts),
[transition reducer](../../../../src/app/core/services/game-state/venus-transition-state.reducer.ts)
and [Venus content](../../../../public/data/colonization/venus.json).

For playable activation, return first to **[Plan05A producer closure](05-handoff.md#exact-next-slice--first-files-to-inspect)**,
then approved 05B/05C and Plan06 runtime adapters. Do not use unfunded ready/available proposals to bypass
those boundaries, author unapproved cloud/site/environment defaults or infer historical transport unlocks.