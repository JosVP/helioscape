# Technical Implementation Plan: Unified Colonization Panel

## 1. Architecture & strategy

One `ColonizationPanelComponent` for both planets: shared summary, roster, detail, and the same actual
action form for founding/development. Consolidate existing colonization milestones 2–9; do not rebuild
their economy or replace Venus’s Mercury component queue.

### Decisions

- Keep `ColonizationService`, `VenusCloudSettlementService`, identity/projection/transition services authoritative.
- Two feature-scoped services, provided once by the shared host: read/selection state and action orchestration.
  No new persisted state; `ColonizationUiStateService` remains cross-feature selection owner.
- Remove separate Venus root after migrating callers/specs. Preserve inexpensive public delegations
  used by Mars tests; intentionally update changed selectors and Venus test entry points.
- [TODO tracker](docs/agents/TODO.md) reviewed: no relevant ready dependency; leave unchanged.

### Data flow

Read `GameStateService.colonization`, `gameYear`, `terraforming`, `planets`, available Mercury resources,
and JSON catalogs through computed signals. Shared action service builds requests, normalizes quotes,
and calls existing gameplay services; only their existing state mutations commit gameplay. Leave year
effects unchanged. Draft-reset effects track identity/action context, with initialization in `untracked()`.

## 2. Subtasks and delivery order

New files below live beside the existing panel. Every code/spec file stays at most 200 lines.

### Milestone 1 — shared services and contracts

- Extend [colonization-panel-action.model.ts](src/app/features/planet-panel/colonization/colonization-panel-action.model.ts):
  typed surface-founding/cloud-founding/development union and normalized quote: validity/reason, complete
  resource cost, nullable duration/completion year, result population/stage, optional regional evaluation.
- New **colonization-panel-state.service.ts** (`ColonizationPanelStateService`): planet context,
  selection resolver, commitments/projects, output, projections, cloud facts. Settlement ID wins;
  otherwise resolve occupied region. Keep actual region separate from planned destination. Co-located spec.
- New **colonization-panel-actions.service.ts** (`ColonizationPanelActionsService`): transient
  name/allocation/preset/status; `quote`, `investmentViews`, `commit()`, `beginFounding()`, allocation setters.
  Dispatch surface founding to `evaluateFounding/startFounding`, cloud founding to `evaluateStart/start`,
  all development to `evaluateDevelopment/startDevelopment`. Preserve cloud component-plus-preset costs
  and queue ETA; do not invent regional discounts/timing. Use existing action-specific name validation;
  revalidate on commit. Co-located specs cover quote/commit parity, naming, bounds, and service dispatch.
- Reuse [UI state](src/app/core/services/colonization-ui-state.service.ts): `clearSelection()` enables
  explicit New settlement/New colony navigation; synchronize projection path for both planets.

### Milestone 2 — one real creation and management UI

- Refactor [colonization-panel.component.ts](src/app/features/planet-panel/colonization/colonization-panel.component.ts)
  plus HTML/SCSS: thin shared summary/roster/detail host. Include Mars founding commitments and Venus
  projects with arrived components/`projectCompletionYear()`, not only established cities.
- New **colonization-action-form.component.ts** plus HTML/SCSS: one actual form for both planets and
  both actions—conditional name, allocation, presets, cost/ETA/result, guarded commit. Venus management
  gains visible preset selection. No request/gameplay logic in component. Co-located interaction spec.
- New **colonization-settlement-detail.component.ts** plus HTML/SCSS: shared identity/population/stage,
  current/projected regional ratings when applicable; cloud altitude/operation/buoyancy extension.
  Reuse [Venus transition panel](src/app/features/planet-panel/colonization/venus-transition-panel.component.ts)
  for mature-city planning, irreversible confirmation, progress/results. Reset its local confirmation on
  city identity change. Co-located spec covers all forms and active work.
- Adjust [output component](src/app/features/planet-panel/colonization/colonization-output.component.ts)
  and template to hide regional Minerals/Fertility for regionless cities while retaining engineered
  support. Reuse [history](src/app/features/planet-panel/colonization/settlement-history.component.ts)
  unchanged for rename/tags/timeline.
- Mount [Earth launch status](src/app/features/planet-panel/colonization/earth-launch-status.component.ts)
  once outside conditional forms. Preserve recent authoritative orbital-window/fusion logic unchanged;
  remove old Venus fixed-cadence “Next settlers” substitute. Keep debug controls collapsed.
