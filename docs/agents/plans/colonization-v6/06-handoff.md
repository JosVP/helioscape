# Plan 06 handoff — funded transport cutover complete — 2026-12-17

## Current status — 2026-12-17

- Plan06 transport acceptance is complete. Cloud passenger transport was activated under Plan07;
  commissioned Terminator-city transport was added under Plan08. Annual funding and skipped-year,
  hydration and reset acceptance are recorded under Plans01/05/07/08. No Plan06 behavior remains
  blocked.

## Funded transport completion — 2026-12-15 (historical verification)

- Shared-pool target allocations reserve editable quotes without debiting stock; edits/cancellation
  conserve settlers and reservations. Chemical windows and explicit fusion launches debit once into
  saved target-bearing flights. Arrivals update destinations, create first-year support receipts and
  emit one-shot notifications at actual fractional arrival dates.
- Current-catalog ownership checks, launch/arrival save facts and transport UI are active. Direct
  unfunded founding/development and cloud-project mutations fail closed. Focused validation:
  **10 files / 82 tests passed**; production build passed. Full suite has one unrelated Terraforming
  weighted-event failure at that historical checkpoint. No migration or compatibility shape was
  introduced.

## Earlier implementation notes — superseded

The dated checkpoints below record intermediate states before the funded transport cutover. Their
“Remaining” statements are historical, not current work.

### Safety continuation — 2026-12-14

- Follow-up: first-year support accepts actual fractional arrival dates and applies the offset in
  the first full year after the closing boundary; save/reference validation preserves those dates.
  Legacy persisted transit counts, dates and IDs are validated, and an overflowing arrival remains
  in flight rather than losing people. These changes do not create or fund target-bearing flights.
- Numeric per-planet queues remain in the current schema, but neither a chemical window nor fusion
  unlock dispatches them: they prove neither a target nor a funded reservation. Rejected queue edits
  preserve both worlds' people; reducing/cancelling returns people to the shared pool. Existing
  persisted flights still arrive under their stored dates into the legacy planetary pool, not a target.
- Orrery renders persisted Earth transits even when the destination has no residents. This is not a
  target-bearing or paid flight cutover.
- Remaining: exact target-bearing state/save/reset/reference validation; canonical quote and D2
  resource reservations with atomic edit/cancel/debit; chronological funded launch and one-shot
  target arrival/support receipts; founding/cloud claim ownership; command barriers, panel controls,
  notifications and full integration tests. Do not treat this safety hold as Plan06 completion.

Read this handoff **plus source**, not previous chat transcripts. Prior dependency status:
[05-handoff.md](05-handoff.md). Independent unfunded contracts/kernels implemented; **live Plan06 slices
remain unactivated**. No commit created; earlier Plan01–05 work preserved.

## Runtime schedule continuation — 2026-12-14

- The chemical dispatcher and countdown now consume analytical window-close events derived from the same
  `ORRERY_SHIPMENT_ORBIT_DEFINITIONS` used by the orrery. Fractional launch and arrival years stay
  persisted; fixed 80/60-year cadence fields were removed from colonization tuning.
- Fusion queue dispatch is placed at the current processing year during catch-up, not backdated to an
  earlier arrival or commitment event.
- This is only a timing correction to the legacy per-planet allocation queue. It does not add
  target-bearing records, paid reservations, atomic dispatch, editable targets or the full Plan06
  save/UI cutover.
- Changed source: [shared orbit configuration](../../../../src/app/core/systems/orrery-shipment-scheduling.config.ts),
  [orrery configuration](../../../../src/app/features/orrery/orrery-scene.config.ts),
  [transit schedule](../../../../src/app/core/systems/colonization/earth-settler-transit-schedule.ts),
  [transit processor](../../../../src/app/core/systems/colonization/earth-settler-transit.ts),
  [simulation](../../../../src/app/core/systems/colonization/colonization-simulation.ts),
  and colonization route tuning/validation.
- Focused validation: 5 files / 34 tests; full suite **443 files / 3,777 tests**; production build passed.
  Production build reports the expected AI/POC geography release warning.

