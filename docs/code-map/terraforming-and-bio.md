# Terraforming And Bio Code Map

## Scope

Terraforming phase progression, choice/boost handling, Venus opening path, physical conditions, bio phases, composer flow.

## Terraforming UI

- `src/app/features/planet-panel/terraforming/terraforming-panel.component.ts` - terraforming tab host
- `src/app/features/planet-panel/terraforming/controlled-water-status.component.ts` - persistent flood-safety hold status for asteroid deliveries and active moon exports
- `src/app/features/planet-panel/terraforming/terraforming-phase-tracker/terraforming-phase-tracker.component.ts` - phase progress and criteria
- `src/app/features/planet-panel/terraforming/terraforming-choice-panel/terraforming-choice-panel.component.ts` - phase choice cards, costs, gates, placeholder art, and Commit actions
- `src/app/features/planet-panel/terraforming/terraforming-choice-panel/terraforming-choice-panel.presenter.ts` - pure choice cost/requirement formatting and choice/delivery view-model interfaces; existing formatter exports remain available from the component
- `src/app/features/planet-panel/terraforming/terraforming-choice-panel/asteroid-water-control.component.ts` - active Mars/Venus asteroid-water orders, authored steps, costs, transit totals, cap, arrival, and ocean projection
- `src/app/features/planet-panel/terraforming/terraforming-boost-panel/terraforming-boost-panel.component.ts` - applicable boosts/infrastructure plus gated Dyson shade allocation Commit control
- `src/app/features/planet-panel/terraforming/terraforming-boost-panel/terraforming-boost-panel.view.ts` - boost/infrastructure view models and prerequisite visibility helper
- `src/app/features/planet-panel/terraforming/terraforming-conditions/terraforming-conditions.component.ts` - physical condition bars
- `src/app/features/planet-panel/terraforming/terraforming-slider/terraforming-slider.component.ts` - slider controls
- `src/app/features/planet-panel/terraforming/venus-opening-decision/venus-opening-decision.component.ts` - Venus path fork UI with three moon choices, live costs, blockers, and irreversible confirmation
- `src/app/features/terraforming-phase-event/terraforming-phase-event.component.ts` - blocking phase-event modal
- `src/app/features/terraforming-phase-event/terraforming-phase-event.presenter.ts` - pure phase-event cost formatter

## Terraforming Systems

- `src/app/core/systems/terraforming/terraforming-cost.service.ts` - affordability/debit and Terraforming UI share the root global Mercury payment quote; no discount to Dyson coverage or equipment prerequisites.
- `src/app/core/systems/terraforming/terraforming-europa.ts` - discounts only the remaining new redirection invoice after removing previously commissioned component bases, combining mission/package charges before rounding; root and preview use the same multiplier.
- `src/app/core/services/game-state/controlled-water-state.facade.ts` - revalidates the quoted mineral payment against authored per-unit price and current research before reserving water/debiting.