- Update [parent](src/app/features/planet-panel/planet-panel.component.ts) and HTML: same root with
  `planetId` for either planet. Delete [separate Venus panel](src/app/features/planet-panel/colonization/venus-cloud-settlement-panel.component.ts)
  plus HTML/SCSS after its callers/specs migrate. No routes or application-wide providers change.
- Update [marker adapter](src/app/features/orrery/orrery-colonization-markers.ts): attach settlement IDs
  to occupied Venus regional markers, so clicking a transformed city selects it rather than changing
  another cloud settlement’s destination; highlight region-backed ID selections. Keep Mars region selection,
  empty Venus destination selection, frame snapshots, geometry, and cleanup unchanged. Extend marker specs.

### Milestone 3 — mockup-led visual pass

- Restyle root layout/control partials, new children, and existing output/history/transition/projection
  SCSS: amber-gold, translucent near-black navy, cyan micro-labels, green projected ratings, chamfered
  controls. Flat rows/dividers/whitespace replace nested filled rectangles. Label Current/Projected.
- Reuse [tokens.scss](src/styles/tokens.scss): HUD panel/soft, accent/glow, cyan, good, typography,
  spacing, control-height, clip. Add only missing semantic tokens; no global palette replacement,
  literal visual values, inline style strings, or deep selectors. Scope any necessary outer-chrome
  adjustment to Colonization in parent/[shell SCSS](src/app/features/planet-panel/_planet-panel-shell.scss).
- Preserve visible keyboard focus outside clips, contrast, text/shape status cues, reduced motion,
  and narrow-panel wrapping. Standalone/OnPush, signals, typed interfaces, and tracked loops throughout.

## 3. Assets

Reuse existing cloud/transition PNG vignettes. No new assets/placeholders/audio. Follow supplied mockup
direction; this planning context describes palette/shape, not pixel-exact measurements.

## 4. Risk checks

- Selection: both roster and globe; cloud versus transitioned surface/marine/terminator; destination
  browsing must retain cloud identity. Transition completion preserves selected ID; missing IDs clear safely.
- Founding: distinguish Mars commitments, Venus component projects, and development; block duplicates.
- Settlers: valid range at zero/below minimum; never inflate availability. Block impossible founding;
  allow valid zero-settler development when population already meets threshold.
- Edits: initialize only on planet/target/action change or explicit New settlement—not cloud-founding success,
  year, growth, project count, projection, or destination changes. Successful cloud drafts stay submitted
  until explicit New settlement; draft edits never rearm them. Clamp only newly impossible allocation; retain
  name/preset. Founding completion can switch once into development context.
- Save/lifecycle: exact current schema unchanged; no timers, DOM service access, browser hooks, or new GPU resources.

## 5. Out of scope / deferred

No economy/unlock changes, direct Venus surface founding, new settlement types, power/health simulation,
queue changes, save migrations, or orrery redesign. No new deferred TODO required.

## 6. Verification — implementer owns browser checks

- Migrate [Mars](src/app/features/planet-panel/colonization/colonization-interaction.spec.ts),
  [Venus cloud](src/app/features/planet-panel/colonization/venus-cloud-settlement-interaction.spec.ts), and
  [Europa spec](src/app/features/planet-panel/colonization/venus-europa-interaction.spec.ts) to the shared
  host/form; preserve resource/queue/identity/transition/save assertions. Split near-limit specs/fixtures.
- Extend [parent spec](src/app/features/planet-panel/planet-panel.component.spec.ts)/[helpers](src/app/features/planet-panel/planet-panel.component.spec-helpers.ts)
  for both worlds with accurate catalog/service fakes or focused child stubs. Add New settlement return,
  management presets, pending founding, quote parity, scarcity, tick-safe edits, projection/path resets,
  transformed selection, and launch-status placement/fusion hiding. Retain gameplay/persistence suites.
- Run focused Vitest, full non-watch Angular tests, production build; check diagnostics and line limits.
- Browser verification is our delivery task: reuse running dev server; open Chrome/Edge with isolated
  temporary profile. Seed deterministic states through Angular dev injector and existing state/debug
  services; then exercise actual controls, roster, globe markers, and confirmation dialog. Protect saves.
  Use available browser/CDP tooling; no committed E2E framework or production test hooks.
- Capture desktop/constrained screenshots: Mars founding/management; Venus founding/component progress/
  management; buoyancy; completed regional transition. Check live-year edits, zero settlers, New settlement,
  Current/Projected ratings, keyboard/scroll/overflow/reduced motion, console/images, Earth-launch behavior.
