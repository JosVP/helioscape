# 10-D handoff — prepared region size and settlement scale UI

## Status and scope

Prepared implementation complete **2026-12-11**. Read [10-D plan](10-d-region-scale-ui.md),
[10-B handoff](10-b-handoff.md), [10-C handoff](10-c-handoff.md) and actual source below.
Ordinary prepared details now show descriptive size and independent current/projected soft-capacity
estimates. All v6 actions remain blocked; sample geometry is not live founding permission.

**No persisted size facts/save-schema changes or live activation.** No root mutation/signals,
new timers/effects/listeners/subscriptions/RAF, funded commands, geography authoring, renderer,
recommendations, GDD changes or new assets. Only a component computed read was added.

## Exact core contracts and APIs

New [region-scale model](../../../../src/app/core/models/colonization-region-scale.model.ts),
[facts guard](../../../../src/app/core/models/colonization-region-scale.validation.ts) and
[pure reader](../../../../src/app/core/systems/colonization/colonization-region-scale-read.ts):

- `PreparedRegionScaleFacts` requires `mapId: string`, `regionSize: PreparedRegionSizeRead` and
  `populationTuning: ColonyPopulationTuning | null`. No optional dependency or multiplier-one default.
  `mapId` is explicit expected ownership, must match B's inner read, not proof of real authority.
- `isPreparedRegionScaleFacts(unknown)` validates required own enumerable data, B envelope, exact
  map identity and tuning/null; hostile accessors, reflection traps and revoked proxies reject.
- `PreparedRegionScaleQuery` requires `planetId`, `regionId`, `regionScale`,
  `currentHabitabilityStars` and `forecastHabitabilityStars: number | null`. No focus input.
- `getPreparedRegionScaleRead(unknown)` returns `PreparedRegionScaleRead` with
  `regionSize: PreparedRegionSizeRead | null`, `current: OrdinaryPopulationCapacityResult` and
  `forecast: OrdinaryPopulationCapacityResult | null`.
- Valid base identity delegates to C once per supplied snapshot, using the same size/tuning. Current
  and forecast stars are independently validated by C; unavailable/invalid positive-star results
  never hide the other. Zero-star reads use fixed capacity. Null forecast stays absent; no projected
  capacity substitutes for current capacity.
- Base malformed/missing/foreign map/world/region returns null size, rejected current and null forecast.
  Explicit unavailable B size retains its reason and yields `region_size`, never fabricated category.
  Returned envelope/results/factors are detached and frozen; caller facts are not frozen or mutated.
- Projection changes only Habitability capacity, not geographic area/category/group/reference. No
  second size factor, hard cap, eligibility or productivity derivation. Exact C tier ceilings unchanged.
- [Model barrel](../../../../src/app/core/models/index.ts) exports new scale contracts.

## Required prepared detail facts and coherence

[Preparation model](../../../../src/app/features/planet-panel/colonization/colonization-preparation.model.ts)
now uses discriminated `PreparedRegionLocationDetail` / `PreparedSiteLocationDetail` and
`PreparedOrdinarySettlementDetail` / `PreparedCloudSettlementDetail`, retaining public location and
settlement unions. Ordinary location/settlement requires `regionScale: PreparedRegionScaleFacts`.
Site/cloud/Terminator/outpost branches prohibit it with `regionScale?: never` and runtime exclusion.

[Scale guard](../../../../src/app/features/planet-panel/colonization/colonization-preparation-scale-guard.ts)
exports `hasCoherentPreparedScale()` and `hasCoherentScaleEconomy(detail | null, query)`:

- Required own scale descriptor validates before reading; match owning planet and ordinary region
  identity, using settlement's region rather than settlement ID. Special own area fields reject,
  even explicit undefined; special rendering suppresses area regardless of malformed extra facts.
- [Shared preparation guard](../../../../src/app/features/planet-panel/colonization/colonization-preparation-guard.ts)
  validates complete nested economy and milestone-economy query shapes before coherence checks.
- All ordinary rows plus any ordinary local detail share map/purpose. Same-group reads share readiness
  and ready median; independent Venus surface/coastal and underwater groups may use different medians.
  Same-region facts match exactly, including area/category/multiplier/reference/status/reason; supplied
  population/tier/size tuning agrees with the detail. No mixed sample/absent-real snapshot economics.
- Internal economics checks run even with `detail: null` or unrelated selection. Valid planetary
  economics/history remain independent of selected target; existing selected-preparation helper hides
  only local detail/founding. Missing/foreign scale does not become Medium or baseline capacity.
- [Canonical fixtures](../../../../src/app/features/planet-panel/colonization/colonization-preparation.spec-helpers.ts)
  now supply explicit matching scale/tuning; `preparedRegion(multiplier)` and `preparation(multiplier)`
  carry identical scale into UI and nested economy. No compatibility adapter or optional ordinary path.

## Display and visual contract

