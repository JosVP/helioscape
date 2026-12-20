# 10-B — source handoff

Prepared **2026-12-10**. [Plan10-B](10-b-region-size-catalog.md) complete within preparation scope.
Next fresh chat: [10-C](10-c-population-production-scale.md). Read this handoff plus source, not transcript.

## Exact models and APIs

- [Normalization model](../../../../src/app/core/models/colonization-region-normalization.model.ts):
  `RegionSizeAreaMember` extends stable membership with positive `steradians`;
  `ReadyRegionSizeGroup` carries `status`, complete `group`, `medianSteradians`,
  `lowerCutSteradians`, `upperCutSteradians`, readonly ready `regions`;
  `UnavailableRegionSizeGroup` carries complete `group` and `reason` without partial reads;
  `RegionSizeGroupResult` is their union.
- [Normalization kernel](../../../../src/app/core/systems/colonization/colonization-region-normalization.ts):
  `deriveRegionSizeGroup(group: unknown, members: unknown, tuning: unknown): RegionSizeGroupResult`.
  Invalid group identity/roster throws `TypeError`; valid identity with incomplete/malformed/foreign
  members returns `incomplete-group`, invalid tuning returns `invalid-tuning`, missing/invalid raw
  areas return `invalid-area`, unresolved interpolation/ratios return `unsupported-precision`.
  Empty supplied member list for a valid nonempty expected group is unavailable; an empty expected
  roster is invalid under existing 10-A contracts. Results are detached and recursively frozen.
- [Prepared catalog model](../../../../src/app/core/models/colonization-region-size-catalog.model.ts):
  `SampleRegionSizeSnapshot` requires `purpose: 'sample'`, `mapId`, `planetId`, canonical `map`,
  `references`, complete `roster`. `UnavailableRealRegionSizeSnapshot` requires
  `purpose: 'real-map-unavailable'`, `mapId`, `planetId`, complete `roster`, **no map**.
  `MockRegionSizeSnapshot` carries complete geometry-only region inputs and `purpose: 'mock'`.
  `PreparedRegionSizeSnapshot` is their union. Planet IDs remain Mars/Venus only.
- `PreparedRegionSizeRead` is `{ purpose, read: RegionSizeRead }`;
  `PreparedRegionSizeGroupRead` is `{ purpose, result: RegionSizeGroupResult }`.
  Composition deliberately keeps strict 10-A read shapes/guards unchanged while snapshot purpose
  survives every catalog region/group read. A ready sample is not production authority.
- [Prepared parser](../../../../src/app/core/models/colonization-region-size-catalog.validation.ts):
  `parsePreparedRegionSizeSnapshot(value: unknown): PreparedRegionSizeSnapshot` validates required
  wrapper descriptors/keys, coherent map/planet/roster identities and exact complete ordinary
  membership partition using 10-A guards. Reuses canonical sample parser and supplied references.
  Rejects extra/nonordinary map region IDs and foreign/duplicate/missing loaded boundaries.
  All expected roster members must have valid geometry before their group can be ready.
- [Standalone catalog](../../../../src/app/core/services/data/colonization-region-size.catalog.ts):
  `ColonizationRegionSizeCatalog.loadPrepared(snapshot: unknown, tuning: unknown): void`,
  `getSnapshot(): PreparedRegionSizeSnapshot`, `getTuning(): RegionSizeTuning`,
  `getRegionSize(planetId: string, regionId: string): PreparedRegionSizeRead | undefined`,
  `getGroup(groupId: RegionNormalizationGroupId): PreparedRegionSizeGroupRead | undefined`.
  Reads before load throw `Prepared region size not loaded`; unknown/wrong-world keys return undefined,
  never a fabricated identity or multiplier. New models exported through existing model barrel.

## Median, quantile and tie convention

Copy/sort raw positive spherical steradians. Odd median uses middle area; even median uses a linear
midpoint. Quantiles use `(n - 1) * probability` with linear interpolation at 1/3 and 2/3.
Normal-range interpolation uses `lower + (upper - lower) * fraction` to avoid unnecessary overflow.
Raw areas, medians and cuts remain unrounded. Multiplier alone is
`clamp(sqrt(area / median), minimumMultiplier, maximumMultiplier)` from required supplied tuning.
Reject positive ratio underflow/overflow before sqrt; a clamp cannot hide invalid arithmetic.

Category comparisons use relative-only tolerance `64 * Number.EPSILON * max(abs(left), abs(right))`.
Below lower cut is Small, above upper cut Large; equality at either cut is Medium.
No absolute epsilon, ID tie break, multiplier ordering or gameplay rounding. Single/equal groups
are Medium; two unequal representably distinct areas are Small/Large. Near-equal areas within
documented comparison precision count as ties. Ties can omit categories or make counts unequal.
Distinct raw categories can share the same multiplier clamp.

Positive subnormal interpolation differences below `Number.MIN_VALUE / Number.EPSILON` reject as
`unsupported-precision`: weighted increments can underflow before addition and falsely turn cuts
into endpoints. Equal subnormal groups need no interpolation and remain valid. This is a numeric
representability boundary, not a gameplay area floor. 10-A spherical/libm precision limits remain.

## Completeness, authority and cache ownership

Complete ordinary roster is stable authored metadata, not loaded geometry count, eligibility,
projection category, coastline, focus, unlocks or residents. Mars uses one surface/coastal group;
Venus surface/coastal and underwater use separate groups. No cloud/Terminator/outpost/unassigned
entries added. Structural guards cannot prove that an externally authored roster omits no real region;
real-map authoring/approval remains external authority.