- Report screenshots/scenarios/results and any actual browser blocker. Verification happens after
  implementation; none is claimed complete in this plan.
- Update [planet-panel domain map](docs/code-map/orrery-and-planet-panel.md) for new ownership/retired root;
  other maps only if public responsibilities change.

## 7. References

- [Agent standards](AGENTS.md), [architecture](docs/agents/ARCHITECTURE.md), [routing index](docs/CODE_MAP.md).
- [Colonization milestones](docs/agents/colonization-milestone-prompts.md), especially 2–4 and 7–9;
  [main GDD](docs/GDD/main-gdd.md). Current runtime remains authoritative for economy/recent launch logic.

## 8. Implementation checklist — 2026-10-29

- [x] Milestone 1: host-scoped `ColonizationPanelStateService` and
  `ColonizationPanelActionsService`; normalized surface/cloud/development quote and dispatch.
  Existing gameplay APIs, Mercury three-component queue/cost/ETA and exact save schema unchanged.
- [x] Milestone 2: both planets mount `ColonizationPanelComponent`; one actual
  `ColonizationActionFormComponent` for founding/development, accessible management presets,
  explicit New settlement/New colony, complete settlement/founding/development/component-project roster.
- [x] Shared `ColonizationSettlementDetailComponent`: JSON-authored stage track, output/history,
  Current/Projected region columns, Venus cloud facts/buoyancy and existing transition workflow.
  Earth launch status appears once outside conditional forms; debug stays collapsed.
- [x] Zero/scarce settlers, live availability clamp, native range remainder representation,
  tick/growth/project-safe drafts, actual versus planned regions, Venus transformed marker IDs,
  and city-identity-reset irreversible confirmation covered.
- [x] Migrate Venus interaction tests to shared root. The final pass removes the unused Venus
  wrapper and its template/styles completely; no separate presentation path remains.
- [x] Focused Angular/Vitest: **56 tests passed across 10 files**. Production `npm run build` passed.
  All new/refactored colonization TypeScript/spec files remain at most 200 lines.
- [x] Correct four existing spec compilation blockers that prevented Angular from compiling even
  focused tests: current Europa fixture, shipment settlement-map typing, moon transit fields,
  and save-panel mode union. No associated runtime changes.
- [ ] Repository-wide test gate is not green: required `npm test -- --watch=false` ran with
  **912 passed / 50 failed (11 files)**. Failures are outside the shared-panel coverage:
  stale culture-event/Mercury/terraforming fakes and expectations, missing orrery shipment provider,
  and a colonization persistence cadence expectation. Left for primary owner rather than widening
  this UI consolidation into unrelated system/test repairs.
- [x] Milestone 3 visual polish completed in UI-agent pass; see visual handoff below.
- [x] Primary-owner real-browser verification completed; final evidence and scenarios below.
- [ ] Editor retained stale diagnostics referencing the removed root template after replacement;
  production Angular compilation and all focused tests pass against the actual files. No fake
  compatibility properties were added just to silence those cached diagnostics.

### UI handoff selectors

- Root: `.colonization-panel`, `__summary`, `__settlements`, `__new`, `__project`,
  `__settlement--selected`, `__commitment`, `__empty`, `__status`.
- Shared form: `.colonization-action-form`, `__name`, `__allocation`, `__stepper`,
  `__presets`, `__preset--active`, `__preview`, `__action`, `__reason`.
  Legacy `.colonization-panel__presets` / `__action` remain interaction-selector aliases.
- Detail: `.colonization-settlement-detail`, `__facts`, `__stages`, `__stage--current`,
  `__stage--complete`, `__vignette`, `__buoyancy`, `__projections`, `__current`,
  `__projected`, `__connection`.
- Existing reusable children retain `.colonization-output`, `.settlement-history`,
  `.venus-transition`, `.projection-selector`, `.earth-launch-status`, `.colonization-debug`.

### Changed-file inventory

All component/service paths below are under `src/app/features/planet-panel/colonization/`
unless explicitly qualified. No content/asset/save-schema files changed.

- New: `colonization-panel-state.service.ts`, `colonization-panel-state.service.spec.ts`,
  `colonization-panel-actions.service.ts`, `colonization-panel-actions.service.spec.ts`,
  `colonization-panel.spec-helpers.ts`.
- New shared form: `colonization-action-form.component.ts`, `.html`, `.scss`, `.spec.ts`.
- New shared detail: `colonization-settlement-detail.component.ts`, `.html`, `.scss`, `.spec.ts`.
- Refactored root: `colonization-panel.component.ts`, `colonization-panel.component.html`,
  `colonization-panel-action.model.ts`.