New [scale formatter](../../../../src/app/features/planet-panel/colonization/colonization-region-scale-display.ts)
exports `PreparedRegionScaleDisplay` / `getPreparedRegionScaleDisplay()`.
[Actual prepared detail](../../../../src/app/features/planet-panel/colonization/colonization-prepared-detail.component.ts)
adds computed `regionScale`; core owns all capacity math, formatter owns presentation.

- Text: `Region size: Small/Medium/Large`, `Estimated settlement scale: approximately … residents`.
  Locale whole units floor fractional C capacity once for display; never round exact tier thresholds.
- Existing forecast section independently labels `Projected estimated settlement scale`; supplied
  phase snapshot only. No live phase lookup, context inference, invented forecast or fourth star.
- Explain `Soft population capacity, not a hard limit; Habitability determines capacity for every
  ordinary focus.` Samples explicitly say `Preparation sample—not live founding authority.`
- Specific missing geometry, incomplete group, absent authority, invalid area/geometry/tuning,
  unsupported precision and missing population tuning copy. Zero-star capacity displays the fixed
  authored sealed-pioneer value even when area is unavailable. No decimal millions, numeric size
  score, free tier, invented zero or category fallback.
- Existing Minerals/Fertility/Habitability rows, total residents, named focuses and capped outputs
  remain. Cloud/Terminator/outposts show no ordinary estimate. No worker sliders/headcounts.
- [HTML](../../../../src/app/features/planet-panel/colonization/colonization-prepared-detail.component.html)
  preserves illustration toggle and numerical forecast visibility when art is hidden.
  [Co-located SCSS](../../../../src/app/features/planet-panel/colonization/colonization-prepared-detail.component.scss)
  uses existing BEM/token palette, teal projected copy and wrapping; no new token/asset required.

## Caller audit and tests

Panel state/actions, overview component and prepared-panel composition forward the same existing
model/guards; no source changes required. Selected-detail model remains unchanged. All required
fixture callers reconciled directly. Live prototype formulas, commands/drafts/confirmation, globe,
camera, reach, founding costs, timeline/hydration and save owners remain unchanged.

New core facts-guard/scale-read, formatter and focused Angular scale specs cover exact identities,
independent gates, fractional/extreme capacity, all categories, no focus bonus, special suppression,
missing authority and art dismissal. Updated original detail, preparation guard/display, detail-model,
Plan10 form/review and overview specs preserve Back/New, stale/duplicate/timeline rejection and
per-target drafts. Positive eligibility/ready scale still cannot enable funded v6 actions.

New [scale coherence specs](../../../../src/app/features/planet-panel/colonization/colonization-preparation-scale-guard.spec.ts)
and [group coherence specs](../../../../src/app/features/planet-panel/colonization/colonization-preparation-group-coherence.spec.ts)
cover nested economy/milestone disagreement, no-detail/unrelated selection, map/purpose/group median
and independent Venus groups. Reviewer found the no-detail bypass and same-group median gap;
both fixed with regressions, targeted re-review clear.

## Verification, limits and next chat

- Focused core scale + all colonization panel/overview specs: **23 suites / 164 tests passed**.
- Full `npm test -- --watch=false`: **399 suites / 3,457 tests passed**.
- Separate `npm run build`: **passed**. Relevant editor diagnostics clear.
- `git diff --check`: passed. Reviewer checked 25 owned files, all ≤200 physical lines, maximum 184.
- No known failing specs. Angular export namespace spy was replaced with public resolver-equivalence
  assertions; overview intentionally retains unavailable placeholders, now tested correctly.
- **Browser interaction/screenshots unavailable; compact/high-scale visual verification not performed.**
  No external/TEMP harness or E2E installed. Source wrapping/DOM tests are not a fabricated visual pass.
- Earlier staged work preserved; no staging, reset or commit performed.
- User approved fixed zero-Habitability capacity **250,000 regardless of region size** on 2026-12-12;
  focused validation covers current/forecast reads and unavailable area. This prepared display does
  not authorize live founding. Real geography, chronology/funding/runtime/descent/stable annual-award blockers remain in
  [TODO](../../TODO.md) and owning decisions; no live release approval implied.

Next **[10-E reconciliation validation](10-e-reconciliation-validation.md)**, not Plan11 yet.
Read A–D handoffs and actual area/normalization/B catalog/C capacity/potential/D scale/guard source.
First sources: [scale reader](../../../../src/app/core/systems/colonization/colonization-region-scale-read.ts),
[size catalog](../../../../src/app/core/services/data/colonization-region-size.catalog.ts),
[capacity](../../../../src/app/core/systems/colonization/colonization-population-capacity.ts),
[prepared detail](../../../../src/app/features/planet-panel/colonization/colonization-prepared-detail.component.ts),
and scale/group guard specs above. 10-E adds analytical end-to-end geometry/group/consumer/UI parity,
stress/cache tests and explicit Plan11 preparation gate; do not manufacture a funded annual scaffold.