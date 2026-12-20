# 10 — shared colonization UI and lightweight confirmations

**Owner:** developer for wiring, ui-ux-specialist for polish. **Depends on:** relevant APIs from 01–09. Build slices alongside domain cutovers; final UI depends on 06/07/09. **Gates:** approved economic display wording/colour, blocked actions follow domain reasons.

## Current status — 2026-12-17

The live POC panel uses funded transport, current economy and settlement detail, and
root-owned commands. Plan11 visual and device checks were blind-approved, not verified; the user's
remaining checks are in the [playtest checklist](playtest-items.md). Final authored content remains
in [TODO](../../TODO.md). The following notes describe earlier checkpoints.

## Implementation history — 2026-12-10 to 2026-12-16

**Funded founding confirmation — 2026-12-16:** the live Earth transport form now opens a
Confirm/Back prompt for ordinary founding. Back retains its draft without reserving; confirmation
rejects changed target, settlers, quote or timeline before the funded root command. Existing-city
allocations remain direct. This does not complete the other Plan10 runtime and visual gates.
Funded transport drafts retain their identity and inputs per planet/selection across ticks and
selection changes; successful drafts stay consumed until New, and timeline replacement clears them.
Paid allocation editing retains its separate retargeting flow.

**Live outlook — 2026-12-16:** panel and planet overview now display current economy and civilization queries,
separate historical achievements and last processed import payments. The forecast shows ordinary and
cloud resident need before prepaid arrival support; self-contained Terminator cities and outposts are
excluded. Outpost routine support is included in establishment, without an annual import debit.
Population uses the authoritative all-resident aggregate.
Funded first-founding allocations and flights now replace initial guidance and appear in the roster;
the provisional globe reach and suggestion styling uses the same transport claims as founding.
Cloud-only openings suppress surface suggestions in both panel and globe. Explicit suggestion-list
selection now turns the active globe toward its POC geographic anchor; reduced motion snaps and
dragging interrupts the turn. No tab-open or tick-driven turn is added. Geographic authoring,
remaining globe annotations and visual acceptance remain unfinished.

**Earlier preparation checkpoint:** at that time, coordinated v6 activation was not implemented.
Read [10 handoff](10-handoff.md) plus source. Supplied typed facts render region/site/settlement/
Terminator/outpost details, focus drafts, real-kernel three-resource forecasts, separate historical
achievements/current checklists, optional authored illustrations and approved-only suggestions.
Absent authority remains explicitly unavailable. Overview shares the same economy/checklist components.

Live changes are limited to honest prototype labels, all-region panel inspection, stable per-target
drafts with timeline rebasing, explicit first-region guidance and ordinary founding Confirm/Back on
the same form. Existing paid prototype cloud/development behavior remains; its presets are not v6
funding or focus commands. No prepared read grants spending, creates production/history/identity,
or activates root/save fields. No assets or Addendum 2 changes.

