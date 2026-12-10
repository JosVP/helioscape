# Plan10 handoff — read-only UI preparation + honest prototype controls — 2026-12-10

Read this handoff **plus source**, not the previous transcript. User authorized Plan10 now,
not Addendum 2 reconciliation or coordinated v6 activation. Starting tree clean except the user's
untracked Addendum document; it remains untouched. No commit, package/dependency or asset changes.
Owning scope: [Plan10](10-colonization-ui.md), [Plan09 handoff](09-handoff.md),
[unfinished work](../../TODO.md), [decision index](../../DECISIONS.md).

## Reviewer fixes — 2026-12-10

All seven concrete findings addressed; prepared-only scope retained. This follow-up started over
the existing uncommitted Plan10 implementation, not a clean tree. User Addendum remains untouched.

1. Cached allocations clamp synchronously during draft restore, including scarcity while inspecting
  another target; allocation, native range and quote agree immediately after returning.
2. Explicit New registers the current context even when `founding:cloud` stays unchanged. Fresh name,
  allocation and preset survive inspecting a cloud city and returning to founding.
3. `selectedTargetId` / `selectedPreparation` gate local detail, founding costs, focus permissions and
  launch reads by actual selected identity. Mismatch is unavailable; planet economics/history stay
  independent. Prepared detail model also rejects mismatched identity.
4. New [shared guard](../../../../src/app/features/planet-panel/colonization/colonization-preparation-guard.ts)
  rejects foreign nested economy/milestone settlements/outposts/history, Mars cloud facts, invalid
  region/site environment contracts and inconsistent location/founding targets. Panel and overview
  use the same guard; no foreign facts are relabelled.
5. New [economy display helper](../../../../src/app/features/planet-panel/colonization/colonization-economy-display.ts)
  derives a coherent read-only whole-unit forecast: ceil each planetary annual need once, floor each
  planetary completed production once, derive signed surplus/coverage from those units, and floor
  storage capacity after applying supplied ratio to whole need. Retained stock and supplied funded
  payments are never changed; imports never become local production. Prepared kernels unchanged.
6. Normal live form drops architecture/prototype notes and absent-authority disabled controls. Only
  matching supplied founding facts expose a collapsed prepared founding dossier. Confirmation is
  concise player-facing name/allocation/establishment copy; existing paid live commands unchanged.
7. Checklist current values format by kind: conservative whole percentages (including <1% wording),
  whole residents/counts, readable Yes/No and tier labels; no raw 0.96/1.92 ratios.

Regression additions: [review controls](../../../../src/app/features/planet-panel/colonization/colonization-plan10-review.spec.ts),
[nested contracts](../../../../src/app/features/planet-panel/colonization/colonization-preparation-guard.spec.ts),
plus economy/checklist/display/detail tests and coherent underwater focus fixture. Existing tests retained.

- Follow-up focused `npm test -- --watch=false --include="src/app/features/planet-panel/**/*.spec.ts"`:
  **31 suites / 167 tests passed**. First run's two incorrect checklist population fixtures corrected;
  no known remaining focused failures.
- Follow-up `npm run build`: **passed**, no warnings/errors.
- Final post-review full suite: **375 suites / 3,093 tests passed**. Earlier 373/3,076 pass
  preceded review fixes and is not the final result.
- No runtime cutover, save/schema, dependency, asset or palette changes. All follow-up touched code
  remains ≤200 lines. No unresolved command approvals. Browser visual checks not performed: built-in
  interaction/screenshot tools unavailable; no external harness used.

Next reminder only: make an Addendum 2 reconciliation approach in the next task, not here. No
reconciliation plan written or implemented in this follow-up.

## Available prepared scope

- [Preparation contracts](../../../../src/app/features/planet-panel/colonization/colonization-preparation.model.ts):
  `ColonizationPanelPreparation` accepts readonly caller-supplied facts with explicit planet identity.
  Detail discriminates region, atmospheric site, settlement, Terminator and outpost. Core ordinary/
  cloud settlement, characteristic, production, economy, milestone and history models are reused;
  prototype types are never interpreted as v6 focus/production/history.