Canonical sample maps require exactly one validated boundary per loaded region. If a valid partial
sample has fewer regions than its expected complete roster, **all members of the affected group**
receive `missing-geometry`, including loaded members; never derive a subset median. Other independently
complete groups can be ready. Malformed maps/rosters/tuning fail load and retain prior cache.
Valid explicit unavailable real snapshots publish `absent-authority` for all expected groups/members,
without fabricated geometry or ready facts. Valid numerical group rejection publishes unavailable
group/member results, not partially ready reads.

Catalog owns one cache only. Parse/validate, detach with `structuredClone`, deep-freeze snapshot,
tuning and nested results, derive all groups, then publish once. Failed load preserves old snapshot,
tuning, group and read object identities and does not freeze caller input.
Successful explicit load replaces map+tuning+membership and all indexes together, even with same IDs.
Region key includes map/planet/region; group index is scoped to the one current map snapshot.
No mutable Map/array exposed; repeat reads return cached O(1) objects without sorting or recomputation.
Caller-retained old reads stay immutable but catalog retains no old snapshot/history cache.

## Files, tests and review fixes

New source files: normalization model/kernel, prepared catalog model/parser/catalog linked above.
Existing [model barrel](../../../../src/app/core/models/index.ts) exports new models.
Narrow fix in [geography shape validator](../../../../src/app/core/models/colonization-geography-shape.validation.ts):
check coverage own enumerable data descriptors before reading `type`; no sample authority widening.
Existing `SampleGeographyMap.purpose: 'sample'`, `loadSample()` and its integration surface unchanged;
existing sample isolation specs rerun, no expansion needed.

New specs/helpers:
- [Model contract specs](../../../../src/app/core/models/colonization-region-normalization.model.spec.ts).
- [Normalization math specs](../../../../src/app/core/systems/colonization/colonization-region-normalization.spec.ts),
  [validation specs](../../../../src/app/core/systems/colonization/colonization-region-normalization.validation.spec.ts),
  [helpers](../../../../src/app/core/systems/colonization/colonization-region-normalization.spec-fixtures.ts).
- [Catalog specs](../../../../src/app/core/services/data/colonization-region-size.catalog.spec.ts),
  [failed-load specs](../../../../src/app/core/services/data/colonization-region-size.catalog.validation.spec.ts),
  [cache specs](../../../../src/app/core/services/data/colonization-region-size.catalog.cache.spec.ts),
  [fixtures](../../../../src/app/core/services/data/colonization-region-size.catalog.spec-fixtures.ts).

Synthetic fixtures reuse existing sample-chain/reference/rectangle helpers. Explicit test membership
includes Mars sample-c despite its synthetic water category: tests stable membership, not a new
approved Mars geography rule. No final manifests/rosters/boundaries or JSON reference areas authored.
Coverage includes odd/even medians, small/equal/tied groups, raw categories versus clamps, separate
Mars/Venus groups, common-radius cancellation, reordered input, missing/foreign/duplicate IDs,
absent real authority, hostile descriptors, deep freeze, failed atomic replacement, changed geometry,
tuning/membership replacement and bounded lifetime across 20 map replacements.

Read-only reviewer identified subnormal interpolation and nested coverage accessor issues; both fixed
with focused regression tests. Re-review: no blocking bugs. New/changed code and specs <=200 lines.

## Validation and unchanged boundaries

- Focused normalization/catalog/geography regression run: **11 suites / 193 tests pass**.
- `npm test -- --watch=false`: **384 suites / 3,246 tests pass**.
- Separate `npm run build`: **pass**. Relevant editor diagnostics: no errors.
- No known failing specs or unresolved command approvals. Existing jsdom canvas diagnostics are
  nonblocking; no browser harness/E2E run or needed for this pure preparation scope.

**No new game signals, serialized size facts, production maps or founding permission.**
No live population/production/soft-capacity change, state/effect/timer, save-schema/migration,
active gameplay/founding registration, assets, renderer, procedural map authoring, adjacency/reach
bonus or GDD edit. A separate DataService mock-geography catalog may load complete
`purpose: 'mock'` geometry and expose explicitly mock area/size reads; this is temporary development
input, not production authority. This follow-up passes **5 files / 84 tests** and production build.
Current full suite: **433/436 files, 3,705/3,715 tests passed**; failures are outside the mock-size
catalog path in the Highly Developed proposal, population-math and known Venus Europa interaction
specs. Existing real-map/funding/runtime blockers remain. Prior 10-A staged edits left intact.

The user resolved the zero-star area edge on 2026-12-12: sealed-pioneer capacity is fixed at
**250,000 regardless of region size**, with normal tier thresholds. 10-C implements this in the
prepared resolver; positive-star capacity remains area-scaled. No live founding permission follows.

## Next chat

Start [10-C](10-c-population-production-scale.md) with this handoff,
[size model](../../../../src/app/core/models/colonization-region-size.model.ts),
[catalog/read model](../../../../src/app/core/models/colonization-region-size-catalog.model.ts),
[catalog](../../../../src/app/core/services/data/colonization-region-size.catalog.ts),
[tier](../../../../src/app/core/systems/colonization/colonization-tier.ts),
[population math](../../../../src/app/core/systems/colonization/colonization-population-math.ts),
[production model](../../../../src/app/core/models/colonization-production.model.ts),
[economy model](../../../../src/app/core/models/colonization-economy.model.ts) and their validators/specs.
Consume explicit size readiness/purpose; never substitute a multiplier or promote sample authority.
Code maps, programme/checklist and unfinished TODO updated; next sequence remains 10-C → D → E → 11.