## Exact state/save contract cutover — 2026-12-14

- `EarthSettlerPoolState.allocations` now has only funded `FundedSettlerAllocation` records;
  persisted `EarthSettlerTransit` records carry allocation ID, full target, paid cost, dates and mode.
- Exact save guards reject old numeric allocation maps, malformed funding facts, duplicate transport
  IDs and invalid transit dates. Loaded catalog validation checks target world ownership, resident IDs,
  founding regions/focuses and cloud project/site identity.
- Initial pool and changed test fixtures use empty allocation arrays; focused save/reference validation:
  **3 files / 60 tests passed**.
- This is a contract/save slice only. Runtime dispatch, editing/reservation/debit, arrival, facade,
  annual processor and UI remain parent-owned and are not activated here. Their remaining legacy numeric
  callers/fixtures must be cut over before full typecheck/build.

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
- Earlier preparation changed [06 plan](06-settlers-transport.md), [index](README.md), [TODO](../../TODO.md),
  [core map](../../../code-map/core-state-and-data.md), [model map](../../../code-map/models-and-static-data.md)
  and this handoff; the later state/save cutover is recorded above.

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

- Exact current save schema now requires funded allocation and paid target-bearing transit records.
  No migrations, versions, old-shape aliases or compatibility defaults. Runtime transport remains
  incomplete, so prepared unfunded metadata is not promoted into saved paid records.
- **Funding/transport approvals:** shared 60,000 first-unlock grant, 3,000/year rate, chemical/fusion
  progression, travel durations and orbital-window source are approved. Shared grant accrual is active
  through the annual coordinator. Target-allocation edit/payment/shortfall rules still belong to the
  Plan05/06 cutover; D1 resource budgets and atomic funding remain separate gates.
- Plan05A coordinator/input/command/save chronology is complete. Plan05B/05C funding, target queue
  replacement, paid arrival, panel progress/notifications and the full exact save/UI cutover remain
  incomplete. Dispatcher and countdown now use the same analytical orbital schedule; no fixed-modulo
  mismatch remains.
- **Known failing specs: none.** Main verification: 15 focused suites / 121 tests; full **329 suites /
  2,727 tests**; production build passed; diagnostics/scoped whitespace clean; all 32 new files <=200 lines.
  Browser interaction/screenshots unavailable. Inherited loader EOF whitespace outside source scope unchanged.
- Review fixed large opposite-angle false alignments and far-horizon events outside actual physical window;
  source phase and requested-horizon guards cover status, empty/ranged queries and random access uniformly.

## Exact next plan / first files to inspect

Next numbered package: **[07 — Venus cloud sites, descent and underwater](07-venus-environments.md)**.
Only independent preparation may proceed: live 07 also depends on incomplete 05/06, D5/D7 environment/
landing approval, cloud founding/runtime integration and separate survival treatment. Inspect [prepared site model](../../../../src/app/core/models/colonization-site.model.ts),
[target checks](../../../../src/app/core/systems/colonization/colonization-settler-target-availability.ts),
[characteristics](../../../../src/app/core/systems/colonization/colonization-characteristics.ts),
[cloud service](../../../../src/app/core/systems/colonization/venus-cloud-settlement.service.ts),
[cloud reducer](../../../../src/app/core/services/game-state/cloud-settlement-state.reducer.ts),
[cloud timing](../../../../src/app/core/systems/colonization/venus-cloud-settlement-timing.ts),
[Venus transition service](../../../../src/app/core/systems/colonization/venus-settlement-transition.service.ts),
[transition reducer](../../../../src/app/core/services/game-state/venus-transition-state.reducer.ts)
and [Venus content](../../../../public/data/colonization/venus.json).

Plan06 is complete. Continue annual funding acceptance under [Plan05](05-mercury-allocation.md) before
starting Plan07 runtime work. Do not use unfunded ready/available proposals to bypass those boundaries,
author unapproved cloud/site/environment defaults or infer historical transport unlocks.