- [Panel detail model](../../../../src/app/features/planet-panel/colonization/colonization-panel-detail.model.ts):
  `ColonizationPanelDetailRead` / `getColonizationPanelDetailRead()` distinguish prepared kinds from
  `prototype-region`, `prototype-settlement`, `prototype-project` and unavailable. Prepared detail
  stays a supplied read, not an identity conversion or a live eligibility result.
- [Action model](../../../../src/app/features/planet-panel/colonization/colonization-panel-action.model.ts):
  `PreparedColonizationActionRead` is unavailable or read-only with `commandStatus: 'blocked'`,
  supplied target/cost/launch facts, explicit primary focus and settler draft. It is not a command.
- [Prepared panel](../../../../src/app/features/planet-panel/colonization/colonization-prepared-panel.component.ts)
  and [template](../../../../src/app/features/planet-panel/colonization/colonization-prepared-panel.component.html):
  optional first-region guidance, explicit author-approval gate for supplied recommendations,
  authored ordering/reason/eligibility, `regionSelected` emission on deliberate click only.
  Dismissal persists for component lifetime/ticks. No recommendations from samples, automatic
  selection/focus, hover selection, price/reach mutation or camera movement. Root selection accepts
  only IDs present in the current actual region catalog. Guidance yields to actual settlements/pending work.
- [Prepared detail](../../../../src/app/features/planet-panel/colonization/colonization-prepared-detail.component.ts)
  and [template](../../../../src/app/features/planet-panel/colonization/colonization-prepared-detail.component.html):
  current/forecast characteristics and Habitability caveat; total residents, named primary/secondary
  focuses with supplied output, no role headcounts. Ordinary tiers only on supplied ordinary records;
  no underwater secondary, cloud ordinary tier or Terminator ordinary tier. Terminator shows modules/
  construction/completed capacity/reserved beds; outpost shows research/discovery/implicit-support status.
  Secondary explanations reopen inline; all new domain controls remain blocked. Authored local forecast
  illustrations default visible and can be hidden without losing numbers/eligibility. Missing art stays
  unavailable; no asset-path guessing, generated art or whole-globe forecast changes.
- [Economy read](../../../../src/app/features/planet-panel/colonization/colonization-economy-read.component.ts):
  invokes `ColonizationEconomyService.getPlanetEconomy()` only with supplied queries. Food/Minerals/
  Components show Annual need, Production, signed Surplus/Deficit, Reserves / storage capacity and
  uncapped Coverage. Retained over-capacity stock remains visible; new surplus storage waste is labelled.
  Funded import payment/status is separately supplied; projected demand never implies goods arrived.
  Null/rejected/approval-required queries do not generate fictional live numbers.
- [Checklist](../../../../src/app/features/planet-panel/colonization/colonization-civilization-checklist.component.ts):
  invokes the prepared milestone facade only with supplied queries; exposes population/target and every
  condition, not a score. Historical civilization and terraforming facts remain separate from current
  eligibility and from absent history. Later deficits do not revoke a supplied achievement. No awards,
  occurrences or history writes happen here.
- [Display helpers](../../../../src/app/features/planet-panel/colonization/colonization-preparation-display.ts):
  `formatColonizationPercent()` floors incomplete percentages and labels small positives "less than 1%";
  `formatMilestoneCondition()` and resource labels. Shared token-based
  [styles](../../../../src/app/features/planet-panel/colonization/colonization-preparation.scss) are consumed
  through each new component's separate co-located SCSS entry; no timers/listeners/RAF or broad a11y work.

## Live scope and preserved behavior

- [Root](../../../../src/app/features/planet-panel/colonization/colonization-panel.component.ts),
  [state](../../../../src/app/features/planet-panel/colonization/colonization-panel-state.service.ts)
  and their templates: optional `preparation` input, `setPreparation()`, planet-filtered `preparation`,
  `detailRead`, `selectedTargetId`, `selectedPreparation`, `timelineRevision`, `firstRegionAvailable`, explicit first-region copy, full region
  inspection and a collapsed v6 read-only dossier. All-region panel inspection no longer depends on
  prototype founding candidate filtering; existing authoritative prototype evaluation still blocks actions.
  Existing aggregate self-sufficiency/industry is explicitly labelled prototype, not v6 tonnes/coverage.