- [x] Supplied read-model discriminants, explicit blocked v6 focus preparation and absent-authority states.
- [x] Per-target/tick-safe drafts; same-form ordinary prototype confirmation with stale/timeline rejection.
- [x] Supplied economy/checklist/detail views, history distinctions, forecast toggle and authored-only guidance.
- [x] Original implementation validation: 29 focused suites / 150 tests; production build passed.
- [x] All seven reviewer fixes with regressions: synchronous cached scarcity clamp, same-context New,
  selected-identity and shared nested-world/location guards, coherent whole-unit forecasts, clean live
  form/optional prepared dossier and typed checklist values. Follow-up: 31 suites / 167 tests pass;
  production build passes. See [current handoff](10-handoff.md#reviewer-fixes--2026-12-10).
- [x] Live funded quotes/commands, secondary activation, actual annual accounting and permanent v6 awards
  use root-owned paths; selected settlement detail and transport quotes read current v6 state directly.
- [x] Explicit suggestion-list globe rotation using existing POC anchors and rotation controller.
- Final geography/site/recommendation authoring remains release work; globe annotations were handled
  under Plan11.
- [x] Final post-review full suite: 375 suites / 3,093 tests passed; editor diagnostics clean.
- At this checkpoint, isolated slot-2 browser inspection contained no settlements. Later targeted
  visual evidence and blind approvals are recorded in the [Plan11 handoff](11-handoff.md).

Unfinished implementation remains in [TODO](../../TODO.md), not a completed-work archive here.

**Historical execution route:** [10-A](10-a-region-area-contracts.md) → [10-B](10-b-region-size-catalog.md)
→ [10-C](10-c-population-production-scale.md) → [10-D](10-d-region-scale-ui.md)
→ [10-E](10-e-reconciliation-validation.md) → [Plan11](11-globe-rendering.md).
The preparation and later POC runtime work are complete; see the [programme index](README.md).

## Goal

Reuse the single Mars/Venus panel, honest resource meters, simple founding flow and durable drafts. Components read computed models and request commands; no economic/reach/growth logic in templates or UI services.

## Slice 1 — focus and region/action read models

- Update [panel state](../../../../src/app/features/planet-panel/colonization/colonization-panel-state.service.ts) with typed region/site/settlement/project detail unions. Split focused read-model builders before file limits are exceeded.
- Update [panel actions](../../../../src/app/features/planet-panel/colonization/colonization-panel-actions.service.ts) and [action model](../../../../src/app/features/planet-panel/colonization/colonization-panel-action.model.ts): explicit primary focus, site/region, population allocation, approved cost split and launch/project status. Rules/quotes come from system services.
- Preserve primitive draft identity keys and explicit New flow; year/population object replacement cannot reset name/focus/sliders/disclosures. Clamp scarcity deliberately, never silently choose a new role. Submitted draft stays consumed until player chooses New.
- [Shared form](../../../../src/app/features/planet-panel/colonization/colonization-action-form.component.ts) adds focus picker + role description, current/projected Minerals/Fertility/Habitability, settler count/slider, local/import cost and launch-window progress. Explain Habitability ≠ breathable air.
- Unreachable regions inspect normally; authoritative eligibility disables Establish with clear reason. Cloud sites use their own fixed stats and two allowed roles; outposts/Terminator use special read models rather than ordinary form fields.
- Preserve a compact speed selector only where there is an actual authored project/investment speed choice; retire three fixed old founding cost presets if new funding no longer supports them. Never invent a speed-driven economic bonus.

### First-region guidance and suggested starts

- **Approval 2026-11-24:** use "We choose our first settlement region, then its focus and settler
  allocation." For cloud-only availability use "We choose an atmospheric site for our first cloud
  city, then its focus and settler allocation." Authored suggestions start visible and are dismissible
  for the transient UI lifetime; absent/unapproved metadata produces no invented recommendations.
  Keep full-region inspection and never automatically select a region/focus.
- **Camera approval 2026-11-24:** explicit suggestion-list selection brings the region into view
  through the existing rotation controller, respecting reduced motion. No tab-open/tick-driven
  camera movement or automatic selection.
- When ordinary founding is available and no ordinary settlement/root commitment exists, show a compact in-tab instruction. Proposed authored copy: “Choose our first settlement region. Inspect any eligible region, then choose its focus and settler allocation.” Cloud-only availability instead explains authored atmospheric-site selection; do not ask early Venus players to found on a locked surface.
- Add a small **Suggested starting regions** disclosure/list using 02's optional metadata. Entries show region name, one concise reason/trade-off and actual eligibility. A list item selects the same `selectedRegionId` as a globe click and reveals its detail; it does not commit settlers, pick a focus or prefill a balanced opening.
- Explicit list selection may bring the chosen region into view through the existing globe rotation controller, respecting reduced motion. No automatic jump/selection when opening the tab or each year tick; never rotate away from the player's current inspection unexpectedly.
- On the globe, suggestions use a small labelled/badged annotation and modest outline emphasis from 11, not a large alternate-colour fill. Tooltip/detail identifies “Suggested start” and explains why; colour alone never carries that meaning. Keep amber settlement markers and teal Mars forecast meaning distinct.
- Allow dismissing/hiding suggestions without hiding regions or losing the full region picker. Keep dismissal transient and stable over ticks; do not introduce persisted tutorial state or a new settings toggle for this refinement. Guidance yields to the roster after the first settlement/root commitment; pending-root/founding blockers remain visible.
- Hover changes only a compact tooltip and faint globe emphasis; click changes persistent region detail/selection. All unreachable regions remain inspectable, with authoritative founding reason. Hover never replaces the current selection/draft or opens a confirmation.
- Empty candidate-location circle buttons disappear; clicking anywhere inside the drawn region is the normal geographic selection. Actual settlement and special-site markers remain useful selectable objects. A suggested badge is an optional annotation, not a required founding point.

## Slice 2 — one confirm/back founding prompt

- **Decision 2026-11-24:** drafts and open confirmation reserve nothing. Authoritative confirmation
  reserves founding/extra-settler funding; edit adjusts atomically, prelaunch cancellation releases,
  launch debits once. Unaffordable edits keep the prior commitment. Launched shipments stay committed.
  Cost increases hold an allocation for explicit approval without losing its existing reservation/
  settlers; lower costs release excess. Invalid targets stay visibly blocked, never auto-redirected.
  Latest founding/extra-settler queue exemption removes Mercury fabrication wait, not resource costs,
  launch-window wait or transit; never show an ordinary founding allocation as a Mercury queue item.
  Cloud-platform/Terminator base/module construction retains authored fabrication/delivery;
  resident allocations into completed capacity bypass fabrication, never create free beds.
- Reuse [ConfirmDialogComponent](../../../../src/app/shared/components/confirm-dialog/confirm-dialog.component.ts) for ordinary founding. Confirm calls authoritative action again; Back closes prompt and retains the **same existing form**.
- No second editable form, summary page, duplicated cost workflow or confirmation chain. Display concise chosen name/role/allocation; stale quote/target closes or updates with explicit blocked reason, not a silent new commitment.
- Keep native-game input policy, modal stacking and existing editing/focus basics. Do not launch a broad new focus framework/accessibility expansion.
- Existing cloud/transition confirmation semantics must remain compatible and not bypass the explicit submitted draft lock. Secondary focus activation can explain its rules inline/reopenably; no population redistribution controls.

## Slice 3 — economy, achievements and settlement detail

- **Mercury overview approved 2026-11-25:** shared resource-bar hover breakdown per resource shows
  current stock, projected annual income/spending by real source (mining, Mars/Venus imports,
  panel materials and other relevant flows) and reconciled net. Last processed year's actual
  credits/payments are extra detail; one-time purchases stay separate from recurring rates.
  Show corresponding import costs on planet overview/detail too, not only in a Mercury screen.
  Use "imports", not building upkeep. Forecasts do not imply unpaid imports arrived.
  Wire authoritative funded economy/year accounting; prepared kernels cannot invent live figures.
- **City focus presentation approved 2026-11-25:** show total residents and primary/secondary
  focuses with their output numbers, never population/worker counts per focus. Internal role
  allocation remains authoritative; do not imply instant redistribution or maximum output on
  activation. Secondary output can show its approved regional-potential cap without role headcounts.
- **Underwater exception approved 2026-11-25:** underwater settlements remain single-focus;
  no secondary activation control at any tier. Show their Agriculture or City primary focus,
  total population and ordinary economic/tier facts without implying a second role can unlock.
- **Display approval 2026-11-24:** both planets use Annual need, Production, Surplus/Deficit,
  Reserves, Coverage and Imports labels. Reuse existing positive green/warm-warning economic tokens
  for surplus/deficit/import reliance, always with words/numbers. Historical civilization achievement
  remains distinct from current economic status; these colours do not approve a Venus forecast palette.
- **Forecast palette approval 2026-11-24:** Venus forecasts use teal like Mars, explicitly labelled
  Forecast and distinct from amber actual-settlement markers. Numerical forecasts stay available
  independently of artwork and never change actual eligibility.
- **Percentage display approval 2026-11-24:** coverage, growth and launch progress use whole
  percentages; positive values below 1% read "less than 1%". Do not round unfinished progress to
  completed or sub-100% coverage to self-sufficient; domain facts control status. Preserve precise
  calculations; resource/population values remain whole units. Dyson's decimal exception is unchanged.
- **Economic-experience approval 2026-11-24:** preview the three resource balances/import costs
  before expansion; affordable automatic imports are normal support, not a mandatory correction
  alert. Use existing feedback for meaningful changes, not repeated annual nags. Historical
  civilization remains distinct from current coverage; no unlimited-supply promise.
- **Regional artwork default approved 2026-11-24:** selecting a future terraforming stage shows
  the selected region's illustrative biome-family forecast image by default, with an option to
  hide it. This is a panel illustration, not a whole-globe terrain toggle or guaranteed final art.
  Numerical forecasts remain visible independently of artwork.
- Replace [output component](../../../../src/app/features/planet-panel/colonization/colonization-output.component.ts) with a typed three-resource view. Show annual need, production, surplus/deficit, reserve stock/capacity, coverage and subtle full-storage waste indicator. Avoid 120%-capped production bars; label capacity ratio as storage only.
- Add focused civilization checklist component under the panel directory; population/current target and individually unmet conditions visible from unlock. Historical achievement badge distinct from current economic status and terraforming completion.
- Update [settlement detail](../../../../src/app/features/planet-panel/colonization/colonization-settlement-detail.component.ts): primary/secondary role icons and labels, ordinary tier/next threshold, population/growth/cost, current/projected characteristics, history and reusable secondary-rule explanation.
- Terminator detail shows construction/module capacity/operation, **never ordinary tier**; cloud details show authored site and fixed stats; underwater details drop managed depth/protection meters. Outposts show discovery/import status, not ordinary output/tier.
- Projection artwork optional toggle, numerical forecast always available. No forecast silently changes actual eligibility. Keep [projection selector](../../../../src/app/features/planet-panel/colonization/colonization-projection-selector.component.ts) data-ordered real milestone labels.
- [Planet overview](../../../../src/app/features/planet-panel/overview/overview.component.ts) consumes the same economic/milestone service models. [Logistics](../../../../src/app/features/planet-panel/logistics/planet-logistics.component.ts) remains infrastructure-only; no cargo section.
- [Root panel](../../../../src/app/features/planet-panel/colonization/colonization-panel.component.ts) keeps one launch status/roster and stable disclosure states. Notification/planet attention uses existing service; no extra permanent HUD countdown.

## Styling / assets

- Standalone/OnPush, signals, `inject()`, `input()`/`output()`, `@for` with `track`; separate co-located HTML/SCSS. UI services are transient/host-scoped only.
- Reuse [HUD mixins](../../../../src/app/features/planet-panel/colonization/_colonization-hud.scss) and [tokens](../../../../src/styles/tokens.scss); no hardcoded palette/spacing/fonts. Tick transitions follow live clock tokens; preserve working scaling/reduced motion.
- Reuse existing SVG icons where valid. Otherwise obvious placeholder SVGs: public/assets/ai/icons/colonization/agriculture.svg, mining.svg, city.svg, cloud.svg, underwater.svg, terminator.svg and research-outpost.svg; each 32×32. No icon colour-only role encoding.
- Optional biome-family forecast SVGs in public/assets/ai/projections/colonization/, 480×240: barren, grassland, forest, coast and aquatic. Add only needed families; no per-region illustration catalogue. Teal forecasts for both Mars and Venus, approved 2026-11-24.

## Tests / acceptance

- Extend [layout specs](../../../../src/app/features/planet-panel/colonization/colonization-panel-layout.spec.ts), [submission specs](../../../../src/app/features/planet-panel/colonization/colonization-submission.spec.ts), [history component specs](../../../../src/app/features/planet-panel/colonization/settlement-history.component.spec.ts) and existing panel state/action/form/detail tests.
- Focus selection/permissions, unreachable inspection, retained drafts over ticks/selection, submit before/after effects and no second same-frame spend.
- First-region guidance and authored suggestion list appear only in the correct surface/cloud context; missing/locked suggestions never become selectable founding shortcuts. List and globe selection share one region identity; no automatic focus/region choice or tick-driven camera jump.
- Suggestion dismissal preserves full-region inspection and persists only for the UI lifetime. Hover leaves selected detail/draft intact; click/list selection changes detail deliberately; recommendations don't alter prices/reach. First pending root replaces guidance with honest progress/blockers.
- Confirm/Back uses one form; stale quote/target rejection; explicit New after success; secondary explanation reopenable after unlock.
- Three-resource numbers match service model; >120% readable, reserve waste labelled; unmet conditions visible at unlock; historical badge survives later deficit.
- Ordinary/cloud/Terminator/outpost detail discriminants suppress invalid controls. Essential actions visible at supported small window heights and scaling.
- Focused/full tests and build; visual verification only via built-in browser tools if available, otherwise manual playtest request. Update panel domain map.