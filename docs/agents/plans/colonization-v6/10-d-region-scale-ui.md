# 10-D — prepared region-size and settlement-scale UI

## Goal and dependencies

Prepared implementation complete **2026-12-11**; [source handoff](10-d-handoff.md).
23 focused suites / 164 tests, full 399 suites / 3,457 tests and production build pass.
Browser interaction/screenshots unavailable; no visual pass claimed. Live/save cutover remains blocked.

Show descriptive Small/Medium/Large and whole-resident estimated soft capacity in prepared ordinary
detail, including current/projected Habitability. Execute **10-A → 10-B → 10-C → 10-D → 10-E → 11**;
require A–C executor handoffs and actual source, not only proposed signatures.

Read [Plan10 handoff](10-handoff.md), [10-C](10-c-population-production-scale.md),
[Addendum2](../../../GDD/Helioscape%20-%20Colonization%20GDD%20-%20Addendum%202%20-%20Region%20Size%20%28Revised%29.md),
[panel code map](../../../code-map/orrery-and-planet-panel.md), [population decisions](../../decisions/colonization-economy.md),
[TODO](../../TODO.md) and [open questions](../../OPEN-QUESTIONS.md). Keep native-game interaction
and existing accessibility basics; no broad accessibility or renderer expansion.

## Architecture and public read intentions

Immutable B size read + current/forecast characteristics + C capacity tuning produce a read-only
detail view. Pure system helper owns capacity derivation; components format values through `computed()`.
Caller-supplied preparation remains explicit and blocked, never a prototype-to-v6 adapter.

- Add required discriminated `regionScale` facts to prepared ordinary location/settlement contracts.
  Ready facts carry same map/planet/region identity as B; unavailable is explicit. Cloud/site,
  Terminator and outpost branches must not accept/display ordinary region area.
- A proposed `getPreparedRegionScaleRead()` returns current capacity and independently available
  forecast capacity using the shared C resolver; category/multiplier are unchanged by projection.
- Focus choice cannot change Habitability capacity. Match selected region identity and selected
  forecast context; a foreign/absent size group never becomes Medium or baseline capacity.
- No new `GameStateService` signals or mutation methods. Existing input/signals own transient
  selection/forecast/disclosure; no timers, listeners, subscriptions, RAF, effects or save fields needed.

## Existing files to inspect and change

- [Preparation model](../../../../src/app/features/planet-panel/colonization/colonization-preparation.model.ts)
  — exact location/settlement/forecast contracts; keep ordinary versus atmospheric discriminants clear.
- [Preparation guard](../../../../src/app/features/planet-panel/colonization/colonization-preparation-guard.ts)
  — reject foreign map/world/region size and inconsistent nested economy/milestone size rows;
  preserve planet economics independently of local selected-target mismatch.
- [Detail model](../../../../src/app/features/planet-panel/colonization/colonization-panel-detail.model.ts)
  — selected identity gating, no prototype conversion or silent ordinary interpretation.
- [Actual prepared detail component](../../../../src/app/features/planet-panel/colonization/colonization-prepared-detail.component.ts),
  [HTML](../../../../src/app/features/planet-panel/colonization/colonization-prepared-detail.component.html) and
  [SCSS](../../../../src/app/features/planet-panel/colonization/colonization-prepared-detail.component.scss)
  — display from derived reads. The component is named `ColonizationPreparedDetailComponent`;
  do not invent a panel-detail component filename.
- [Population display](../../../../src/app/features/planet-panel/colonization/colonization-display.ts),
  [preparation display](../../../../src/app/features/planet-panel/colonization/colonization-preparation-display.ts),
  [shared preparation styles](../../../../src/app/features/planet-panel/colonization/colonization-preparation.scss)
  and [tokens](../../../../src/styles/tokens.scss) — reuse whole-number/token conventions.
- [Panel state](../../../../src/app/features/planet-panel/colonization/colonization-panel-state.service.ts),
  [actions](../../../../src/app/features/planet-panel/colonization/colonization-panel-actions.service.ts) and
  [overview](../../../../src/app/features/planet-panel/overview/overview.component.ts) — audit forwarding
  only. Existing commands, confirmation, drafts, focus permissions and absent-authority behavior stay intact.

Proposed new files, **not existing before execution**:

- **src/app/core/systems/colonization/colonization-region-scale-read.ts** and matching proposed spec
  — pure current/projected scale view from B/C contracts; no component-owned game math.
- **src/app/features/planet-panel/colonization/colonization-region-scale-display.ts** and matching
  proposed spec — format descriptive category and estimated whole-resident capacity/unavailable copy.
  Split presentation into a proposed focused region-scale child component only if required to keep
  all code/spec files ≤200 lines; name its TS/HTML/SCSS/spec explicitly in executor handoff.

