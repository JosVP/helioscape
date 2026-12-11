# 10-B — complete-group normalization and immutable size catalog

## Goal and dependencies

Build one immutable, cached region-size read catalog from validated boundaries and **complete**
ordinary normalization groups. Execute **10-A → 10-B → 10-C → 10-D → 10-E → 11**. Start only after
10-A and its executor-created handoff; do not assume this plan or any proposed file is implemented.

**Prepared 2026-12-10.** [Source handoff](10-b-handoff.md): 193 focused tests,
384 suites / 3,246 tests and production build pass. No live activation or save changes.

Read [10-A](10-a-region-area-contracts.md), [Plan02](02-geography-reach.md),
[Plan10 handoff](10-handoff.md), [Addendum2](../../../GDD/Helioscape%20-%20Colonization%20GDD%20-%20Addendum%202%20-%20Region%20Size%20%28Revised%29.md),
[geography decisions](../../decisions/colonization-geography.md), [TODO](../../TODO.md) and
[open questions](../../OPEN-QUESTIONS.md), plus source below. Prepared catalogs are not active maps.

## Architecture and authority

10-A spherical area supplies raw steradians. This plan groups stable ordinary region identities,
computes medians/terciles once per immutable map+tuning+membership snapshot, and returns `RegionSizeRead`.
10-C consumes its multiplier; 10-D consumes its descriptive category. No game-state copy/effect.

- Mars group: **all authored ordinary surface regions**, including coastal geography.
- Venus surface/coastal group: all authored ordinary surface and coastal regions.
- Venus underwater group: all authored shallow/deep-water ordinary regions, separately normalized.
- Exclude cloud sites, Terminator, research outposts and explicit unassigned areas.
- Proposed technical policy: normalization membership is stable authored metadata, not the changing
  current/forecast category. Changing projection, coastline, focus, inhabitants, unlocks or reach
  must not recalculate membership, median, multiplier or category. Review genuine authoring conflicts.
- Complete synthetic groups prove preparation only. Incomplete real groups return explicit unavailable;
  never use loaded subset median, fake reference area, placeholder median or multiplier `1` default.

## Public API intentions and file ownership

Proposed new files, **not present before execution**:

- **src/app/core/systems/colonization/colonization-region-normalization.ts** and matching proposed
  spec — `deriveRegionSizeGroup()` over complete positive-area members and supplied tuning.
  Returns immutable group summary and region reads, or typed unavailable/rejected outcome.
- **src/app/core/services/data/colonization-region-size.catalog.ts** and matching proposed spec —
  standalone `ColonizationRegionSizeCatalog`, `loadPrepared(snapshot, tuning)`,
  `getRegionSize(planetId, regionId)` and `getGroup(groupId)`; no DI/startup/founding wiring.
  Explicit snapshot purpose/identity survives each read, never interpreted as production approval.

Use the 10-A proposed size model/validator as implemented by that executor. Extend them only for
necessary roster/read identity guards; keep each logic/spec file ≤200 lines. Do not create another
polygon contract, persist area facts or cache by region ID alone across maps/worlds.

## Milestone B1 — stable complete roster input

- [x] Inspect [geography properties model](../../../../src/app/core/models/colonization-geography.model.ts),
  [properties validator](../../../../src/app/core/models/colonization-geography-properties.validation.ts),
  [sample validator](../../../../src/app/core/models/colonization-geography.validation.ts) and
  [sample catalog](../../../../src/app/core/services/data/colonization-geography.catalog.ts).
- [x] Supply a required prepared wrapper around the canonical map: map identity/purpose, stable
  per-region normalization memberships and expected complete ordinary region-ID roster per group.
  Validate unique IDs, planet/group coherence, one membership per ordinary region and exactly one
  validated boundary per expected member. Completeness is not merely `boundaries.length === regions.length`.
- [x] Keep `SampleGeographyMap.purpose: 'sample'` and `loadSample()` unchanged in authority.
  The wrapper must distinguish complete synthetic groups from unavailable real-map authority;
  no widening sample parser to accept production maps or speculative runtime authorizer.