- Updated children: `colonization-output.component.html`,
  `venus-transition-panel.component.ts`, `venus-transition-panel.component.html`.
- Compatibility wrapper: `venus-cloud-settlement-panel.component.ts`, `.html`, `.scss`.
- Migrated interactions: `venus-cloud-settlement-interaction.spec.ts`, `venus-europa-interaction.spec.ts`,
  `venus-hybrid-marker-interaction.spec.ts`. Existing Mars spec passes unchanged.
- Parent integration: `src/app/features/planet-panel/planet-panel.component.ts`, `.html`, `.spec.ts`,
  and `src/app/features/planet-panel/planet-panel.component.spec-helpers.ts`.
- Cross-feature selection: `src/app/core/services/colonization-ui-state.service.ts`,
  `src/app/features/orrery/orrery-colonization-markers.ts`,
  `src/app/features/orrery/orrery-colonization-markers.spec.ts`.
- Existing compiler-fixture fixes only: `src/app/core/systems/colonization.service.spec.ts`,
  `src/app/core/systems/orrery-shipment-scheduler.spec.ts`,
  `src/app/features/orrery/orrery-moon-transit-labels.spec.ts`,
  `src/app/features/title-screen/save-slot-panel/save-slot-panel.component.spec.ts`.
- Documentation: this checklist and `docs/code-map/orrery-and-planet-panel.md`.
  User-modified `docs/bugs.md` was not edited.

## 9. Visual polish handoff — 2026-10-29

- Colonization-only navy glass dossier and in-drawer chamfered tabs. Other planet modes keep their
  existing chrome. Width remains 440px; container rules wrap controls/facts and the 760px media rule
  recovers the left menu's space. Desktop/narrow viewport appearance still requires primary-owner
  browser verification; no screenshot or actual viewport check is claimed.
- Gold identity/actions, teal eyebrows, cream body text, green projected ratings. Use body-font
  13–14px labels/content instead of tiny pixel type; shared host binds `SettingsService.textSizeMultiplier`.
  UI scale continues through existing global body zoom. No game state, economy, or action logic changed.
- Summary metrics, full project roster, flat investment rows with ETA, structured result/cost preview,
  semantic paired rating table and authored diamond stage track. Cloud art is a shallow 88px banner.
- Output, rename/tags/history, adjacency and optional Venus future planning are native disclosures.
  Buoyancy decisions and active transitions open the Venus future section automatically; launch
  status remains outside forms and debug controls remain collapsed.
- Chamfer clipping applies only to decorative button pseudo-elements. Controls retain real outside
  focus outlines, disabled dashed borders, text/state cues, root high-contrast/colorblind palettes,
  and existing global reduced-motion handling. Projection controls retain native button semantics.
- Validation: production build passes without warnings after removing duplicated parent tab CSS;
  focused colonization/parent/marker tests **59 passed across 10 files**, including new presentation
  checks. TypeScript/spec files remain at most 200 lines. `git diff --check` passes. Conservative
  palette calculation over white behind the lightest navy glass: secondary text 5.97:1, teal 6.39:1,
  gold 7.11:1, projected green 7.45:1, CTA dark text on gold 9.31:1. Not a browser contrast audit.
- No app/browser/full-suite run. Existing cached root-template editor diagnostics still reference
  removed pre-consolidation members; current child diagnostics, Angular build and focused tests pass.
- No assets added. No changes to `docs/bugs.md`; no commits or staging changes made by UI pass.

### UI-pass file inventory (relative to repository root)

- Tokens: `src/styles/tokens.scss`.
- Parent: `src/app/features/planet-panel/planet-panel.component.html`,
  `planet-panel.component.scss`, new `_planet-panel-colonization.scss`.
- Shared colonization directory: new `_colonization-hud.scss`; updated
  `_colonization-panel-layout.scss`, `_colonization-panel-controls.scss`.
- Shared root: `colonization-panel.component.ts` (text-size adapter only),
  `colonization-panel.component.html`.
- Form: `colonization-action-form.component.html`, `.scss`, `.spec.ts`.
- Detail: `colonization-settlement-detail.component.html`, `.scss`, `.spec.ts`.
- Children: `colonization-projection-selector.component.html`, `.scss`;
  `colonization-output.component.scss`; `earth-launch-status.component.scss`;
  `settlement-history.component.scss`; `colonization-debug-panel.component.scss`;
  `venus-transition-panel.component.html`, `.scss`.
