# 10-E — reconciliation integration, stress tests and Plan11 preparation gate

## Goal and dependencies

Validated **2026-12-11**; [executor handoff](10-e-handoff.md). Ten new integration/stress suites
passed 76 tests; full suite passed 409 suites / 3,533 tests and production build passed.
**Ready for Plan11 preparation, not live release.** Browser visual verification unavailable.

Prove A–D geometry/group/capacity/consumer/UI parity on deterministic prepared fixtures, then hand
off to Plan11 preparation with explicit live blockers. Execute **10-A → 10-B → 10-C → 10-D → 10-E → 11**;
read all four executor-created handoffs and their actual source first. Plans are not completion evidence.

Read [Plan02](02-geography-reach.md), [03](03-population-focus.md), [04](04-economy-reserves.md),
[09](09-milestones-culture.md), [Plan10 handoff](10-handoff.md), [Plan11](11-globe-rendering.md),
[programme](README.md), [Addendum2](../../../GDD/Helioscape%20-%20Colonization%20GDD%20-%20Addendum%202%20-%20Region%20Size%20%28Revised%29.md),
[decision index](../../DECISIONS.md), [TODO](../../TODO.md) and [open questions](../../OPEN-QUESTIONS.md).
Use relevant economy/geography/progression decision categories, not stale approvals in old plan prose.

## Architecture and verification boundary

Canonical geographic rings feed A spherical area and B immutable normalization. B feeds C shared
ordinary capacity and D descriptive UI. C's tier, growth pressure, D3 production cap, economy and
Highly Developed proposals must agree. Plan11 later rasterizes those **same** geographic footprints
for masks/picking; resolution/UV/projection can never become a gameplay area source.

No new public game APIs/signals expected here. Fix focused parity bugs in their A–D owners rather
than adding a parallel integration calculator. Pure/read-only results are not paid receipts or active
runtime. All proposed new code/spec files must remain ≤200 lines.

## Existing tests and source entry points

- [Geometry validation specs](../../../../src/app/core/models/colonization-geometry.validation.spec.ts),
  [ring specs](../../../../src/app/core/models/colonization-geometry-ring.validation.spec.ts),
  [sample catalog specs](../../../../src/app/core/services/data/colonization-geography.catalog.spec.ts)
  and [geometry fixtures](../../../../src/app/core/models/colonization-geography-test-fixtures.ts).
- [Population capacity specs](../../../../src/app/core/systems/colonization/colonization-population-capacity.spec.ts),
  [exact math specs](../../../../src/app/core/systems/colonization/colonization-population-math.spec.ts),
  [secondary production specs](../../../../src/app/core/systems/colonization/colonization-secondary-production.spec.ts),
  [economy dimensions stress](../../../../src/app/core/systems/colonization/colonization-economy-dimensions-stress.spec.ts)
  and [economy review regressions](../../../../src/app/core/systems/colonization/colonization-economy-review-regressions.spec.ts).
- [Highly Developed specs](../../../../src/app/core/systems/colonization/colonization-highly-developed.spec.ts),
  [prepared-detail specs](../../../../src/app/features/planet-panel/colonization/colonization-prepared-detail.component.spec.ts),
  [guard specs](../../../../src/app/features/planet-panel/colonization/colonization-preparation-guard.spec.ts)
  and [Plan10 review specs](../../../../src/app/features/planet-panel/colonization/colonization-plan10-review.spec.ts).
- A–D newly implemented area, normalization, catalog, capacity, potential and scale-read specs;
  read exact paths/APIs from handoffs, not assumptions about the proposed implementations.

Proposed new files, **not existing before execution**:

- **src/app/core/systems/colonization/colonization-region-size.integration.spec.ts** — canonical
  boundary/group to capacity/tier/growth/D3/economy/achievement parity, using analytical expected values.
- **src/app/core/systems/colonization/colonization-region-size-stress.spec.ts** — deterministic
  permutation, latitude/seam/pole, numerical range and cache invalidation cases; no wall-clock flakiness.
- **src/app/features/planet-panel/colonization/colonization-region-scale.integration.spec.ts** —
  core-to-prepared-detail/projection identity and display parity, without a live runtime producer.
- **src/app/core/testing/colonization-region-size-test-fixtures.ts** — focused complete synthetic
  Mars/Venus group builders and explicit incomplete/absent-authority fixtures, shared if needed.

## Milestone E1 — geometry and normalization integration

- [x] Known spherical bands establish analytical area, not copied outputs from the tested kernel.
  Include equal flat rectangles at different latitudes, oblique mapped edges, holes/islands, reversed
  rings, split dateline and explicit pole bands. Area remains independent of renderer resolution.
- [x] Complete synthetic Mars, Venus surface/coastal and Venus underwater groups produce independent
  medians/terciles. Same normalized ratios yield same multiplier even with different planet radii.
- [x] Raw areas drive ties/categories; clamp saturation does not collapse descriptive distinctions.
  Test B's exact documented small-group/tie convention, no ID-based tie break or random ordering.
- [x] Excluded cloud/Terminator/outpost/unassigned facts cannot alter group statistics. Missing expected
  real member/boundary/authority stays unavailable, never a ready partial-group reference.