- [Actions](../../../../src/app/features/planet-panel/colonization/colonization-panel-actions.service.ts):
  `primaryFocus`, `focusOptions`, `selectedFocus`, `preparedAction`, `selectFocus()` are transient preparation.
  Focus options require supplied metadata/environment; missing permissions do not become hardcoded roles.
  Invalidation preserves the chosen role with an explicit warning, never chooses another focus.
- [Draft store](../../../../src/app/features/planet-panel/colonization/colonization-panel-drafts.ts):
  per-target primitive snapshots retain name/allocation/preset/focus/submission/feedback on deliberate
  inspection changes; ticks/population replacement/next-stage changes do not reset them. Scarcity clamps
  allocation against current actual availability. New clears cached drafts; reset/hydrate clears them
  through `timelineRevision`. Successful prototype dispatch consumes the current action synchronously.
  A newly created actual settlement is a distinct management context, not a renewed founding commitment.
- [Prototype helper](../../../../src/app/features/planet-panel/colonization/colonization-prototype-action.ts):
  extracted `buildPrototypeRequest()` / `evaluatePrototypeRequest()` retain old request/cost/ETA APIs.
  Existing paid cloud fabrication/development dispatch remains unchanged; no free domain action added.
  Old investment presets remain explicitly prototype-specific, not new speed-driven economic bonuses.
- [Existing form](../../../../src/app/features/planet-panel/colonization/colonization-action-form.component.ts)
  and [template](../../../../src/app/features/planet-panel/colonization/colonization-action-form.component.html):
  one name/allocation/preset form; matching supplied focus/cost/launch reads and blocked v6 control
  live only inside the collapsed prepared founding dossier.
  Ordinary prototype button opens `requestConfirmation()`; `confirmFounding()` rechecks captured request/
  quote/focus/timeline and calls existing `commit()` once. `backFromConfirmation()` retains the exact
  existing form/draft and reserves nothing. Stale confirmation closes with explicit review reason.
  Cloud/development retain existing semantics. Shared
  [ConfirmDialog](../../../../src/app/shared/components/confirm-dialog/confirm-dialog.component.ts)
  adds optional `cancelLabel` defaulting to Cancel, allowing Back here without changing other callers.
- [Existing detail](../../../../src/app/features/planet-panel/colonization/colonization-settlement-detail.component.ts)
  labels prototype investment/engineered support honestly and reuses whole-percent growth/support display.
- [Parent panel](../../../../src/app/features/planet-panel/planet-panel.component.ts) and
  [overview](../../../../src/app/features/planet-panel/overview/overview.component.ts): optional
  `colonizationPreparation` input forwards the same supplied model into the appropriate view.
  Overview's `preparedColonization` shares the nested-world/location guard, reusing economy/checklist components.
  **No actual runtime producer supplies v6 facts yet**; normal gameplay therefore shows unavailable
  v6 economics/history/focus permissions. No default prototype-to-v6 adapter. Logistics already remains
  infrastructure-only and was not changed.

## Exact blockers — not new approvals

1. Full05A coordinated chronology/dated producers/command-save catch-up is not active. Read
   [05 handoff](05-handoff.md); first source owners are research, tech-tree, bio, terraforming,
   colonization/Mercury annual processors, root store and exact serialization/validation.
2. 01–04 coordinated root/save cutover, active focus/population tiers/production/reserves and 05 atomic
   funding/import accounting are absent. Read queries are not paid receipts or permission to commit.
3. 06 actual shared Earth pool, funded editable allocations/reservations, alignment/travel dispatch and
   one-shot arrivals are not active. UI cannot replace old timing with hypothetical v6 schedules.