- Documentation: `docs/code-map/orrery-and-planet-panel.md` and this plan.

## 10. Reviewer fixes — 2026-10-29

- [x] HIGH — consume a successful cloud-founding draft synchronously instead of generating another
  valid name. Host-scoped action service exposes `isSubmitted`; submitted quote/preset quotes are invalid,
  repeated commits preserve success status and never dispatch/spend again. Existing New settlement explicitly
  opens a fresh draft, retaining concurrent Mercury projects. No new persisted/game state.
- [x] Reuse shared action form for success feedback, disabled CTA and New settlement prompt; hide editable
  controls/preview for the consumed draft. Keep roster/New settlement visible. No SCSS/token/style edits.
- [x] MED — rename effect tracks equality-stable planet/city/persisted-name key, then resets untracked.
  Year/population updates preserve text and feedback; selection/external rename resets. Successful local
  rename immediately syncs normalized text before scheduled effects, retaining its success message.
- [x] Real-service regressions reproduce both findings before fixes: five failures across the initial
  eight tests. Add duplicate commit checks before and after `detectChanges`, resource/settler/queue
  assertions, explicit concurrent New settlement, failed retry and completed-project/growth stability.
  Rename coverage spans both planets, matching-name city/planet switches and normalized rename feedback.
- [x] Final focused colonization/parent/marker plus cloud-settlement/identity service tests: **78 passed across
  14 files**. Production `npm run build`, changed-file diagnostics and `git diff --check` pass. All
  colonization TypeScript/spec files remain at most 200 lines; changed action service is 152 lines,
  history component 70, new submission spec 119 and history spec 97.
- [x] Required repository-wide `npm test -- --watch=false` rerun: **924 passed / 50 failed (11 files)**.
  Same previously documented unrelated culture/Mercury/terraforming fixtures, orrery shipment provider
  and colonization persistence cadence expectation. All focused coverage stays green; no unrelated fixes.
- No browser/full-app verification or changes to `docs/bugs.md`.

## 11. Final gameplay timing correction — 2026-10-29

- [x] Correct the existing Venus founding promise, not just its presentation: apply authored
  `investmentPreset.durationMultiplier` to each component's fabrication years with
  `Math.max(1, Math.round(buildTimeYears * multiplier))`. Basic queues `[3, 3, 4]`, Standard
  `[2, 2, 3]`, Accelerated `[1, 1, 2]`; component-plus-preset costs and settler reservations stay unchanged.
- [x] Keep Mercury's authoritative queue architecture: queue entries contain fabrication only.
  Starting ETA includes prior remaining fabrication, all new fabrication, and one final Venus transit;
  earlier components travel concurrently. Empty-queue completion is therefore 11/8/5 years.
- [x] Extract focused pure `venus-cloud-settlement-timing.ts` helpers; existing Venus service remains
  below 200 lines. Project ETA includes all remaining work through the last matching queue entry
  plus transit, then takes the maximum with matching persisted delivery arrivals. An in-flight-only
  project keeps its latest arrival ETA instead of showing no ETA. Unrelated trailing work/flights do
  not delay that project. No timers, state fields, Mercury system changes, or save migrations.
- [x] Mercury queue always says `Building for`; progress accessibility labels describe fabrication,
  using the stored scaled queue duration rather than the unscaled definition. Preserve the primary
  owner's authored-icon correction unchanged.
- [x] Add real-Mercury yearly regressions for all presets, unchanged costs, no city before actual
  final arrival, queue-to-flight ETA continuity, existing fabrication, unrelated work/deliveries,
  delayed matching arrivals, and rounding/minimum duration. Shared form verifies distinct 11/8/5-year
  labels and quoted-versus-committed timing; existing Standard ETA intentionally changes 2043 to 2041.
- [x] Focused validation: **76 tests passed across 14 files**; production `npm run build`, changed-file
  diagnostics, whitespace checks, and changed code/spec file limits pass. No full-suite or browser run
  in this surgical pass; primary owner retains that verification. No edits to `docs/bugs.md`, commits,
  or staging operations.
- Existing queued projects retain their stored `totalYears`; only new commitments get corrected
  preset durations. Persisted in-flight `arrivalYear` remains authoritative; no retroactive rescaling.

## 12. Final browser acceptance and delivery — 2026-10-29

