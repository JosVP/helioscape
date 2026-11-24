# Plan 02 handoff — 2026-11-22

Read this handoff **plus source**, not previous chat transcripts. Prior preparation:
[01-handoff.md](01-handoff.md). Uncommitted work; this implements ungated kernels/sample validation
and the live terminology/data split, **not the coordinated v6 gameplay/schema cutover**.

## Files changed

- New reach [contracts](../../../../src/app/core/models/colonization-reach.model.ts),
  [eligibility](../../../../src/app/core/systems/colonization/colonization-reach.ts),
  [graph](../../../../src/app/core/systems/colonization/colonization-reach-graph.ts),
  [state guards](../../../../src/app/core/systems/colonization/colonization-reach-state.ts),
  [reservation reducer](../../../../src/app/core/services/game-state/colonization-reach-reservation.reducer.ts),
  co-located specs and reach test fixtures.
- New [characteristic contracts](../../../../src/app/core/models/colonization-characteristics.model.ts),
  [resolver/spec](../../../../src/app/core/systems/colonization/colonization-characteristics.ts).
  Direct Habitability rename in projection/config/transition models and validators, current shared/Mars
  data, growth/economy/output/simulation-transition/debug/transition consumers and panel templates/state.
- New [geometry](../../../../src/app/core/models/colonization-geometry.model.ts),
  [geography](../../../../src/app/core/models/colonization-geography.model.ts),
  [recommendation](../../../../src/app/core/models/colonization-recommendation.model.ts) contracts;
  geometry math/sweep/ring/polygon and geography shape/properties/references/topology/coverage validators,
  specs and fixtures. Entry: [geography validation](../../../../src/app/core/models/colonization-geography.validation.ts).
- New [sample catalog/spec](../../../../src/app/core/services/data/colonization-geography.catalog.ts),
  [synthetic map](../../../../public/data/colonization/samples/synthetic-chain.json) and
  [references](../../../../public/data/colonization/samples/synthetic-references.json); not startup-loaded.
- Extracted [Venus header](../../../../public/data/colonization/venus.json),
  [manifest](../../../../public/data/colonization/venus-regions.json),
  [highlands](../../../../public/data/colonization/venus-regions/highlands.json),
  [ocean basins](../../../../public/data/colonization/venus-regions/ocean-basins.json).
  New [region loader/spec](../../../../src/app/core/services/data/colonization-region-loader.ts),
  updated [game loader](../../../../src/app/core/services/data/game-data-loader.ts), data fetch/loading specs,
  [shared Venus fixture](../../../../src/app/core/testing/colonization-test-data.ts) and former inline-region
  fixtures in colonization/persistence/logistics/panel/orrery tests. Full catalogs remain Mars14/Venus2.
- Updated plan status, programme handoff links, [TODO](../../TODO.md) and
  [core](../../../code-map/core-state-and-data.md), [models](../../../code-map/models-and-static-data.md),
  [panel/orrery](../../../code-map/orrery-and-planet-panel.md) maps.

## Public APIs / signals / models

- `getRegionFoundingEligibility()`, `getAllReachRegions()`, `getBoundedRegionHops()`,
  `validateRegionReachGraph()`, reach state/request guards and `reserveOrdinaryRegion()`.
  Typed `RegionFoundingQuery`/result and prepared resident/reservation records; Pioneer ordinary anchors,
  strict two steps, pending projects never anchor, exactly one pending first network root.
- `resolveRegionCharacteristics()`, `resolveCloudSiteCharacteristics()`, `validateRegionMineralConstancy()`;
  `RegionCharacteristicSnapshot` / lookup. Canonical phase/path/choice resolver unchanged. Underwater
  effective Minerals0 is explicit; no zero-star tier/output or new founding permission inferred.
- `GeographicGeometry`/boundary/coverage, `SampleGeographyMap`, region properties/recommendations/reference
  context and focused validators. Entry points `parseSampleGeographyMap()`, `validateSampleGeographyMap()`,
  `isSampleGeographyMap()`. `ColonizationGeographyCatalog.loadSample()` plus immutable map/report/region/
  boundary/recommendation lookups. Planar lon/lat, explicit dateline split/polar edges; not spherical GIS.
- `loadColonizationPlanet()` strictly assembles either current manifest; no missing-file defaults.
  Active public properties now use `habitabilityStars` / Habitability tuning/output names directly,
  including `minimumHabitabilityStars`; no old-name alias. **No new signals.**

## Save schema / unresolved decisions / failures

- **Save schema unchanged.** Prepared reach JSON round-trip is not live save/hydration integration.
  No migrations/versions/compatibility defaults. No new funded operation, focus or special-site activation.
- **No new approval decisions.** D1–D10 remain unresolved in [programme gates](README.md#3-document-gaps-and-decision-gates).
  Plan02 specifically awaits production map approval, D5 viable Venus mineral access, D7 environment/
  inundation/landing rules; D8 links and D10 zero-star/cloud development remain separate gates.
- **Known failing specs: none.** Latest focused run: 54 suites / 634 tests; full: 274 suites / 1,946 tests.
  Production build passed; editor diagnostics clean. Browser interaction/screenshot tools unavailable.
- Nonfunctional hygiene issue: `git diff --check` flags a new blank line at EOF in the game-data loader;
  repeated editor edits retained it. No compile/test failure; tracked in [TODO](../../TODO.md).
- Review fixed blank IDs, changing sample land minerals and decimal shared-edge phantom sweep cells.
  Geometry uses documented double-precision limits/tolerance, rejects unresolvable cells, never merges
  arbitrary events to hide real gaps. Synthetic geography is deliberately not approved world content.
- Live prototype still uses old reach filtering/discounts/inundation and old settlement records; all-region
  panel/renderer and shared founding/descent commit adapters remain deferred, not silently half-activated.
  Deferred work stays solely in [TODO](../../TODO.md).

## Exact next plan / first files to inspect

**[03 — population progression, tiers and secondary focus](03-population-focus.md): isolated pure kernels
first.** Inspect [prepared settlement model/validator](../../../../src/app/core/models/colonization-settlement.model.ts),
[characteristic resolver](../../../../src/app/core/systems/colonization/colonization-characteristics.ts),
[population tuning](../../../../src/app/core/models/colonization-population-tuning.model.ts),
[authored tuning](../../../../public/data/colonization/economy.json),
[current growth](../../../../src/app/core/systems/colonization/colonization-growth.ts),
[simulation](../../../../src/app/core/systems/colonization/colonization-simulation.ts),
[state reducer](../../../../src/app/core/services/game-state/colonization-state.reducer.ts) and
[cutover rule](README.md#5-small-implementation-plans-and-dependencies).

Keep activation target `ceil(P/2)` then cumulative carry thirds compatible with Plan01 guards.
Do not activate unpaid growth/secondary facilities, guess zero-Habitability/cloud rules or replace the
current save contract before every active producer and owning funding/UI adapter is ready.