4. Real safe ordinary/cloud geography, atmospheric graph/site names/permissions and recommendations
   remain unauthored/unapproved. No sample becomes a founding shortcut. Explicit suggestion camera
   bring-into-view and globe badges/network/region picking belong with actual geography/Plan11 wiring.
5. Paid07 cloud/descent, 08 Terminator delivery/capacity and 12 outpost command/runtime adapters are absent;
   route/site bindings remain blockers. New special detail controls deliberately cannot spend/build.
6. 09 stable funded annual awards, durable v6 historical identities/achievements and First Era selectors
   are not wired. Prepared evaluator is used only against supplied facts; no prototype score inference.
7. Authored biome-family illustration paths and built-in-browser visual review remain outstanding.
  Final post-review full suite passed 375 suites / 3,093 tests. No new palette/content approval
  claimed. Broad accessibility stays deferred.

## Schema, files and tests

**No save-schema, root model, catalog, dependency or asset changes.** Nothing adds a migration/version,
persisted draft/focus/annual snapshot, paid action, culture occurrence or fabricated identity/history.
All new/modified logic files are at most 200 lines; oversized unrelated files remain untouched.

New source files are the preparation/detail models, display helper, draft store, prototype helper,
four standalone prepared/detail/economy/checklist components with HTML/SCSS and shared preparation SCSS.
New specs: [display](../../../../src/app/features/planet-panel/colonization/colonization-preparation-display.spec.ts),
[detail model](../../../../src/app/features/planet-panel/colonization/colonization-panel-detail.model.spec.ts),
[economy](../../../../src/app/features/planet-panel/colonization/colonization-economy-read.component.spec.ts),
[checklist](../../../../src/app/features/planet-panel/colonization/colonization-civilization-checklist.component.spec.ts),
[special detail](../../../../src/app/features/planet-panel/colonization/colonization-prepared-detail.component.spec.ts),
[suggestions](../../../../src/app/features/planet-panel/colonization/colonization-prepared-panel.component.spec.ts),
[form/timeline](../../../../src/app/features/planet-panel/colonization/colonization-plan10-form.spec.ts),
[overview](../../../../src/app/features/planet-panel/overview/overview-colonization.component.spec.ts)
and [fixtures](../../../../src/app/features/planet-panel/colonization/colonization-preparation.spec-helpers.ts).
Existing Mars interaction/detail disclosure specs and parent-panel test helper updated for new controls/
existing timeline signal. Plan10, TODO and the panel/models domain maps updated.

- Original implementation `npm test -- --watch=false --include="src/app/features/planet-panel/**/*.spec.ts"`:
  **29 suites / 150 tests passed**. Includes parent panel, overview, all old colonization interactions
  and new prepared/read/control regressions. No remaining focused failures.
- Original implementation `npm run build`: **passed**, production bundle generated without warnings/errors.
- Earlier focused runs exposed stale DOM selectors/counts, new confirmation expectations, a timeline
  signal missing from a mock and label casing; all resolved. Initial build found unsupported `toSorted`,
  replaced with sorting a newly filtered copy. No TypeScript lib/config changes.
- Final post-review `npm test -- --watch=false`: **375 suites / 3,093 tests passed**.
  Editor diagnostics for planet-panel and shared confirmation components are clean. No known failing specs.
  Built-in browser interaction/screenshot tools unavailable; no visual
  verification or external/TEMP harness. No unresolved command approvals.

## Exact next task

**Planning reminder fulfilled in a subsequent documentation task:** execute
[10-A](10-a-region-area-contracts.md) → [10-B](10-b-region-size-catalog.md)
→ [10-C](10-c-population-production-scale.md) → [10-D](10-d-region-scale-ui.md)
→ [10-E](10-e-reconciliation-validation.md) before Plan11. Read the
[planning handoff](10-reconciliation-handoff.md) plus current source. Plans are not implemented;
the user's Addendum remains untouched. Next implementation task is 10-A only.
First runtime/UI files to inspect: preparation/detail models, panel state/actions, economy query/snapshot,
prepared tier/population helpers and exact root/save contracts. Final full-suite verification is complete.
Do not mistake available read-only UI for funded v6 activation.