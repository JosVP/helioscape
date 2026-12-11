# 10-A — source handoff

Prepared **2026-12-10**. [Plan10-A](10-a-region-area-contracts.md) complete within its preparation scope.
Next fresh chat: [10-B](10-b-region-size-catalog.md). No live activation.

## Files and public contracts

- [Size model](../../../../src/app/core/models/colonization-region-size.model.ts) adds readonly
  `RegionSizeTuning`, `RegionNormalizationMembership`, `RegionNormalizationGroup`,
  `RegionNormalizationRoster`, `ReadyRegionSizeRead`, `UnavailableRegionSizeRead`, `RegionSizeRead`
  and supporting group/planet/category/reason unions. Exported through the existing
  [model barrel](../../../../src/app/core/models/index.ts).
- Stable groups: `mars-surface-coastal`, `venus-surface-coastal`, `venus-underwater`.
  Membership carries `mapId`, `planetId`, `regionId`, `groupId`; group carries `id`, `mapId`,
  `planetId`, full `regionIds`. Roster independently supplies full `ordinaryRegionIds`, `groups`,
  `memberships`; exact unique partition, not selected/loaded/eligible geometry coverage.
  Structural validity cannot prove a roster's authored completeness or real-map authority.
- Ready size reads carry identity, `steradians`, `medianSteradians`, `multiplier`, `category`
  (`small | medium | large`). Unavailable reads carry identity and `reason`: missing geometry,
  incomplete group, absent authority, invalid geometry/area/tuning or unsupported precision.
  They contain no gameplay permission. 10-B owns derivation/coherence with tuning and complete geometry.
- [Size guards](../../../../src/app/core/models/colonization-region-size.validation.ts) export
  `isRegionSizeTuning()`, `isRegionNormalizationGroupId()`, `isRegionNormalizationMembership()`,
  `isRegionNormalizationGroup()`, `isRegionNormalizationRoster()`, `isRegionSizeSteradians()`,
  `isRegionSizeRead()`. Unknown-input checks reuse strict own enumerable data contracts; reject
  sparse arrays, duplicate/foreign identities, unsupported groups, mixed ready/unavailable fields,
  hidden/accessor/symbol fields, nonfinite/nonpositive areas and areas above the unit sphere.
- [Population tuning](../../../../src/app/core/models/colonization-population-tuning.model.ts)
  requires `regionSize`; [economy JSON](../../../../public/data/colonization/economy.json) authors
  `relationship: 'square-root'`, `minimumMultiplier: 0.7`, `maximumMultiplier: 1.5`.
  Editable provisional positive ordered clamps; equal bounds allowed. No `referenceAreas`.
  [Economy guard](../../../../src/app/core/models/colonization-economy.validation.ts) and
  [definition validator](../../../../src/app/core/models/colonization-contract-definitions.validation.ts)
  reject absent/invalid tuning through the existing required contract loader. No fallback load.
- [Area kernel](../../../../src/app/core/systems/colonization/colonization-spherical-area.ts)
  exports `getSphericalRegionArea(geometry: unknown): SphericalRegionAreaResult` and readonly
  `ReadySphericalRegionArea` / `RejectedSphericalRegionArea`. Result is
  `{ status: 'ready', steradians }` or `{ status: 'rejected', reason }`, where reason is
  `invalid-geometry | invalid-area | unsupported-precision`.
- [Area arithmetic](../../../../src/app/core/systems/colonization/colonization-spherical-area-math.ts)
  exports focused `AreaIntegral`, `integrateSphericalRing()`, `sumAreaIntegrals()` helpers.
  [Geometry comments](../../../../src/app/core/models/colonization-geometry.model.ts) route area ownership;
  existing topology validators and sample-only geography catalog remain unchanged.

## Algorithm and numerical limits

Existing rings remain sole boundary source. Reuse existing planar Polygon/MultiPolygon validator,
including seam splitting, explicit horizontal pole edges and orientation-independent holes.
For each mapped straight segment in radians, analytically integrate
`deltaLongitude * sin(midLatitude) * sinc(deltaLatitude/2)`.
CCW ring integral is negative; take absolute ring integrals, subtract absolute holes,
then sum disjoint polygon pieces. No implicit wrapping, stitching, complements, geodesic chords,
flat gameplay area, raster area, planet radius or GIS dependency.

