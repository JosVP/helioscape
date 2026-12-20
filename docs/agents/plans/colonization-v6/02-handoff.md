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
  effective Minerals0 is explicit; fixed zero-star capacity/thresholds follow approved D10, while
  zero matching-star output remains zero. Ordinary zero-star founding follows the standard
  reach/site/funding rules.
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
- **Current approval state.** D1–D10 remain routed through [decision index](../../DECISIONS.md).
  Production map approval is release-only; AI/POC maps are valid for Plan02 work and completion. D5
  Venus mineral access, D7 environment/inundation/landing rules and D8 links remain separately tracked
  gameplay decisions. Fixed zero-star capacity and cloud population thresholds, hard capacity, traits
  and growth are approved; cloud founding/runtime and survival remain separate implementation/design gates.
- **Known failing specs: none.** Latest focused run: 54 suites / 634 tests; full: 274 suites / 1,946 tests.
  Production build passed; editor diagnostics clean. Browser interaction/screenshot tools unavailable.
- Nonfunctional hygiene issue: `git diff --check` flags a new blank line at EOF in the game-data loader;
  repeated editor edits retained it. No compile/test failure; tracked in [TODO](../../TODO.md).
- Review fixed blank IDs, changing sample land minerals and decimal shared-edge phantom sweep cells.
  Geometry uses documented double-precision limits/tolerance, rejects unresolvable cells, never merges
  arbitrary events to hide real gaps. Synthetic geography is deliberately not approved world content.
- Historical note: the original live prototype used old reach filtering/inundation. The POC adapters below
  replace that path for ordinary founding and Venus cloud/descent reach; funding, annual chronology,
  production/reserves and the full exact-state cutover remain outside this Plan02 handoff.

## Exact next plan / first files to inspect

**[03 — population progression, tiers and secondary focus](03-population-focus.md): isolated pure kernels
first.** Inspect [prepared settlement model/validator](../../../../src/app/core/models/colonization-settlement.model.ts),
[characteristic resolver](../../../../src/app/core/systems/colonization/colonization-characteristics.ts),
[population tuning](../../../../src/app/core/models/colonization-population-tuning.model.ts),
[authored tuning](../../../../public/data/colonization/economy.json),
[current growth](../../../../src/app/core/systems/colonization/colonization-growth.ts),
[simulation](../../../../src/app/core/systems/colonization/colonization-simulation.ts),
[state reducer](../../../../src/app/core/services/game-state/colonization-state.reducer.ts) and
[cutover rule](README.md#dependencies-and-delivery).

Keep activation target `ceil(P/2)` then cumulative carry thirds compatible with Plan01 guards.
Use D10's fixed zero-Habitability capacity and ordinary reach/site/funding rules; retain zero matching-
star output and shared import/shortage behavior. Do not infer production geography or cloud rules, or
replace the current save contract before every active producer and owning funding/UI adapter is ready.

## Replaceable mock geography loading follow-up — 2026-12-13

- Added strict mock geography contracts and a loader for the existing Mars/Venus manifests and all listed region files. The loader checks purpose, safe manifest paths, complete active region IDs, symmetric connected graph/boundaries, phase references/path variants, star ranges, anchors and geometry.
- `DataService.getColonizationMockGeography(planetId)` exposes the frozen maps through a separate mock-only catalog. `getColonizationMockRegionSize(planetId, regionId)` exposes matching geometry-derived area/size reads with `purpose: "mock"`; neither API changes the POC gameplay map or founding authority.
- Focused validation: **5 files / 84 tests passed**; build passed. Full suite: **433/436 files, 3,705/3,715 tests passed**. Ten failures remain in `colonization-highly-developed.spec.ts`, eight cases in `colonization-population-math.spec.ts`, and the previously known `venus-europa-interaction.spec.ts`; none is in the mock-geography/sizing path. Mock area/size reads remain purpose-tagged POC values and are not connected to active gameplay.
- Source: [mock model](../../../../src/app/core/models/colonization-mock-geography.model.ts), [validator](../../../../src/app/core/models/colonization-mock-geography.validation.ts), [loader](../../../../src/app/core/services/data/colonization-mock-geography-loader.ts), [catalog](../../../../src/app/core/services/data/colonization-mock-geography.catalog.ts).

## Earlier validation checkpoint — before continuation, 2026-12-14

- At this point, test TypeScript compilation was clean. Focused current-catalog reference, save-schema,
  colonization persistence and DataService suites passed; broader state/timeline/UI failures remained.
- At this checkpoint, production build stopped at the old missing-manifest gate. Current policy now
  accepts the purpose-labelled AI/POC maps for optimized builds and plan work; production geography
  remains a tracked release replacement, not a POC blocker. No human-authored geography approval is
  inferred from the placeholder dataset.
- Save/hydration reference validation was active; the exact Plan01 schema/runtime cutover remained
  incomplete. The subsequent POC reach completion is recorded below.

## POC reach completion — 2026-12-14

- Added validated atmospheric-site adjacency to the prepared cloud-site records. Cloud reach accepts any eligible first site, then enforces two authored graph steps from completed cloud settlements; pending projects reserve the first root but never anchor later sites.
- Ordinary founding and Venus surface/marine descent use current reach at preview and commit. Planned/committed descents reserve destinations, and commit revalidation excludes the transition's own reservation.
- The Venus panel now requires an explicit site and focus choice when no read-only preparation target is supplied. Placeholder sites remain visibly provisional and are accepted for POC play, not production authority.
- Full validation: **439 suites / 3,731 tests passed**; production build and POC-data preflight passed. Human-authored maps remain release-only; D5/D7 gameplay decisions and the Plan01 coordinated runtime cutover remain separate.