- [x] [Mars manifest](../../../../public/data/colonization/mars-regions.json) and
  [Venus manifest](../../../../public/data/colonization/venus-regions.json) are existing property
  rosters, **not** complete spherical boundary groups. Do not manufacture final boundaries/rosters.
- [x] Reuse [synthetic chain](../../../../public/data/colonization/samples/synthetic-chain.json),
  [references](../../../../public/data/colonization/samples/synthetic-references.json) and
  [fixture helpers](../../../../src/app/core/models/colonization-geography-test-fixtures.ts).
  Author normalization membership in clearly synthetic fixtures only, with all required fields.

## Milestone B2 — median, multiplier and category rules

- [x] Sort a copied list of **raw spherical areas**, not multipliers or flat areas. Odd median uses
  middle area; even median uses mean of middle two, computed without unnecessary range overflow.
- [x] Multiplier is `clamp(sqrt(area / median), minimumMultiplier, maximumMultiplier)` from 10-A
  JSON tuning. Reject unrepresentable positive ratios instead of substituting zero/infinity.
  Median/area remain unrounded; clamp only the multiplier, never area or category inputs.
- [x] Proposed deterministic tercile convention: sorted-area linear quantiles at probabilities
  1/3 and 2/3, interpolation position `(n - 1) * probability`. Categorize below lower cut as Small,
  above upper cut as Large, otherwise Medium, including equality at either cut. Use the same
  documented comparison precision for equal spherical areas; never break area ties by region ID.
- [x] Small-group convention: zero members unavailable; one member Medium; all equal Medium;
  two unequal members Small/Large. Ties may make category counts unequal or omit a category.
  Descriptive terciles cannot promise exactly equal counts while keeping equal areas together.
- [x] Keep raw area ordering distinct from clamped multiplier ordering: differently sized regions
  can share a clamp yet have different categories. Labels are not another star characteristic.

## Milestone B3 — immutable load/cache and tests

- [x] Derive/validate everything before publishing replacement. Failed load preserves previous
  snapshot; successful replacement invalidates old map/tuning/membership cache together.
  Deep-freeze nested results; expose no mutable Map/array. Reads are keyed O(1), not per-tick sorts.
- [x] Test separate Mars/Venus surface/Venus underwater groups, odd/even medians, equal areas,
  small groups, boundary ties, reordered input, clamps and radius-cancelled equivalent ratios.
- [x] Test missing member/boundary, duplicate/foreign IDs, unsupported group, malformed membership,
  incomplete real group, invalid area and absent authority. No partial result grants a ready group.
- [x] Test current-to-forecast category/trait changes and eligibility changes leave group facts fixed;
  actual immutable map replacement legitimately rebuilds them. Never recalc references from residents.
- [x] Extend [sample catalog spec](../../../../src/app/core/services/data/colonization-geography.catalog.spec.ts)
  only to protect isolation if its integration surface changes; new catalog specs cover freeze,
  atomic failed replacement, cross-map identity, repeat reads and bounded cache lifetime.
- [x] Executor runs focused specs, full `npm test -- --watch=false`, separate `npm run build`;
  no browser harness or E2E. Documentation authoring itself needs no source validation runs.

## Blockers, non-goals and acceptance boundary

Complete real maps remain authoring/approval blockers for live use, **not prerequisites for math/UI
preparation**. No procedural generation, final map editor, reference-area JSON, projection-driven
regrouping, synthetic founding authority, automatic neighbours or size reach bonus. Preserve actual
authored adjacency and its natural large-region hub effect. No population/production changes until
10-C; no renderer/forecast texture work until 11. No assets or save schema changes.

## Durable handoff and next chat

Executor creates **docs/agents/plans/colonization-v6/10-b-handoff.md** after implementation.
Record exact catalog/read/membership APIs, quantile/tie convention, complete versus unavailable
groups, cache ownership/invalidation, files and test evidence. State no new game signals, serialized
size facts, production maps or founding permission. Update smallest relevant core/model maps and
unfinished TODO only for actual changes, retaining live blockers. Keep the existing programme route current.
Next read that handoff plus [10-C](10-c-population-production-scale.md), then tier/population math,
production/economy models and the new size catalog. Do not infer completion from this plan's existence.