For stable tiny regions, subtract the constant sine of the first latitude from the integrand
(its closed-ring integral is zero). Compute sine difference with
`2*cos((midLatitude+reference)/2)*sin((midLatitude-reference)/2)` using degree differences
before conversion; calculate `sinc(x)-1` with a polynomial through x^10 for |x| <= 0.1.
Omitted term is at most |x|^12/13! in that interval. Other angles use direct sine division.
Neumaier summation retains low terms through segments, holes and pieces.

Arithmetic propagates a conservative diagnostic error estimate: segment budget 64 machine epsilons
times evaluated term/angle magnitudes, summation adds 8 epsilons times term magnitudes, hole errors
add rather than cancel. This is **not a formal cross-engine libm/interval-arithmetic bound**.
Reject unresolved positive results at/below that estimate; never fabricate a minimum area or clamp
negative hole totals. Nonpositive/nonfinite piece totals and totals above 4*pi reject as invalid area.
No gameplay epsilon introduced. Existing planar topology tolerances still reject extremely tiny edges
or near-touching holes before area integration; do not relax them to make area fixtures pass.

## Tests and fixture changes

- [Size guard specs](../../../../src/app/core/models/colonization-region-size.validation.spec.ts),
  [area specs](../../../../src/app/core/systems/colonization/colonization-spherical-area.spec.ts) and
  [arithmetic specs](../../../../src/app/core/systems/colonization/colonization-spherical-area-math.spec.ts).
  Cover analytical bands, equatorial/high-latitude distinction, oblique/subdivided mapped edges,
  concavity, independently reversed holes/rings, reordered pieces, explicit seam splits,
  north/south pole bands, whole sphere, tiny positive regions, invalid topology and compensated sums.
- [Shared synthetic fixtures](../../../../src/app/core/models/colonization-region-size.spec-fixtures.ts)
  reuse existing geography rectangles; stable analytical band expectation and winding helper.
  No final maps authored; synthetic inputs cannot authorize founding.
- Extended existing economy, contract-config and contract-definitions validator specs.
  Updated every explicit population-tuning fixture in population-capacity, population-math,
  natural-growth, natural-growth-checkpoint-stress, secondary-focus and tier specs directly.
  [Population fixtures](../../../../src/app/core/systems/colonization/colonization-population-test-fixtures.ts)
  now export validated `authoredPopulationTuning`; production/consumption fixtures validate JSON too.
  No optional compatibility field/default; all changed/new code/spec files stay <=200 lines.

## Validation and review

- Focused Angular/Vitest run: **6 suites / 103 tests pass**.
- `npm test -- --watch=false`: **378 suites / 3,145 tests pass**.
- Separate `npm run build`: **pass**. Editor checks on all new files: no errors.
- Read-only reviewer found no blocking source bugs; confirmed numerical/topology and authority limits.
- First focused run had one expectation failure: near-touching hole is invalid topology, not numerical
  rejection. Corrected expectation; focused and full reruns pass. No known failing specs.
- Full suite emits existing jsdom canvas-not-implemented diagnostics but passes.
  No browser verification performed; no UI changed. No unresolved command approvals.

## Unchanged boundaries and next work

**No persisted area/median/multiplier/category/soft-capacity or save-schema change; no live activation.**
No new signals, effects, timers, root mutations, paid commands, founding adapters, sample startup
registration, assets, renderer, broad accessibility expansion or GDD edits.
Plans01–04 preparation and 05A/funding/06/07/10 live blockers remain.

10-C must preserve/resolve the exact D10 edge: approved sealed capacity **250,000 at zero Habitability**;
Addendum2 does not say whether area scales that exceptional baseline. Retaining it is a proposal,
not new approval; gate only affected zero-star cases if needed. Positive-star preparation proceeds.

10-B first reads this handoff, [size model](../../../../src/app/core/models/colonization-region-size.model.ts),
[size guards](../../../../src/app/core/models/colonization-region-size.validation.ts),
[kernel](../../../../src/app/core/systems/colonization/colonization-spherical-area.ts),
[arithmetic](../../../../src/app/core/systems/colonization/colonization-spherical-area-math.ts),
and [sample geography catalog](../../../../src/app/core/services/data/colonization-geography.catalog.ts).
Then implement complete-group medians/categories/catalog against required rosters and full geometry.
Missing real groups stay unavailable; no subset median, reference placeholder or multiplier-one fallback.
Code maps, programme route and unfinished TODO updated; next sequence remains 10-B → C → D → E → 11.