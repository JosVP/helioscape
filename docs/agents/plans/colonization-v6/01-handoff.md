# Plan 01 handoff — 2026-11-22

**Historical handoff:** the later coordinated POC cutover is complete. For current status and
verification, use [Plan01](01-contracts-state.md) and the [programme index](README.md).

Read this handoff **plus source**, not the previous chat transcript. Scope: Slice 1 and Slice 2's
data preparation only. All changes remain uncommitted; active prototype gameplay stays intact.

## Historical execution checkpoint — 2026-12-13

- Baseline follow-up: corrected stale prepared population-tuning fixtures, covered the approved
  sealed-pioneer Highly Developed threshold, and made the direct Venus transition reducer test
  check population preservation rather than expect an unprocessed year of growth. No runtime or
  save-schema changes in this follow-up; the coordinated Plan01 cutover remains unimplemented.
  Full suite **436 files / 3,716 tests passed** and production build passed.
- Slice 1/2 preparation remains complete; the active Plan01/02 cutover is not complete.
- The persisted [colonization model](../../../../src/app/core/models/colonization.model.ts),
  [state reducer](../../../../src/app/core/services/game-state/colonization-state.reducer.ts) and
  [save validator](../../../../src/app/core/services/save-colonization-schema.ts) now use discriminated
  v6 resident records; do not describe the active state as the old `SettlementState` shape.
  Coordinated runtime activation remains incomplete: annual growth/production funding, approved
  geography/site references and the prepared read-only UI still depend on later plans/gates.
  Mars/Venus authored `startingSettlements` arrays are empty; do not invent starting-colony focus data.
- Earlier 2026-12-14 follow-up (superseded below): test TypeScript compilation is clean. Added current-catalog reference checks
  at save acceptance and direct hydration, plus completed Terminator-transition round-trip coverage;
  focused model, persistence and DataService suites pass. The full suite still has runtime failures
  across state/timeline/UI integration, so the exact state cutover and its acceptance remain incomplete.
  POC and optimized builds may use explicitly labelled AI geography; human-authored Mars/Venus
  geography remains a release replacement, not a POC blocker. See [TODO](../../TODO.md).
- 2026-12-14 continuation: explicit ordinary focus and cloud-site drafts are active; cloud founding and
  Venus surface/marine descent revalidate shared reach at their mutation boundaries. Full suite now
  passes (**439 suites / 3,731 tests**), and optimized build plus POC-data validation pass. Plan01's
  coordinated runtime cutover still depends on population/focus progression and production/reserve
  runtime owned by Plans03–04 and later adapters; passing the current exact-schema tests does not close
  that cutover. Plan02 POC geography/reach is complete; production geography remains release-only.
- Annual/founding continuation — 2026-12-14: ordinary production/demand/reserve settlement, paid
  routine imports, a provisional fully-funded growth gate, founding support quote revalidation and
  completion receipts now run through annual/root mutation paths. Full suite passes (**447 files /
  3,802 tests**); production build and POC-data validation pass. This is not the coordinated full cutover: secondary
  focus, target transport, population/facility costs, wider UI/debug adapters and hydrate/reset/
  skipped-year acceptance remain open.
- Keep the schema change coordinated across reducers, serialization, hydration, save validation,
  simulation, cloud/Venus adapters, debug and UI. Plan02's ordinary reach preview was already active;
  this execution adds commit-boundary reach validation and removes automatic Mars inundation conversion.
  Plans03+ remain dependencies of the full exact state cutover.
- **Funded transport and population-record continuation — 2026-12-15:** target allocations, paid
  flights, arrival/support receipts and save ownership checks are active. Natural growth and funded
  target arrivals share the secondary-allocation kernel. Removed the unsupported local
  `DevelopmentCommitment` type, save-shape branch and unreachable funded-command helper; direct local
  development remains fail-closed. Focused validation: **9 files / 83 tests**; full suite:
  **478 files / 3,910 tests**; production build passed. Broader tier/state adapters and exact
  skipped-year/hydrate/reset acceptance remain open in [TODO](../../TODO.md).
- **Root hydration reference acceptance — 2026-12-16:** added focused `GameStateService.hydrate()`
  coverage for unknown ordinary regions and cloud sites, plus Terminator/outpost records whose
  owning catalogs are unavailable. Each invalid save is rejected without changing the complete
  serialized game state. Focused validation: **4 tests passed**. Exact reset/hydration round-trip now
  also covers ordinary, cloud, Terminator and outpost residents with their owned projects. The annual
  equivalence scenario compares all four resident kinds, population totals, funded arrivals, imports,
  Mercury/Dyson flows and annual history across stepped per-year hydration and coalesced catch-up;
  focused validation: **2 tests passed**. The live current-tier adapter now has boundary tests across
  Mars/Venus environments, legal focuses and POC size multipliers; broader state/save/debug/UI tier
  equivalence and coordinated activation remain open. The title-screen load handoff now routes from
  the parent after the save-panel's completion output, avoiding post-destroy output emissions during
  hydration navigation; focused save/load validation passed **4 suites / 43 tests**.