- `src/app/core/systems/terraforming.service.ts` - facade for terraforming public API; input commands respect chronology pauses while phase-event response/expiry remain available; effect-triggered choices accept explicit processing years
- `src/app/core/systems/terraforming/terraforming-year.service.ts` - yearly terraforming and transit orchestration
- `src/app/core/systems/terraforming/terraforming-debug-timing.service.ts` - `oneSecondTerraforming` choice-phase deadlines via `GameLoopService.scheduleRealTimeTask()`, load/reset/loop-run rebasing, guaranteed-event dispatch/manual-decision safety, terminal physical conditions, and actual-year progression without year-based early completion
- `src/app/core/systems/terraforming.service*.spec.ts` - terraforming specs and shared helpers split by concern
- `src/app/core/systems/terraforming.service.spec-helpers.ts` - shared setup and stable factory re-exports; co-located `spec-fixtures`, `spec-data-mocks`, `spec-state-mock`, and `spec-state-mutators` modules own fixtures, catalog/event mocks, state signals, and terraforming mutation spies
- `src/app/core/systems/terraforming/terraforming-action.service.ts` - choices, boosts, always-available options, affordability checks; choice-only debug bypass skips costs/prerequisites/infrastructure while retaining current-phase, known-choice, duplicate and permanent-lock guards
- `src/app/core/systems/terraforming/terraforming-action-transit.service.ts` - save-safe boost and ongoing-infrastructure delivery queues, arrival effects, and progress timing
- `src/app/core/systems/terraforming/terraforming-requirement.service.ts` - action flags, cross-world gates, explicit destination requirements, source conflicts, and LogisticsService-backed Mercury prerequisites
- `src/app/core/systems/terraforming/terraforming-jovian-export.service.ts` - authored export activation and deterministic, target-capped yearly water delivery
- `src/app/core/services/game-state/controlled-water-state.facade.ts` - persisted controlled-water caps, shared asteroid reservations, resource debit and delivered coverage
- `src/app/core/systems/terraforming/terraforming-export-eligibility.ts` - shared moon export destination, impact and remaining-capacity blockers
- `src/app/core/systems/terraforming/controlled-water-site-safety.ts` - occupied and planned site flood blockers for controlled imports and research outposts
- `src/app/core/systems/terraforming/terraforming-infrastructure.ts` - stable completed-infrastructure flag keys shared with Mercury builds
- `src/app/core/systems/terraforming/terraforming-cost.service.ts` - shared affordability and resource deduction
- `src/app/core/systems/terraforming/terraforming-lookup.service.ts` - phase lookup, ordered active-variant phase lists, variant resolution, cross-planet flags, transit configs
- `src/app/core/systems/terraforming/terraforming-phase-event.service.ts` - phase-event resolution, expiry, weighted rolls, mandatory threshold events, and extension handling; raises the configured `phase-choice` pause synchronously
- `src/app/core/systems/terraforming/terraforming-progression.service.ts` - phase progress, phase advance, prerequisite routing, state seeding
- `src/app/core/systems/terraforming/terraforming-environment.service.ts` - canonical planet-condition reads and explicit phase-owned field updates
- `src/app/core/systems/terraforming/terraforming-europa.ts` - shared redirection component IDs, scaled mission funding, and commitment-time outcome rolls
- `src/app/core/systems/terraforming/terraforming-europa-eligibility.service.ts` - selected moon impact funding, mass-driver and water-export conflict blockers
- `src/app/core/systems/terraforming/terraforming-moon-impact.service.ts` - selected-moon commitment, cost, blockers, configuration and operational equipment checks
- `src/app/core/services/game-state/europa-impact-order.facade.ts` - atomic funding and protected queue commitment for selected-moon redirection; revalidates moon export conflicts at activation
- `src/app/core/systems/terraforming/terraforming-visual.service.ts` - renderer values and active-phase visual interpolation from terraforming targets
- `src/app/core/systems/terraforming/terraforming-transit.service.ts` - Dyson shade and moon-independent Mars/Venus asteroid-water order/transit processing
- `src/app/core/systems/terraforming/terraforming-venus.service.ts` - Venus opening decision, all-operational launch gate, selected-moon impact and cooling unlock, and silent debug immediate crash
- `src/app/core/systems/colonization/colonization-unlock.ts` - pure gates over choices, phase progress, Venus path, and Europa impact state
- Venus Phase 2 buoyancy event opens per-city choices; `venus_aa_cloud_settlement` capability is executed by the Colonization tab through Mercury's existing queue
- Venus hybrid transitions consume current phase, ocean, spin, research, and `venus_p3a_terminator_rail` choice state without altering terraforming progression

## Bio UI

- `src/app/features/planet-panel/bio-phase/bio-phase.component.ts` - inline Biosphere section in the Mars/Venus Terraforming dossier; phase requirements/actions, data-authored component requirement explanations, and bound composer eligibility
- `src/app/features/planet-panel/planet-panel-bio.integration.spec.ts` - production-template Biosphere/composer reachability and real BioPhaseService action/assignment regressions
- `src/app/features/planet-panel/bio-phase/bio-phase.component.spec-helpers.ts` - focused phase-card fixtures and typed bio-service test double
- `src/app/features/planet-panel/bio-phase/ecosystem-composer/ecosystem-composer.component.ts` - composer host
- `src/app/features/planet-panel/bio-phase/ecosystem-composer/composer-slots/composer-slots.component.ts` - slot grid
- `src/app/features/planet-panel/bio-phase/ecosystem-composer/composer-palette/composer-palette.component.ts` - organism palette
- `src/app/features/planet-panel/bio-phase/ecosystem-composer/composer-conditions/composer-conditions.component.ts` - condition compatibility panel

## Bio Systems

- `src/app/core/systems/bio-phase.service.ts` - bio facade for UI actions; registered annual processor exposes `processYear(year)` for progression/composer work
- `src/app/core/systems/bio-phase.service*.spec.ts` - bio specs and shared helpers split by concern
- `src/app/core/systems/bio-phase/bio-phase-progression.service.ts` - phase seeding, availability, completion
- `src/app/core/systems/bio-phase/bio-phase-composer.service.ts` - composer stability, unlocks, milestone tick
- `src/app/core/systems/bio-phase/bio-phase-definitions.ts` - fallback defs and shared constants

## Primary Data / Models

- `public/data/terraforming.json` - authored phases and logistics requirements, including Europa/Ganymede/Callisto exports and impact configurations
- `src/app/core/services/terraforming-logistics.data-integrity.spec.ts` - complete choice/option logistics audit and buildable-component validation
- `public/data/bio-phases.json` - bio phase gates and authored why-required component explanations
- `public/data/bio-organisms.json`
- `src/app/core/models/terraforming-state.model.ts` - phase state plus persisted shade, water, and action deliveries
- `src/app/core/models/terraforming-common.model.ts`
- `src/app/core/models/terraforming-choice.model.ts`
- `src/app/core/models/terraforming-event.model.ts`
- `src/app/core/models/terraforming-phase.model.ts`
- `src/app/core/models/bio-state.model.ts`
- `src/app/core/models/bio-phase.model.ts`

## Common Pairings

- With culture-event consequences: `docs/code-map/research-and-culture.md`
- With root state and catalogs: `docs/code-map/core-state-and-data.md`
