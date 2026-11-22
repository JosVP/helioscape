# Repository audit — 2026-10-31

Broad code/gameplay/UI audit, with implemented fixes and real-browser verification. Started in the
2026-10-31 session; verification continued on 2026-11-01. Existing staged work was preserved. No
commits, save migrations, new gameplay balance, or desktop runtime claims were introduced.

Deferred actions live only in [TODO](../TODO.md#repository-audit-follow-ups--2026-10-31).

## Policy correction — 2026-11-01

The audit's web-style shortcut recommendation and browser zoom/selection check below are historical,
not current desired behavior. User clarified that this is a traditional native-feeling game. Root
input now suppresses browser zoom, page-wide/mouse selection, native context menus and dragging on
title/game/settings while retaining genuine text-field editing and game camera/settings scale.
Comprehensive accessibility follows a near-final core game; existing basics remain supported.
Canonical policy: [AGENTS.md](../../../AGENTS.md#product-interaction-and-current-priorities).

Later same-day clarification: normal right-click acts as one left-click; the explicit debug
`enableRightClick` gate allows native right-click without a synthetic action. The external browser
harness described in this historical audit must not be reused for routine verification; follow
[current validation workflow](../../../AGENTS.md#validation-workflow-and-command-approvals).

## Coverage and confidence

- Core state, exact serialization/hydration, browser/native save ordering, startup/autosave, game-loop
  pause ownership and incremental simulation.
- Earth/Moon research/forks, authored unlocks/effects, culture queues and milestone predicates.
- Mercury construction/resources/fabrication/shipping, caps, destinations, grid/minimap interaction.
- Mars/Venus opening decisions, irreversible moon impact/capture, physical terraforming, bio phases,
  composer, colonization founding/development/history and transitions.
- Orrery/canvas RAF/listener/resource cleanup, visual-year interpolation and resize/focus behavior.
- Title/pause/settings, HUD/planet navigation, research overlays, dossiers, tokens/contrast, shortcuts,
  responsive layouts, keyboard/ARIA and motion preference boundaries.
- Read current source alongside GDD, architecture, prompt sequence and tracker. Older documents were
  treated as intent, not proof of implemented behavior. DLC documents were excluded.

Verification combines real-state integration tests, full Vitest suite, production build, source
review and isolated Chrome. It does **not** certify a full multi-century balanced campaign, native
Tauri operation, crash-atomic storage, screen-reader conformance or every GPU/motion combination.

## Final quality gates

- **1,334/1,334 tests pass across 220 files; zero unhandled errors.**
- Production Angular build passes; whitespace validation passes; editor reports no errors.
- **11 real-Chrome scenario checks pass**, with zero page errors or failed asset responses.
- Final screenshot evidence was recaptured after the last functional styling changes.

## Requested moon fix

Current legal rules permit **one impact: Europa into Venus**. Ganymede/Callisto can be captured into
Mars or Venus orbit; they are not consumed. A second Venus moon assignment is rejected by the
[mission reducer](../../../src/app/core/services/game-state/jovian-moon-state.reducer.ts).

- [Shared moon fate](../../../src/app/core/systems/moon-system.service.ts) treats destruction as
  authoritative before capture and exposes `isDestroyed()`.
- [Planet rows](../../../src/app/features/hud/planets-menu/planets-menu-rows.service.ts) omit consumed
  moons entirely. No disabled Europa child is created beneath Venus.
- [Mercury catalog](../../../src/app/core/systems/mercury-logistics-catalog.service.ts) removes consumed
  destinations and their component options. The [Space tab](../../../src/app/features/mercury/mercury-hud/sidebar/sidebar-space-tab.component.ts)
  updates live and clears a stale persisted target.
- [Fabrication commands](../../../src/app/core/systems/mercury-build.service.ts) independently reject
  stale destroyed-target calls before spending resources; uncapped components cannot bypass the guard.
- [Integration coverage](../../../src/app/core/systems/consumed-moon.integration.spec.ts) includes
  real state, mounted Space UI, save/load and a synthetic future destroyed Ganymede. That synthetic
  fixture tests generic filtering; it does not add another legal impact to gameplay.

## Implemented improvements

### Correctness and gameplay flow

1. **Bio composer receiver loss:** direct typed state calls replace unbound extracted methods.
   Assignment, commitment and progression no longer throw. Milestones request the canonical culture
   queue instead of emitting a display notification. [Service](../../../src/app/core/systems/bio-phase/bio-phase-composer.service.ts).
2. **Missing production bio entry:** Mars/Venus Terraforming dossier now mounts Biosphere requirements,
   actions and eligible ecosystem composition. Four existing dossier tabs remain intact. Bound composer
   eligibility and remaining-action display are repaired. [Real UI tests](../../../src/app/features/planet-panel/planet-panel-bio.integration.spec.ts).
3. **History-dependent physical interpolation:** choice commitment captures one fixed condition baseline.
   Sequential ticks, direct year calculation and hydrated continuation agree. [Regression](../../../src/app/core/systems/terraforming/terraforming-action.conditions.spec.ts).
4. **Replayable forks/double tags:** exact pending planet/tech/fork validation, consume-before-effects
   and single decision-tag ownership prevent duplicate rewards/events. [Regression](../../../src/app/core/systems/tech-tree.fork-regression.spec.ts).
5. **Simulation replay on load:** non-persisted state timeline identity rebases incremental Mercury,
   Dyson, bio and overdrive work on hydrate/reset, including same-year replacements. Genuine forward
   ticks still apply exactly once. Arrivals/year-derived reconciliation retain their own path.
   [Integration](../../../src/app/core/systems/timeline-reconciliation.integration.spec.ts).

### Persistence, timing and rendering

6. **Save overwrite races:** singleton-owned per-slot FIFO orders writes/deletes/reads; timeline guards
   run before queued/native writes. Rejected operations do not poison later operations.
   [Ordering](../../../src/app/core/services/save-ordering.spec.ts) and [recovery](../../../src/app/core/services/save-ordering-recovery.spec.ts).
7. **Repeated partial pause:** current scheduled deadline determines remaining delay, not the full tick
   period. Mixed pause owners/speed changes are covered. [Tests](../../../src/app/core/services/game-loop-deadline.spec.ts).
8. **Backward visual year:** every backward authoritative year resets interpolation, including one-year
   loads. Normal forward ticks preserve fractional continuity. [Tests](../../../src/app/features/orrery/orrery-shipments-visual-year.spec.ts).
9. **Instanced GPU resources:** asteroid `InstancedMesh.dispose()` runs once alongside geometry/material
   cleanup. [Tests](../../../src/app/features/orrery/orrery-disposal.spec.ts). Disposal events are tested;
   long-duration GPU memory profiling is not claimed.

### Interaction, styling and accessibility

10. **Shortcut policy:** ordinary editing and browser zoom remain native; refresh/history protection
    remains active even in inputs, with the explicit debug refresh exception preserved. Consumed Escape
    no longer performs an additional shell action. [Tests](../../../src/app/features/game-shell/game-shell-input.service.spec.ts).
11. **Paused Research Hub:** presentation-only close/browse remains usable while paused; required phase
    events sit above research instead of being concealed. Authoritative research action guards remain.
12. **Browser-discovered tint interception:** shell decorative pseudo-element is pointer-transparent,
    including during interaction-lock filter transitions. This was caught through real hit testing,
    not assumed from z-index source inspection.
13. **Readable scaled text:** shared typography follows Text Size; colony host rebases sizes to avoid
    double scaling. Muted instructions/status/timestamps and destructive action pairs use readable
    semantic tokens. Global high-contrast text hooks, focus ring and panel transition are repaired.
14. **Native numeric selectors:** Normal/100%/200% option strings match numeric signal bindings.
15. **Narrow dossiers:** at widths up to 1100px, tabs move into the dossier as readable two-column
    controls. Desktop geometry stays unchanged; small-height layouts retain functional summary copy.
16. **Missing dynamic assets:** locked Fusion Drives and Marine Habitats icons lacked derived
    silhouettes. Two small, visibly marked placeholder SVGs now satisfy those paths; all 43 authored
    research nodes have normal/locked asset-integrity coverage. Replace these with final art later.

### Test reliability and maintainability

- Baseline: **196 files; 1,120 passes, 50 failures, two unhandled errors**.
- Stale mocks and assertions were corrected against actual authored/current APIs, including fork
  pending state, logistics catalog, culture and elapsed-tick behavior. No tests were skipped to obtain
  green results; production validation was not weakened.
- Visibility listener provenance exposed incomplete real-loop mocks and shared TestBed lifecycle
  cleanup. Temporary instrumentation was removed; dedicated lifecycle regressions remain.
- Oversized edited bio/action/fixture suites were split by concern. Audit-edited/new TypeScript files
  meet the 200-line limit. Existing untouched debt remains: six non-spec files exceed it, especially
  the 766-line state facade. That is documented, not hidden by broad unrelated refactoring.

## Important remaining findings

These are not presented as fixed. Acceptance work and ownership are recorded in [TODO](../TODO.md).

### Gameplay / economy

- **P1 — Phase-event costs:** [resolution](../../../src/app/core/systems/terraforming/terraforming-phase-event.service.ts#L17-L37)
  does not gate affordability. [Cost handling](../../../src/app/core/systems/terraforming/terraforming-cost.service.ts)
  ignores component-cost fulfillment and does not settle `dysonPercent`. Some expensive responses
  therefore succeed for free; resources can be deducted without a fresh affordability check. The
  non-resource cost semantics need explicit design, not an invented spending mechanism.
- **P1 — Type 2 ceiling:** [production](../../../src/app/core/systems/dyson.service.ts) caps gross panels
  at full coverage while [allocation selectors](../../../src/app/core/services/game-state/dyson-state.selectors.ts)
  subtract borrowed Venus panels. Net 100% can remain unreachable. Align production/release rules with
  the allocation-aware projection; do not change throughput silently.
- **P1 — First Era predicate:** [milestone conditions](../../../src/app/core/systems/kardashev.service.ts#L126-L142)
  infer habitability from a shared phase counter, excluding Earth and admitting incomplete phase-3
  worlds. Colony completion checks population, not the canonical Self-Sufficiency model. Definitions
  must agree with intended GDD endpoint before changing milestone timing.
- **P2 — Culture content holes:** a recursive final catalog scan found nine unresolved IDs, including
  nested fork effects: `ce_food_fork_naturalist`, `ce_food_fork_architect`, `ce_megacity_50m`,
  `ce_underground_people`, `ce_grid_prevents_famine`, `ce_neural_digital_debate`,
  `ce_automation_what_do_humans_do`, `ce_bio_venus_ocean_life`, `ce_bio_venus_second_life`.
  Composer queue dispatch is fixed; missing narrative is not.
- **P2 — Campaign-local residue:** delayed culture callbacks/unread notifications live in root
  services and need replacement-boundary cancellation/clearing. Persisted state revision now offers
  a proper boundary; callback guards still need implementation.

### UI / interaction

- Standalone dialogs need a shared focus trap/entry/restore/background-isolation primitive. Pause
  menu already has useful trapping; do not replace it with weaker generic behavior.
- Dyson ledger remains inside resource-bar stacking context and can sit beneath an open dossier.
- Culture choice keyboard index does not reliably match actual focused button; reverse Tab and
  unavailable-choice handling need native focus behavior.
- Tabs lack complete roving-focus/arrow-key/linked-panel semantics; research map and Mercury keyboard
  cursor need focus/viewport-following and meaningful announcements.
- Default narrow dossier tabs are verified, **not** the entire 150–200% UI-scale matrix. Resource-bar
  minimum columns, fixed Mercury sidebar, research small-height rows and title dialogs still need a
  coordinated compact mode.
- Reduced Motion does not yet suppress all nonessential orrery motion or consistently combine OS
  preferences with app settings. Colorblind descriptions promise shapes/patterns beyond current palette
  changes. Functional preferences should match their stated guarantee.
- Some controls/feedback remain misleading: pause icon says Resume but opens the menu; optional
  irreversible-confirm setting has no general consumer; several upgrade/resume/plan blockers lack an
  explicit visible reason. Unsupported desktop controls are not certified by a browser check.

### Documentation drift

Runtime content loads from [public data](../../../src/app/core/services/data/game-data-loader.ts), not
the older source-data examples. Clock cadence/speed examples and Moon-tab description differ from
current code. Tracker claims that typed moon state/transit rendering and the desktop directory were
absent were corrected; broader canonical-document reconciliation remains explicit follow-up work.

## Browser evidence

Isolated headless **Google Chrome**, temporary external Playwright, dedicated development preview.
No user's saved browser profile or saved campaigns were modified. Scenario state was seeded through
real game-state mutations/hydration; normal menus/tabs/settings were clicked. Development auto-impact
and resource refill were disabled in that isolated page. This is UI/integration validation, not a
natural-length playthrough of the entire Europa production programme.

Verified native Europa target, impact removal/stale selection cleanup, Venus/Jupiter navigation,
generic future destruction/captured-moon preservation, production Biosphere entry, mandatory-event
hit testing over Research Hub, paused close, Ctrl+A/zoom preservation, native settings selection and
global text growth **13px → 19.5px**. Dossier tabs/close controls checked at **1440×900, 1280×720,
1024×768 and 800×600**. Final browser run reported zero page errors or failed asset responses.

- [Mercury before impact](2026-10-31/mercury-europa-before.png)
- [Mercury after impact](2026-10-31/mercury-europa-after.png)
- [Venus navigation after impact](2026-10-31/venus-after-impact.png)
- [Biosphere entry](2026-10-31/mars-biosphere.png)
- [Required event above Research Hub](2026-10-31/required-event-over-research.png)
- [Narrow dossier at 800×600](2026-10-31/mars-800.png)
- [Default accessibility selector](2026-10-31/settings-accessibility.png)

## Recommended direction

Prioritize trustworthy economics/milestones, then campaign boundaries, then shared accessible UI
primitives and compact layouts. Extend colonization's readable body text, visible blocker language
and focus treatment to adjacent domains. Preserve the existing warm-gold action/cool-information
palette; more glow is not the missing improvement. Keep narrative/data gaps separate from code bugs,
and continue testing real mounted gameplay flows rather than only isolated presentation classes.