- Prior mock sizing validation: focused **5 files / 84 tests** and production build passed. Its full
  run reported Highly Developed proposal, population math and Venus Europa interaction failures;
  the later baseline follow-up above addresses those stale tests.

## Files changed

- New contract models and their focused validation/spec families:
  [settlement](../../../../src/app/core/models/colonization-settlement.model.ts),
  [economy](../../../../src/app/core/models/colonization-economy.model.ts),
  [milestone](../../../../src/app/core/models/colonization-milestone.model.ts),
  [site](../../../../src/app/core/models/colonization-site.model.ts),
  [economy tuning](../../../../src/app/core/models/colonization-economy-tuning.model.ts),
  [population tuning](../../../../src/app/core/models/colonization-population-tuning.model.ts),
  [special project](../../../../src/app/core/models/colonization-special-project.model.ts),
  [optional config](../../../../src/app/core/models/colonization-contract-config.model.ts),
  [required definitions](../../../../src/app/core/models/colonization-contract-definitions.model.ts),
  [focus](../../../../src/app/core/models/colonization-focus.model.ts),
  [manifest](../../../../src/app/core/models/colonization-contract-manifest.model.ts).
- [Shared unknown-input guards](../../../../src/app/core/models/colonization-contract-validation.ts)
  and [property regression specs](../../../../src/app/core/models/colonization-contract-property.validation.spec.ts).
- New [manifest](../../../../public/data/colonization/contracts.json),
  [economy](../../../../public/data/colonization/economy.json),
  [profiles](../../../../public/data/colonization/profiles.json),
  [focuses](../../../../public/data/colonization/settlement-focuses.json).
- New [loader](../../../../src/app/core/services/data/colonization-contract-loader.ts),
  [catalog](../../../../src/app/core/services/data/colonization-contract.catalog.ts),
  [freezer](../../../../src/app/core/services/data/colonization-contract-freeze.ts) and loader/catalog specs.
- Updated [existing catalog](../../../../src/app/core/services/data/colonization-data.catalog.ts),
  [game loader](../../../../src/app/core/services/data/game-data-loader.ts),
  [DataService](../../../../src/app/core/services/data.service.ts),
  [loading specs](../../../../src/app/core/services/data-service-loading.spec.ts),
  [fetch fixtures](../../../../src/app/core/services/data-service.spec-fetch.ts),
  [plan status](01-contracts-state.md), [TODO](../../TODO.md),
  [models map](../../../code-map/models-and-static-data.md),
  [core map](../../../code-map/core-state-and-data.md).

## Public contracts / APIs

`SettlementFocus`, ordinary/cloud discriminated records, `SecondaryFocusAllocation`,
`ColonyResourceAmounts`, `PlanetEconomySnapshot`, `CivilizationCondition`, nullable year/profile
achievements, separate tierless Terminator/outpost records, definition/tuning/manifest contracts and
pure `is…()` validators. Secondary facts enforce `ceil(P/2)` fill, then cumulative carry thirds.
Unknown boundaries reject hidden/accessor properties. No new signals.

`loadColonizationContracts()`, `ColonizationDataCatalog.loadContracts()` and DataService's
`getColonizationContractDefinitions()`, `getColonizationEconomyTuning()`,
`getColonizationPopulationTuning()`, `getColonizationCivilizationProfile()`,
`getColonizationSettlementFocus()` / `getColonizationSettlementFocuses()` return immutable data.

## Persistence / approvals / verification

- **Save schema:** unchanged. No state/UI/runtime cutover, migration, version or defaults.
- **Approvals:** no new decisions. D1–D10 remain routed through [decision index](../../DECISIONS.md)
- **Known failing specs:** none in previous verification: 39 focused suites / 332 tests;
  259 full suites / 1,644 tests; production build passed. Re-run after subsequent edits.
- **Deferred work:** solely [coordinated activation TODO](../../TODO.md#colonization-v6--coordinated-contract-and-runtime-activation).

## Plan01 activation / first source files

Continue [Plan01](01-contracts-state.md) as the coordinated active cutover, using the checklist above,
then complete [Plan02](02-geography-reach.md) without promoting POC/mock geography to production approval.
Relevant preparation sources: [reach filter](../../../../src/app/core/systems/colonization/colonization-region-availability.ts),
[projection model](../../../../src/app/core/models/colonization-projection.model.ts),
[projection resolver](../../../../src/app/core/systems/colonization/colonization-projection.ts),
[prepared settlement contracts](../../../../src/app/core/models/colonization-settlement.model.ts),
[current validator](../../../../src/app/core/models/colonization.validation.ts),
[catalog](../../../../src/app/core/services/data/colonization-data.catalog.ts) and
[Venus data](../../../../public/data/colonization/venus.json). Do not half-activate the new schema or
invent D5/D7 world eligibility/map approvals. Do not start Plan05 as part of this task.