- [x] Both planets use the same host, scoped read/action services, settlement detail, and actual
  founding/development form. Removed the unused Venus wrapper, template and styles. No save-schema
  changes, new runtime dependencies, visual assets or production browser-testing hooks.
- [x] Real Chrome against the running Angular server, using an isolated temporary browser context
  (no user saves/settings touched). Seeded phase prerequisites through existing state APIs, then
  used actual controls for commitments, rosters, projections, naming, development and transitions.
  Disabled the dev-only infinite-resource refill inside that test page to assert exact deductions.
- [x] Mars: candidate selection, Water Delivery comparison, name/allocation/preset edits, quoted
  resource/settler deductions, pending founding, completed settlement, tick-safe preset and unfinished
  rename, rename commit and development through Established.
- [x] Venus: shared founding/presets with distinct fabrication ETAs, exact costs, three queued
  components, duplicate-submit rejection, explicit concurrent New settlement, final-flight ETA continuity,
  component-arrival-only founding, roster selection and shared development through Established.
- [x] Venus: buoyancy descent choice; destination planning, irreversible confirmation cancellation,
  confirmation and completion; preserved identity, surface management/projections, actual transformed
  globe-marker selection, save/hydrate round trip and positive current growth-rate display.
- [x] Return Mars → Venus → Mars without leaking selection/drafts. Zero-settler range remains 0–0
  and disabled, with blocked commit. Keyboard focus, reduced motion, 125% text, high contrast and
  colorblind palette checked. Drawer remains within viewport; no visible colony-control overflow at
  1440×900, 1366×768, 1024×768, 760×900, 480×900 or 360×900. This is drawer coverage, not a
  claim that the entire existing game HUD has a mobile redesign.
- [x] Captured and inspected screenshots, then tightened excessive top-of-panel navigation/summary
  height: selected identity comes sooner; roster is counted/disclosed, projections appear only for
  real regions, profile artwork and secondary records are optional. Browser run finishes with no
  page exceptions or failed HTTP requests.
- [x] Browser-discovered fixes: Mercury queue now uses authored component icons rather than broken
  snake_case-derived paths; current growth reads the live annual-rate formula instead of replaying
  an old cloud anchor with new surface conditions. Added regression tests for both.
- [x] Final focused suite: **96 passed across 16 files**. Production build passes without warnings;
  whitespace checks pass. New/refactored colony code files stay within 200 lines. Four small existing
  test-fixture type fixes unblock Angular compilation; no unrelated runtime behavior changed.
- [ ] Full repository suite remains red: **946 passed / 50 failed across 11 files** (164 files total).
  Same failures outside this focused change: culture/Mercury/terraforming test doubles/expectations,
  missing shipment provider, and colonization persistence cadence expectation. Final complete log and
  isolated browser scripts/screenshots are temporary verification artifacts, not project dependencies.
- Preserved the user's existing changes to `docs/bugs.md`.

## 13. Shared tab placement and warm-gold follow-up — 2026-10-29

- [x] Restore original screen-top dossier tabs. Remove every colony-only tab style, drawer-width
  override and narrow host offset; shared navigation geometry and styling no longer change when
  Colonization becomes active. Keep planet-specific active-tab colours and the shared skewed shape.
- [x] Consolidate colony gold into existing `--color-accent` (`#e9ad50`), with shared highlight
  `--color-accent-glow` (`#eec178`). Remove the private colony-gold token and contrast override;
  colony borders, focus, washes and action gradients consume the existing accent palette.
- [x] Replace baked old amber fills/glows across the title screen, save actions, research, bio and
  Mercury UI. Mercury grid construction/conveyors and minimap zones read the shared palette once
  at initialization and pass it to pure canvas renderers; no computed-style reads inside RAF.
  Planet identities and semantic warning colours remain unchanged.
- [x] Orbit hover and selected-region highlight use the shared parseable glow token. Browser
  verification caught and removed Three.js warnings from an unresolved CSS `color-mix` string.
- [x] Chrome verifies identical settled tab rectangles and inactive-button styles between Overview
  and Colonization on Mars/Venus at 1440, 1366, 1024 and 760px. Only the clicked tab is active;
  screenshots inspected, canonical CSS/canvas colours confirmed, no page/asset/colour errors.
  These checks supersede the earlier in-drawer tab treatment, not a new mobile-layout claim.
- [x] Production build, editor diagnostics, whitespace checks and read-only review pass. Focused
  suite: **120 passed across 23 files**, including actual shared-tab clicks on both planets and
  Mercury palette/alpha regressions. Existing full-suite failures remain outside this follow-up.