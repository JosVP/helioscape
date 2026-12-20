# 10-A — region area kernel and strict contracts

## Goal and execution order

Prepare deterministic spherical area for the existing authored geographic footprints, plus strict
size tuning/read contracts. No gameplay activation. Execute **10-A → 10-B → 10-C → 10-D → 10-E → 11**;
finish this plan and its source-based handoff before starting the next fresh chat.

**Prepared 2026-12-10.** [Source handoff](10-a-handoff.md): 103 focused tests,
378 suites / 3,145 tests and production build pass. No live activation or save change.

Depends on prepared [Plan02](02-geography-reach.md) geometry and [Plan10 handoff](10-handoff.md).
Read [AGENTS](../../../../AGENTS.md), [code map](../../../CODE_MAP.md), relevant model/core maps,
[Addendum2](../../../GDD/Helioscape%20-%20Colonization%20GDD%20-%20Addendum%202%20-%20Region%20Size%20%28Revised%29.md),
[population decisions](../../decisions/colonization-economy.md), [geography decisions](../../decisions/colonization-geography.md),
[TODO](../../TODO.md) and [open-question handover](../../OPEN-QUESTIONS.md), then the source below.

## Verified starting point and authority

- Plans01–04 are prepared, not complete live systems. 05A/funding/06/07 cutover remains inactive.
- Plan10 final post-review verification passed **375 suites / 3,093 tests**; historical baseline only.
- [Geometry model](../../../../src/app/core/models/colonization-geometry.model.ts) explicitly uses
  planar equirectangular longitude/latitude degrees, Polygon/MultiPolygon, seam splitting at ±180,
  horizontal pole edges and orientation-independent rings. It does **not** mean geodesic edges.
- [Sample map model](../../../../src/app/core/models/colonization-geography.model.ts) permits only
  `purpose: 'sample'`; [catalog](../../../../src/app/core/services/data/colonization-geography.catalog.ts)
  has isolated `loadSample()`, no DI/startup or founding adapter. Preserve that boundary.
- [Population tuning](../../../../public/data/colonization/economy.json) supplies 750,000 per star
  and 0.15/0.4/0.75 thresholds. Addendum's square-root scaling and 0.7/1.5 clamps are provisional.

## Architecture and public API intentions

Existing geographic rings remain the single boundary source. A pure area kernel integrates their
mapped spherical footprints; 10-B owns complete-group medians/categories, 10-C shared capacity,
10-D read-only display. No new signals, effects, timers, root mutations or save fields.

Proposed new paths below are implementation targets, **not existing files**:

- **src/app/core/models/colonization-region-size.model.ts** — readonly `RegionSizeTuning`,
  `RegionNormalizationGroup`, membership/complete-roster contracts and `RegionSizeRead` union.
  Ready reads carry map/planet/region/group identity, steradians, median, multiplier and category;
  unavailable reads name missing geometry, incomplete group or absent authority. Never infer permission.
- **src/app/core/models/colonization-region-size.validation.ts** and matching proposed spec —
  unknown-input guards, finite positive areas/clamps, ordered bounds and coherent identities.
- **src/app/core/systems/colonization/colonization-spherical-area.ts** and matching proposed spec —
  `getSphericalRegionArea(geometry)` returns typed positive steradians or explicit rejection.
  Split focused segment helpers if needed; every code/spec file must remain ≤200 lines.

## Milestone A1 — contracts and provisional JSON tuning

- [x] Add required `regionSize` inside `ColonyPopulationTuning`: square-root relationship identifier,
  `minimumMultiplier: 0.7`, `maximumMultiplier: 1.5`. Keep values editable in
  [economy JSON](../../../../public/data/colonization/economy.json); no authored `referenceAreas`.
- [x] Update [population model](../../../../src/app/core/models/colonization-population-tuning.model.ts),
  [economy guards](../../../../src/app/core/models/colonization-economy.validation.ts) and
  [model barrel](../../../../src/app/core/models/index.ts). Reuse required
  [definition contracts](../../../../src/app/core/models/colonization-contract-definitions.model.ts)
  and [loader](../../../../src/app/core/services/data/colonization-contract-loader.ts); no fallback load.