## Milestone D1 — exact prepared facts and projection read

- [x] Update contracts and guards directly with required ready/unavailable facts; no optional area
  field, multiplier-one default, assumed real map or newly permissive founding flag.
- [x] Derive current scale using current Habitability; derive projected scale only from the supplied
  selected-phase characteristic snapshot. Same geographic area/group/median/category in both.
- [x] Forecast absence stays absent; fixed zero-star capacity is independent of valid or unavailable
  region area. Positive-star reads never borrow a forecast capacity or an unrelated settlement's size.
- [x] Prepared region and existing ordinary settlement views use the same helper. Do not duplicate
  C math inside template/component, or use matching Fertility/Minerals as capacity stars.
- [x] Directly update [preparation fixtures](../../../../src/app/features/planet-panel/colonization/colonization-preparation.spec-helpers.ts)
  and all callers. Retain C's complete required economy query rows; no old-shape compatibility adapter.

## Milestone D2 — display and styles

- [x] Show size as descriptive text, e.g. `Region size: Small`; keep exactly the existing Minerals,
  Fertility and Habitability star rows. No fourth star, numeric size score or size-focused resource.
- [x] Show `Estimated settlement scale: approximately 2,100,000 residents` using locale whole units.
  Floor fractional derived capacity for informative display; exact tier thresholds remain C's ceil
  values. Do not show decimal millions from the illustrative GDD example without explicit approval.
- [x] Explain `Soft population capacity, not a hard limit` and Habitability's role for every ordinary
  focus. Current and forecast estimates are labelled distinctly; projections do not grant eligibility.
- [x] Display specific unavailable group/geometry/policy copy instead of zero, Medium, invented
  reference values or a baseline estimate. Samples remain labelled preparation, not live authority.
- [x] Reuse approved tokens, BEM and co-located SCSS; teal for forecast, existing readability/scaling.
  No new art/audio assets required. Preserve illustration toggle and numerical forecast visibility.
- [x] Keep total residents, named focuses and capped outputs; no role headcounts/worker sliders.
  Cloud/Terminator hard-capacity displays remain their existing fixed/special model, unchanged by size.

## Milestone D3 — tests and acceptance

- [x] Extend existing [prepared-detail specs](../../../../src/app/features/planet-panel/colonization/colonization-prepared-detail.component.spec.ts),
  [detail-model specs](../../../../src/app/features/planet-panel/colonization/colonization-panel-detail.model.spec.ts),
  [guard specs](../../../../src/app/features/planet-panel/colonization/colonization-preparation-guard.spec.ts),
  [preparation-display specs](../../../../src/app/features/planet-panel/colonization/colonization-preparation-display.spec.ts)
  and [overview specs](../../../../src/app/features/planet-panel/overview/overview-colonization.component.spec.ts).
- [x] Low Habitability/high Fertility agriculture stays small in capacity but productive per resident;
  equal traits give identical scale across ordinary focus choices. Labels use B raw-area categories.
- [x] Projection changes capacity through Habitability only, never category/reference; current facts,
  founding costs, reach, time and commands remain unchanged. Hiding art preserves scale numbers.
- [x] Wrong world/map/region and incomplete positive-star groups remain honest; zero-star capacity
  uses the fixed sealed-pioneer value. Special site/cloud/Terminator/outpost/prototype records
  display no ordinary area estimate.
- [x] Extend [Plan10 form regressions](../../../../src/app/features/planet-panel/colonization/colonization-plan10-form.spec.ts)
  and [review regressions](../../../../src/app/features/planet-panel/colonization/colonization-plan10-review.spec.ts)
  when forwarding changes: selected-target guards, Back, same-context New, stale/duplicate commit,
  per-target drafts and hydrate/reset clearing remain intact. No v6 action becomes enabled.
- [x] Executor runs focused/full Vitest then separate `npm run build`. If built-in browser interaction
  is available, manually inspect ordinary/special detail, forecast and small-height/high-scale layout.
  Otherwise report visual verification unavailable; no external/TEMP harness or E2E.

## Blockers, durable handoff and next chat

Final real geography and funded runtime producers are still missing; they do not block synthetic
prepared UI tests. Do not alter globe masks/materials, camera, recommendations, adjacency, live
prototype formulas, funding, timing, save schema or GDD. No final map or broad a11y prerequisite.

Executor creates **docs/agents/plans/colonization-v6/10-d-handoff.md** with changed contracts/files,
copy/format precision, projection and guard behavior, tests/visual limits, known approvals/failures,
and no persisted size facts or live activation. Update smallest panel/model/core maps and unfinished
TODO only for actual changes. Next fresh chat reads handoff plus [10-E](10-e-reconciliation-validation.md),
new size/capacity/scale helpers and existing prepared-detail/guard specs. Keep the programme route current.