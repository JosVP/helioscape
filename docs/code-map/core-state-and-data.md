# Core State And Data Code Map

## Scope

Shared runtime state, JSON loading/catalogs, persistence, settings, audio, debug, shared utilities.

## Core Services

- `src/app/core/services/game-state.service.ts` - public mutation facade for root game state, including persisted Mercury component deliveries, dedicated Europa impact, permanent Jovian water-export networks, and Venus nitrogen-export activation year
- `src/app/core/services/game-state/game-state-base.ts` - writable root signals and hydration bundle; readonly non-persisted `timelineRevision` identifies every exact hydrate/reset, `timelineOriginYear` retains its baseline even before effects flush
- `src/app/core/services/game-state/game-state.store.ts` - readonly signal API and computed selectors over the focused writable base, including `europaImpactMission`, `jovianExportNetworks`, and `venusNitrogenExportActivationYear`
- `src/app/core/services/game-state/timeline-year-effect.ts` - `timelineYearEffect()` rebases incremental year work at construction/hydrate/reset, processes only forward elapsed years, and separately reconciles pure year-derived state; injection-context cleanup
- `src/app/core/systems/timeline-reconciliation.integration.spec.ts` - real-state/system/clock hydration and paused next-tick coverage for Mercury work/resources, overdrive, bio progress, and Dyson/CME; same-year reset and coalesced hydration/tick regressions
- `src/app/core/services/game-state/colonization-state.facade.ts` - focused colonization mutation facade, editable Earth settler queues, and aggregate population sync
- `src/app/core/services/game-state/colonization-state.reducer.ts` - initial transition state, atomic settler/resource commitments, Earth queue edits, debug population mutation, and population aggregation
- `src/app/core/services/game-state/cloud-city-state.reducer.ts` - atomic Venus project reservation, three-component completion, city creation, and exclusive operating-state updates
- `src/app/core/services/game-state/venus-transition-state.reducer.ts` - atomic Venus transition planning, resource commitment, due completion, and identity-preserving form conversion
- `src/app/core/services/colonization-ui-state.service.ts` - transient typed mode, region, projection phase, and active-path selection shared by planet panel and orrery
- `src/app/core/services/game-state/research-state.reducer.ts`
- `src/app/core/services/game-state/research-state.selectors.ts`
- `src/app/core/services/game-state/culture-queue.reducer.ts`
- `src/app/core/services/game-state/mercury-state.reducer.ts`
- `src/app/core/services/game-state/mercury-state.selectors.ts` - available resources, upgrade multipliers, and ore-ratio-aware miner production rates
- `src/app/core/services/game-state/dyson-state.selectors.ts` - reversible allocation snapshot used by effective global coverage and output
- `src/app/core/services/game-state/game-state.defaults.ts`
- `src/app/core/services/game-state/game-state.factory.ts`
- `src/app/core/services/game-state/game-state-signals.ts`
- `src/app/core/services/game-state/game-state-hydration.ts`
- `src/app/core/services/game-state/game-state-serialization.ts`
- `src/app/core/services/game-state/terraforming-state.reducer.ts` - terraforming phase mutations and persisted action-delivery queue
- `src/app/core/services/game-state/jovian-moon-state.reducer.ts` - dedicated Europa impact and permanent Ganymede/Callisto export-network transitions
- `src/app/core/services/game-state/bio-state.reducer.ts`
- `src/app/core/services/game-state/planet-state.reducer.ts` - canonical planet-environment mutation and atomic renderer-field sync
- `src/app/core/services/game-state/planet-unlock.reducer.ts`
- `src/app/core/services/data.service.ts` - facade over game-data catalogs, including Mercury onboarding and orrery infrastructure presets
- `src/app/core/services/data/game-data-loader.ts`
- `src/app/core/services/data/research-data.catalog.ts`
- `src/app/core/services/data/mercury-data.catalog.ts`
- `src/app/core/services/data/world-data.catalog.ts`
- `src/app/core/services/data/colonization-data.catalog.ts` - validated, deep-frozen colonization tuning, regions, and projections
- `src/app/core/services/save.service.ts` - browser/Tauri 2 slot persistence, per-slot ordered save/delete/read access, pre-write timeline guards and post-write feedback guards, invalid/inaccessible metadata, hydration/manual-pause release, and public `invalidateTimeline()` for load/fresh-game autosave rebasing
- `src/app/core/services/save-slot-queue.ts` - singleton-owned per-slot FIFO access; rejected operations cannot poison successors; native writes remain non-atomic across crashes/processes
- `src/app/core/services/save-ordering*.spec.ts` / `save-ordering.spec-fixtures.ts` - deferred native backend coverage for stale/reverse-ready writes, save/delete/read ordering, and failure recovery
- `src/app/core/services/save-schema.ts` - exact complete current save contract; nested validators in `save-world-schema.ts` / `save-colonization-schema.ts`, primitives in `save-validation.ts`; no migrations/defaults
- `src/app/core/services/save-{browser,tauri,resume}.spec.ts` - storage failures, native Windows paths/permissions, real hydration and title/pause clock-resume regressions; `save-schema.spec.ts` validates corrupt nested data
- `src/app/core/services/settings.service.ts` - browser settings persistence, presentation sync, and live audio-gain routing
- `src/app/core/services/audio.service.ts` - user-gesture-gated Web Audio playback, typed music/SFX IDs, buffer cache, and gain graph
- `src/app/core/services/game-loop.service.ts` - authoritative game-year timer, named pause reasons, and browser visibility; reason release reconciles hydrated/reset pause flags even without a manual owner
- `src/app/core/services/game-loop-task.model.ts` - private, nonserialized real-time task metadata; loop `scheduleRealTimeTask(delayMs, callback)` returns cancellation, counts unpaused milliseconds independently of speed, and cancels on stop/destroy; readonly `runId` distinguishes restarted scheduling lifetimes
- `src/app/core/config/game-loop.config.ts` - base real-time duration of one game year
- `src/app/core/config/debug.config.json` - development-only gameplay/time/research flags, virtual Mercury factory/mass-driver base, research-layout editor, Mercury unlock bypass, grid visibility, explicit right-click enablement, and per-component Mars/Venus orrery visibility overrides
- `src/app/core/services/debug.service.ts` - typed, `isDevMode()`-gated debug signals; `oneSecondTerraforming` (one unpaused real second per committed choice phase), independent `bypassTerraformingRequirements` (free choices without prerequisite/date/infrastructure gates; permanent locks remain), Mercury/colonization bypasses, and Dyson/infrastructure visual overrides; only `enableRightClick()` explicitly permits native right-click, and `enableAllClicks` must not bypass browser-default suppression
- `src/app/core/systems/debug-resource.service.ts` - maintains debug resource inventory at 9999
- `src/app/core/systems/logistics.service.ts` - reads persisted destination-arrival flags into destination-eligible logistics status
- `src/app/core/systems/mercury-logistics-catalog.service.ts` - data-driven Mercury destination/component eligibility
- `src/app/core/systems/moon-system.service.ts` - resolves native moon locations plus Europa's dedicated in-transit/destroyed impact states; shared `isDestroyed()` gates navigation and Mercury catalog/queue commands; Ganymede/Callisto export from native Jovian orbits
- `src/app/core/systems/orrery-shipment.service.ts` - readonly shipment-dot and launch-window facade, including persisted export-route inputs
- `src/app/core/systems/orrery-shipment-scheduler.ts` - pure active-dot assembly for materials, icy asteroids, cargo, Dyson panels, and recurring export routes; retain local Earth cargo restriction to persisted in-flight settler transits to populated colonies
- `src/app/core/systems/orrery-recurring-shipment-scheduler.ts` - deterministic extraction-rate-driven Ganymede/Callisto processed-ice canisters and activation-year-driven Venus nitrogen canisters
- `src/app/core/systems/orrery-shipment-density.ts` - early/late route-cap scaling for readable shipment density
- `src/app/core/systems/orrery-shipment-physics.ts` - injected scene-orbit sampling, continuous speed conversion, and Hohmann transfer duration math
- `src/app/core/systems/orrery-shipment-launch-window.ts` - analytical fractional-year Hohmann phase crossings from configured periods and initial angles
- `src/app/core/services/terraforming-logistics.data-integrity.spec.ts` - validates all authored terraforming logistics gates against Mercury buildables
- `src/app/core/systems/game-startup.service.ts` - deterministic fresh-game reset with persistence-timeline invalidation, manual-pause release, save-slot setup, initial-save boolean outcome, and 500-resource Mercury setup bypass grant
- `src/app/core/systems/game-session.service.ts` - shell-provided startup/clock lifetime, visible unsaved/error state and retry, year/interval-driven autosave with load rebasing; no timers or GameLoop-to-Save dependency
- `src/app/core/systems/game-session*.spec.ts` / `game-session.spec-fixtures.ts` - startup failure/retry/destruction and autosave cadence/settings/load/write-overlap coverage
- `src/app/core/systems/colonization.service.ts` - year-reactive simulation, derived output selectors, discounted action quotes, atomic commitments, and typed transition emission
- `src/app/core/systems/colonization-projection.service.ts` - read-only current/future region lookup facade over canonical terraforming phases and active path
- `src/app/core/systems/colonization/colonization-projection.ts` - canonical path/choice-aware projection context, resolver, phase timeline, and typed lookup
- `src/app/core/systems/colonization/colonization-growth.ts` - pure growth ease, diminishing returns, stage derivation, and population curve
- `src/app/core/systems/colonization/colonization-economy.ts` - pure adjacency/leap, Local Industry discount, duration, affordability, and next-stage rules
- `src/app/core/systems/colonization/colonization-region-availability.ts` - pure topology filter for occupied, adjacent, and strategic-leap region choices
- `src/app/core/systems/colonization/colonization-output.ts` - derived settlement and planet Local Industry/Self-Sufficiency contributions
- `src/app/core/systems/colonization/colonization-simulation.ts` - ordered phase-boundary-safe growth, commitments, Earth settler cadence, and persisted one-shot transition facts
- `src/app/core/systems/colonization/colonization-simulation-transitions.ts` - world, projection, and output threshold transition collection for the simulation
- `src/app/core/systems/colonization/earth-settler-transit.ts` - data-authored chemical schedules plus persisted Earth reserve/queue/departure/arrival and fusion dispatch timing
- `src/app/core/systems/colonization/colonization-year-processor.ts` - effect-triggered chronological planet simulation, unlock, history, and event dispatch orchestration
- `src/app/core/systems/colonization/colonization-inundation.ts` - identity-preserving Martian surface-to-inland-sea adaptation when an occupied region submerges
- `src/app/core/systems/colonization/colonization-history.ts` - skipped-year-safe first-million, centennial, descent, and capital-overtaking facts/events
- `src/app/core/systems/colonization/colonization-identity.ts` - deterministic fact-derived settlement tags and planet timeline entries
- `src/app/core/systems/colonization/settlement-name.ts` - Unicode-safe name normalization and validation
- `src/app/core/systems/settlement-identity.service.ts` - identity suggestions, renaming, tag, and timeline facade
- `src/app/core/systems/colonization/colonization-event-dispatch.ts` - typed simulation-transition routing into EventBusService streams
- `src/app/core/systems/colonization/venus-cloud-city.service.ts` - Venus city project rules, preset-scaled fabrication commitments, queue/delivery-aware completion estimates, limits, naming, buoyancy choices, critical power demand, and identity hooks
- `src/app/core/systems/colonization/venus-cloud-city-timing.ts` - pure preset fabrication rounding, shared-queue remaining work, and project ETA across fabrication plus concurrent in-flight arrivals
- `src/app/core/systems/colonization/venus-cloud-city-timing.spec.ts` - real Mercury yearly-tick regressions for Basic/Standard/Accelerated completion, unchanged costs, queued work, in-flight tails, and arrival-only city creation
- `src/app/core/systems/colonization/cloud-city-altitude.ts` - pure game-year and Phase 2 derived cloud-city altitude
- `src/app/core/systems/colonization/venus-settlement-transition.service.ts` - authored terrestrial, marine, aloft, and terminator planning/execution gates across hybrid Venus
- `src/app/core/systems/colonization/venus-transition-visuals.ts` - pure transition progress, managed marine depth/protection, and terminator longitude values
- `src/app/core/systems/notification.service.ts` - unread research plus actionable threshold-batched colonization notifications
- `src/app/core/services/event-bus.service.ts` - typed one-shot research, terraforming, shell, and colonization event streams
- `src/app/core/systems/colonization-debug.service.ts` - dev-only basic settler/population mutations plus formulas, thresholds, costs, outputs, adjacency, and transition inspection
- `src/app/core/systems/colonization-debug-controls.service.ts` - development-gated year, phase, resource, projection, settlement, threshold, and Venus-path scenario mutations

## Shared Components / Utilities

- `src/app/shared/components/progress-bar/progress-bar.component.ts`
- `src/app/shared/components/confirm-dialog/confirm-dialog.component.ts`
- `src/app/shared/components/resource-bar/resource-bar.component.ts` - bottom Dyson coverage, research, material, and reservation chrome
- `src/app/shared/components/research-slot-strip/research-slot-strip.component.ts` - active research slots and central hub launcher
- `src/app/shared/config/planet-navigation.config.ts` - canonical planet menu order and carousel direction
- `src/app/shared/config/motion.config.ts` - canonical spatial-motion duration and cubic-bezier easing
- `src/app/shared/pipes/game-year.pipe.ts`
- `src/app/shared/utils/math.utils.ts`
- `src/app/shared/utils/confirm-lock.ts`
- `src/app/shared/utils/hex-grid.utils.ts`
- `src/app/shared/utils/mercury-isometric.utils.ts`
- `src/app/shared/utils/power-display.utils.ts` - generated-power unit scaling from GW through EW

## Common Pairings

- Models and JSON shape lookup: `docs/code-map/models-and-static-data.md`
- Feature-specific call sites: open corresponding domain map
