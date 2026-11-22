# 10 — shared colonization UI and lightweight confirmations

**Owner:** developer for wiring, ui-ux-specialist for polish. **Depends on:** relevant APIs from 01–09. Build slices alongside domain cutovers; final UI depends on 06/07/09. **Gates:** approved economic display wording/colour, blocked actions follow domain reasons.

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

- When ordinary founding is available and no ordinary settlement/root commitment exists, show a compact in-tab instruction. Proposed authored copy: “Choose our first settlement region. Inspect any eligible region, then choose its focus and settler allocation.” Cloud-only availability instead explains authored atmospheric-site selection; do not ask early Venus players to found on a locked surface.
- Add a small **Suggested starting regions** disclosure/list using 02's optional metadata. Entries show region name, one concise reason/trade-off and actual eligibility. A list item selects the same `selectedRegionId` as a globe click and reveals its detail; it does not commit settlers, pick a focus or prefill a balanced opening.
- Explicit list selection may bring the chosen region into view through the existing globe rotation controller, respecting reduced motion. No automatic jump/selection when opening the tab or each year tick; never rotate away from the player's current inspection unexpectedly.
- On the globe, suggestions use a small labelled/badged annotation and modest outline emphasis from 11, not a large alternate-colour fill. Tooltip/detail identifies “Suggested start” and explains why; colour alone never carries that meaning. Keep amber settlement markers and teal Mars forecast meaning distinct.
- Allow dismissing/hiding suggestions without hiding regions or losing the full region picker. Keep dismissal transient and stable over ticks; do not introduce persisted tutorial state or a new settings toggle for this refinement. Guidance yields to the roster after the first settlement/root commitment; pending-root/founding blockers remain visible.
- Hover changes only a compact tooltip and faint globe emphasis; click changes persistent region detail/selection. All unreachable regions remain inspectable, with authoritative founding reason. Hover never replaces the current selection/draft or opens a confirmation.
- Empty candidate-location circle buttons disappear; clicking anywhere inside the drawn region is the normal geographic selection. Actual settlement and special-site markers remain useful selectable objects. A suggested badge is an optional annotation, not a required founding point.

## Slice 2 — one confirm/back founding prompt

- Reuse [ConfirmDialogComponent](../../../../src/app/shared/components/confirm-dialog/confirm-dialog.component.ts) for ordinary founding. Confirm calls authoritative action again; Back closes prompt and retains the **same existing form**.
- No second editable form, summary page, duplicated cost workflow or confirmation chain. Display concise chosen name/role/allocation; stale quote/target closes or updates with explicit blocked reason, not a silent new commitment.
- Keep native-game input policy, modal stacking and existing editing/focus basics. Do not launch a broad new focus framework/accessibility expansion.
- Existing cloud/transition confirmation semantics must remain compatible and not bypass the explicit submitted draft lock. Secondary focus activation can explain its rules inline/reopenably; no population redistribution controls.

## Slice 3 — economy, achievements and settlement detail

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
- Optional biome-family forecast SVGs in public/assets/ai/projections/colonization/, 480×240: barren, grassland, forest, coast and aquatic. Add only needed families; no per-region illustration catalogue. Teal Mars; Venus colour waits for D8 approval.

## Tests / acceptance

- Extend [layout specs](../../../../src/app/features/planet-panel/colonization/colonization-panel-layout.spec.ts), [submission specs](../../../../src/app/features/planet-panel/colonization/colonization-submission.spec.ts), [history component specs](../../../../src/app/features/planet-panel/colonization/settlement-history.component.spec.ts) and existing panel state/action/form/detail tests.
- Focus selection/permissions, unreachable inspection, retained drafts over ticks/selection, submit before/after effects and no second same-frame spend.
- First-region guidance and authored suggestion list appear only in the correct surface/cloud context; missing/locked suggestions never become selectable founding shortcuts. List and globe selection share one region identity; no automatic focus/region choice or tick-driven camera jump.
- Suggestion dismissal preserves full-region inspection and persists only for the UI lifetime. Hover leaves selected detail/draft intact; click/list selection changes detail deliberately; recommendations don't alter prices/reach. First pending root replaces guidance with honest progress/blockers.
- Confirm/Back uses one form; stale quote/target rejection; explicit New after success; secondary explanation reopenable after unlock.
- Three-resource numbers match service model; >120% readable, reserve waste labelled; unmet conditions visible at unlock; historical badge survives later deficit.
- Ordinary/cloud/Terminator/outpost detail discriminants suppress invalid controls. Essential actions visible at supported small window heights and scaling.
- Focused/full tests and build; visual verification only via built-in browser tools if available, otherwise manual playtest request. Update panel domain map.