- [x] Extend existing [economy validation spec](../../../../src/app/core/models/colonization-economy.validation.spec.ts),
  [contract-config spec](../../../../src/app/core/models/colonization-contract-config.validation.spec.ts)
  and [contract definitions validator](../../../../src/app/core/models/colonization-contract-definitions.validation.ts).
  Update every explicit population-tuning fixture directly; no optional compatibility field/default.
- [x] Specify required complete normalization rosters keyed by stable region IDs, distinct from
  geometry coverage and current eligibility. Completeness must describe the whole ordinary group,
  not the selected/loaded/eligible subset. 10-B validates and consumes this contract.

## Milestone A2 — spherical integration of mapped straight segments

- [x] Reuse [geometry validator](../../../../src/app/core/models/colonization-geometry.validation.ts)
  and [ring validator](../../../../src/app/core/models/colonization-geometry-ring.validation.ts).
  Preserve planar topology and segment meaning; update geometry comments only to route area ownership.
- [x] Preferred deterministic analytic kernel: on radians, integrate `sin(latitude) d(longitude)`
  along each straight longitude/latitude segment. Its contribution is
  $\Delta\lambda\,\sin((\phi_0+\phi_1)/2)\,\operatorname{sinc}(\Delta\phi/2)$,
  with the continuous `sinc(0)=1` case. Use absolute ring integral, subtract absolute hole integrals,
  then sum disjoint polygon pieces. Explain sign/orientation convention and numerical error handling.
- [x] Use stable small-angle evaluation and compensated summation where needed. Validate finite,
  positive final area and spherical bounds; do not repair negative hole totals or erase tiny regions
  with a gameplay epsilon. A rigorously bounded deterministic alternative needs documented evidence.
- [x] Keep authored seam splits and pole edges. No implicit wrap/stitch/complement, triangulated
  great-circle chords, flat shoelace gameplay area or raster-pixel area. Steradians suffice because
  planet radius cancels within each group's ratios; no physical radius tuning/GIS dependency needed.

## Milestone A3 — tests and acceptance

- [x] Analytical spherical band rectangle: $A=\Delta\lambda(\sin\phi_N-\sin\phi_S)$.
  Equal flat rectangles at equator/high latitude must differ in spherical area as expected.
- [x] Test oblique mapped edges, concavity, holes, reversed ring winding, reordered pieces,
  seam-split equivalence, explicit north/south pole bands, tiny valid regions and malformed input.
- [x] Use [existing geography fixtures](../../../../src/app/core/models/colonization-geography-test-fixtures.ts)
  only as synthetic inputs; add focused proposed **colonization-region-size.spec-fixtures.ts**
  beside the new model for shared analytical fixtures. No final map authoring is required.
- [x] Missing/invalid tuning rejects; no median/reference placeholder or multiplier-one fallback.
- [x] Executor runs focused Vitest specs, full `npm test -- --watch=false`, then separate
  `npm run build`, with visible output. No tests/build run merely to write this documentation.

## Narrow open edge, blockers and non-goals

**Resolved 2026-12-12:** user approved fixed sealed-pioneer capacity 250,000 at zero Habitability,
independent of region area, with the normal 15%/40%/75% tier thresholds. The 10-C resolver uses
authored tuning and does not require an available area read for zero stars, while still validating
region identity. No zero thresholds or free tiers; actual population must meet the normal thresholds.
Positive-star capacity continues to use the area multiplier. Production geography and live founding
authority remain separate.

Normalization membership is proposed stable authored metadata: Mars ordinary surface/coastal;
Venus surface/coastal versus underwater. A genuine contradictory authored case needs review, not
projection-driven regrouping. Complete real groups are unavailable until authored; complete synthetic
groups can test math but never authorize founding. No final maps, chronology, renderer, broad a11y,
paid commands, save migrations, assets or runtime registration belong here. Do not edit the GDD.

## Durable handoff and next chat

Executor creates **docs/agents/plans/colonization-v6/10-a-handoff.md**, not during planning.
Record files, exact APIs/contracts, algorithm/error bounds, fixture updates, validation results,
known failures/approvals and zero-star edge. State **no persisted area/median/multiplier/category/
soft-capacity or save-schema change; no live activation**. Update smallest relevant code maps and
unfinished TODO only for actual changes; do not remove live blockers because preparation passed.
Next read this handoff plus source and [10-B](10-b-region-size-catalog.md); start with the new size
model/kernel and existing sample geography catalog. Keep the existing programme route current.