- [x] Immutable load/reload/failure/reordering tests prove stable cache identity and atomic replacement.
  Instrument repeated reads to prove no repeated area/sort work; bounded cache, no per-frame rebuild.

## Milestone E2 — capacity, annual consumer and UI parity

- [x] Small/median/large/clamped fixtures exercise all ordinary focuses with equal Habitability;
  matching Fertility/Minerals alter role output, never underlying scale. No direct output multiplier.
- [x] Exact scaled 15/40/75% thresholds agree in tier, secondary eligibility, economy and first
  Highly Developed observation. Test one resident below/at/above, fractional factors and unsafe counts.
- [x] D3 potential uses same area-adjusted capacity, base rate, matching stars and tier; capped
  secondary output is applied once. Activation population/target/remainder do not change with size.
- [x] Approved focus-neutral natural growth uses capacity only for existing pressure; no extra area
  growth curve, fee or hard cap. Prepared fractions remain precise; ordinary retained whole residents
  are never destroyed by smaller capacity/trait changes.
- [x] Current/forecast UI estimates match C values under whole-unit display rules; category/group/
  area stay fixed. Foreign selected region/map/world facts and incomplete groups stay unavailable.
- [x] Audit all C caller/model changes again, including annual interval inputs, milestone queries,
  supplied funded accounting display and any funded economy query introduced since planning.
  There was no funded annual economy query in starting source; do not manufacture one for this gate.
- [x] Closing-boundary births/arrivals update current reads only, not preceding-year output/need.
  Test supplied historical snapshots and repeat observations, not a fictional live coordinator.
  Existing Highly Developed facts/occurrences remain one-shot; later threshold changes do not revoke them.
- [x] Zero-Habitability size treatment is either explicitly authorized with known sealed250k policy
  or narrowly gated; report exact unresolved edge, no zero thresholds/free tiers. Cloud/Terminator
  fixed capacities and underwater single-focus/zero-mineral restrictions remain unchanged.

## Milestone E3 — source validation and documentation closure

- [x] Run focused affected specs; then full `npm test -- --watch=false`; then separate `npm run build`.
  Use existing appropriate tasks or simple visible commands, no chained scripts/log capture/E2E.
  Plan10's 375/3,093 pass is baseline evidence, never the result of this execution.
- [x] Check file lengths, required query fixtures/guards, model exports and absence of legacy defaults.
  No areas, medians, multipliers, categories or soft capacities inserted into serialized state.
- [x] With built-in browser interaction available, manually inspect ordinary region/settlement current
  and forecast reads, special details, disabled founding and scaled compact layouts. Otherwise state
  browser verification unavailable; no external/TEMP harness or fabricated visual pass.
- [x] Executor updates smallest core/model/panel code maps for actual APIs. Keep TODO unfinished-only;
  delete only actually completed work, never live activation/map blockers on a preparation pass.
  Record a genuine zero-star decision edge with exact context in its owning decision/open-question
  record if still needed; do not reopen unrelated settled questions or edit the GDD.
- [x] Update [programme router](README.md) and [Plan11](11-globe-rendering.md) readiness with actual
  A–E execution evidence. The planning task already recorded the intended sequence, not completion.

## Explicit Plan11 preparation gate and live release blockers

**Ready for Plan11 preparation** only when geometry/consumer/UI parity fixture tests pass, exact
contracts/tie/precision policies are documented, A–D callers are reconciled and E handoff names all
remaining gates. Plan11 reuses the same mapped straight-edge footprints; no silent great-circle
reinterpretation or raster-area normalization. Future CPU/GPU mask/picking parity is owned by 11,
not falsely claimed tested here. Pure renderer preparation may use labelled synthetic fixtures.

**Not live release approval:** final approved shared-edge ordinary maps/complete groups, safe sites,
atmospheric graph/recommendations, D5 and relevant Venus/Terminator authoring gates remain outstanding.
05A chronology, funded05, exact01–04 runtime/save cutover, actual06/07 transport/descent and stable09
annual awards are still owning prerequisites for activation. No chronology/final-map dependency may
retroactively block successful math/UI preparation. No unrelated renderer implementation, GIS install,
map editor, broad a11y, assets, migration or paid command is included in this plan.

## Durable handoff and exact next chat

Executor creates **docs/agents/plans/colonization-v6/10-e-handoff.md** with changed files, final APIs,
analytical fixtures/parity evidence, full test/build results, visual limits, known failures/approvals,
zero-star treatment, live blockers and explicit Plan11 preparation readiness. Confirm no persisted
size facts/save-schema changes or activation. No commit without separate user instruction.
Next read this handoff plus [Plan11](11-globe-rendering.md), actual A/B geometry/catalog contracts,
[surface controller](../../../../src/app/features/orrery/orrery-colonization-surface-controller.ts),
[surface model](../../../../src/app/features/orrery/orrery-colonization-surface.model.ts),
[pointer helper](../../../../src/app/features/orrery/orrery-pointer.ts) and
[shared material](../../../../src/app/shared/rendering/planet-surface-material.ts).