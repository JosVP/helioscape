# Plan 01 handoff — 2026-11-22

Read this handoff **plus source**, not the previous chat transcript. Scope: Slice 1 and Slice 2's
data preparation only. All changes remain uncommitted; active prototype gameplay stays intact.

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
- **Approvals:** no new decisions. D1–D10 in [programme gates](README.md#3-document-gaps-and-decision-gates)
  remain unresolved; optional special contracts do not authorize gameplay.
- **Known failing specs:** none in previous verification: 39 focused suites / 332 tests;
  259 full suites / 1,644 tests; production build passed. Re-run after subsequent edits.
- **Deferred work:** solely [coordinated activation TODO](../../TODO.md#colonization-v6--coordinated-contract-and-runtime-activation).

## Exact next plan / first source files

[02 — geography and reach](02-geography-reach.md), ungated kernel/sample preparation first.
Inspect [reach filter](../../../../src/app/core/systems/colonization/colonization-region-availability.ts),
[projection model](../../../../src/app/core/models/colonization-projection.model.ts),
[projection resolver](../../../../src/app/core/systems/colonization/colonization-projection.ts),
[prepared settlement contracts](../../../../src/app/core/models/colonization-settlement.model.ts),
[current validator](../../../../src/app/core/models/colonization.validation.ts),
[catalog](../../../../src/app/core/services/data/colonization-data.catalog.ts),
[Venus data](../../../../public/data/colonization/venus.json) and [programme cutover rule](README.md#5-small-implementation-plans-and-dependencies).
Do not half-activate the new schema or invent D5/D7 world eligibility/map approvals.