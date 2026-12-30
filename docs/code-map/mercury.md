# Mercury Code Map

## Scope

Mercury RTS view, grid render, placement rules, build queue, upgrades, launch throughput, sidebar UI.

## UI

- `src/app/features/mercury/mercury.component.ts` - Mercury view host
- `src/app/features/mercury/mercury-canvas-style-config.ts` - typed global accent-token snapshot shared by grid and minimap canvases
- `src/app/features/mercury/mercury-onboarding-modal/` - data-driven starting-build onboarding dialog
- `src/app/features/mercury/mercury-grid/mercury-grid.component.ts` - isometric canvas shell, lifecycle, and hover state
- `src/app/features/mercury/mercury-grid/mercury-grid.config.ts` - grid constants, viewport bounds, labels, render config
- `src/app/features/mercury/mercury-grid/mercury-grid-camera.ts` - pan clamping, edge scroll, centering, viewport math
- `src/app/features/mercury/mercury-grid/mercury-grid-canvas.ts` - canvas listener, resize, and size-sync helpers
- `src/app/features/mercury/mercury-grid/mercury-grid-lifecycle.ts` - grid canvas setup and teardown helpers
- `src/app/features/mercury/mercury-grid/mercury-grid-input.ts` - screen-to-tile and keyboard action helpers
- `src/app/features/mercury/mercury-grid/mercury-grid-input-controller.ts` - pointer, keyboard, debug toggle, and selection input controller
- `src/app/features/mercury/mercury-grid/mercury-grid-hover-state.ts` - hover tile, mining tooltip, and pointer position state
- `src/app/features/mercury/mercury-grid/mercury-grid-viewport.ts` - pan, edge-scroll, viewport-rect, and jump-to-tile state
- `src/app/features/mercury/mercury-grid/mercury-grid-runtime.ts` - RAF, resize observer, and canvas cleanup runtime
- `src/app/features/mercury/mercury-grid/mercury-grid-visible-tiles.ts` - depth-ordered viewport tile traversal and per-frame occupied-tile indices
- `src/app/features/mercury/mercury-grid/mercury-grid-data.service.ts` - tile terrain, slot/mining caches, footprint and occupancy lookup
- `src/app/features/mercury/mercury-grid/mercury-grid-builder.service.ts` - debug terrain painting, live tile overrides, reset, and full map JSON export
- `src/app/features/mercury/mercury-grid/mercury-building-sprites.ts` - footprint-sized front-view spritesheet registration using per-cell alpha bounds
- `src/app/features/mercury/mercury-grid/mercury-building-sprite-offsets.config.ts` - per-building pixel alignment offsets from tile footprints
- `src/app/features/mercury/mercury-grid/mercury-grid-draw-tiles.ts` - grid overlay, depth-sorted building sprite, and construction-progress drawing
- `src/app/features/mercury/mercury-grid/mercury-grid-draw-effects.ts` - full-grid 2:1 surface scaling, conveyor, miner, launch, and debug draw helpers
- `src/app/features/mercury/mercury-grid/mercury-grid-draw-placement.ts` - translucent building placement preview and per-footprint-cell validity overlays
- `src/app/features/mercury/mercury-grid/mercury-grid-draw-holograms.ts` - resource-field holograms showing each crater's required refinery
- `src/app/features/mercury/mercury-grid/mercury-grid-render.ts` - frame-level canvas draw orchestration
- `src/app/features/mercury/mercury-grid/mercury-grid-frame-adapter.ts` - component signal snapshot to frame-render params
- `src/app/features/mercury/mercury-grid/mercury-grid-frame-controller.ts` - edge-scroll, viewport-rect sync, and per-frame render handoff
- `src/app/features/mercury/mercury-grid/mercury-grid-interaction.service.ts` - hover info and placement-or-selection flow
- `src/app/features/mercury/mercury-grid/mercury-grid-placement-controller.ts` - placement result announcements, flash tracking, and tile-click events
- `src/app/features/mercury/mercury-grid/mercury-grid-presenter.ts` - coordinate, terrain, slot, and announcement labels
- `src/app/features/mercury/mercury-hud/sidebar/sidebar.component.ts` - tab shell with merged Build palette and idle-miner status
- `src/app/features/mercury/mercury-hud/sidebar/sidebar.component.spec.ts` - JSON-order build-palette coverage
- `src/app/features/mercury/mercury-hud/sidebar/mercury-sidebar-logic.service.ts` - queueability, upgrade, icon-path, and tooltip logic; capped buildings stay visible with count/reason feedback and cannot remain selected
- `src/app/features/mercury/mercury-hud/sidebar/sidebar-*-tab.component.ts` - space/upgrades sidebar tab panels; Space tab persists a blank-by-default destination and filters components by authored requirements
- `src/app/features/mercury/mercury-hud/sidebar/sidebar-reservations.component.ts` - resource reservation inputs
- `src/app/features/mercury/mercury-hud/building-info/building-info.component.ts` - selected building details, refinery miner assignment, and per-building permanent overdrive purchase controls
- `src/app/features/mercury/mercury-hud/queue-bar/queue-bar.component.ts` - surface/fabrication queues plus separate Dyson factory output, launch capacity/rate, utilization, backlog, construction-priority feedback, and waiting-order controls; normal multi-package orders cancel as one exact-cost refund only before any package starts, while special projects remain non-cancellable
- `src/app/features/mercury/mercury-hud/zone-select/zone-select.component.ts` - zone picker; synchronizes elapsed simulation before selecting/unlocking a starting zone and refuses selection at a phase-choice pause
- `src/app/features/mercury/mercury-hud/zone-select/zone-select.component.spec.ts` - verifies starting-zone selection crosses the simulation command boundary first
- `src/app/features/mercury/mercury-hud/ore-tooltip/ore-tooltip.component.ts` - ore hover tooltip
- `src/app/features/mercury/mercury-hud/minimap/minimap.component.ts` - minimap canvas lifecycle and pointer events
- `src/app/features/mercury/mercury-hud/minimap/minimap-renderer.ts` - minimap canvas render orchestration and hit projection
- `src/app/features/mercury/mercury-hud/minimap/minimap-terrain.ts` - minimap terrain raster, color, and slot tint helpers
- `src/app/features/mercury/mercury-hud/test-queue-panel/test-queue-panel.component.ts` - debug queue panel

## Systems

- `src/app/core/models/mercury-payment.ts` - global Molecular Fabrication payment calculation, without an order allowlist; protects original `paidCost` and combines grouped/protection charges before one resource ceiling.
- `src/app/core/services/game-state/mercury-queue-state.facade.ts` - validates building/component invoice equality against current catalogue/research; `commitMercuryComponentOrder()` atomically pays and enqueues normal work. Explicit free-placement commands use the cost-bypass argument.
- `public/data/mercury-upgrades.json` - `molecularFabrication.mercuryMinedResourceCostMultiplier`; `DataService.getMolecularFabricationCostMultiplier()` exposes the validated global charge coefficient. No output bonus in this contract.

- `src/app/core/systems/mercury-build.service.ts` - build/placement/queue/miner command facade, including synchronized order move/cancel actions, and Mercury annual owner; aborts input commands when chronology catches up to phase-choice, delegates timed work to explicit-year processor with origin-first arrival reconciliation
- `src/app/core/systems/mercury-build-order.reducer.ts` - groups contiguous project packages for waiting-order movement while keeping the active head fixed; separately groups normal orders and prepares exact whole-order refunds only before work starts
- `src/app/core/services/game-state/mercury-queue-state.facade.ts` - root-owned placement debit, exact pre-work refunds for standalone entries/buildings and complete normal orders, and grouped order movement
- `src/app/core/services/game-state/mercury-order-save-roundtrip.integration.spec.ts` - exact-cost and irreversible-start marker reset/hydration coverage for normal multi-package orders
- `src/app/core/systems/mercury-build-year-processor.service.ts` - `processMonth(Y, month)`, `processYear(Y)` and `reconcileArrivals(Y, month)`; month-dated arrivals, surface construction, one fabrication head, Terminator repair/upgrade project work, and annual unprorated resource credit; retired work precedes notifications
- `src/app/core/systems/mercury-build-timeline.ts` - `mercuryBuildTimelineEffect()` reconciles captured/load origin before retained forward ticks, never final-year arrivals before earlier work; transient cursor only, automatic effect cleanup, no coordinator activation
- `src/app/core/systems/mercury-build-year*.spec.ts` / `mercury-build-timeline.spec.ts` - fixed-input Mercury-local yearly/coalesced dates, cloud, Terminator and research-outpost fabrication/delivery save lifecycle, zero-transit and callback replacement/reentry regressions
- `src/app/core/systems/logistics.service.ts` - per-planet logistics view over delivered Mercury infrastructure flags
- `src/app/core/systems/mercury-logistics-catalog.service.ts` - live eligible destination/component derivation from destination, terraforming, and bio requirements; excludes consumed Europa while retaining native Ganymede/Callisto export destinations
- `src/app/core/systems/mercury-build.service*.spec.ts` - Mercury build queue/placement specs split by concern
- `src/app/core/systems/mercury-placement.service.ts` - validates authored research, footprint, terrain, occupancy, cost and instance caps; cost bypass does not bypass research or caps; refinery sites may lie under any footprint tile
- `src/app/core/systems/mercury-refinery.service.ts` - footprint-aware refinery site resolution for included-miner commissioning and manual miner assignment; delegated by MercuryBuildService
- `src/app/core/systems/mercury-launch.service.ts` - launch pad count and shipping throughput
- `src/app/core/systems/mercury-upgrade.service.ts` - one-time upgrade purchases; synchronizes time and passes the quoted Overdrive tier to root confirmation
- `src/app/core/systems/mercury-overdrive-purchase.ts` - pure per-building eligibility; completed Overdrive research opens Tier 1, saved 50% coverage opens Tier 2 on buildings with Tier 1 installed
- `src/app/core/services/game-state/mercury-overdrive-state.facade.ts` - shared building-info and confirmation evaluation, atomic debit, permanent tier update, and ledger entry
- `src/app/features/mercury/mercury-hud/building-info/building-info.component.spec.ts` - per-building overdrive purchase states and blockers
- `src/app/features/mercury/mercury-hud/sidebar/sidebar-upgrades-tab.component.spec.ts` - confirms global overdrive selection is absent
- `src/app/core/systems/mercury-starting-build.service.ts` - tutorial placement flow and final mass-driver objective screen
- `src/app/core/systems/dyson.service.ts` - factory production, mass-driver capacity/backlog, construction pauses, funded panel output, swarm power, tiers, and milestones; production debits only resources above saved replenishment targets through the root annual reducer
- `src/app/core/services/game-state/dyson-state.facade.ts` / `dyson-annual-funding.reducer.ts` - atomic yearly panel-material debit, output, backlog, and all-target reserve protection
- `src/app/core/systems/dyson.config.ts` - physical swarm geometry, panel efficiency/energy, CME, upgrade, and milestone tuning
- `src/app/core/systems/dyson-coverage.service.ts` - reversible task allocations, editable saved replenishment targets, and coverage-growth projections
- `src/app/features/hud/dyson-coverage/dyson-coverage.component.ts` - Dyson ledger display and validated whole-unit Mercury target controls

## Primary Data / Models

- `public/data/mercury-map.json`
- `public/data/mercury-buildings.json` - ordered building/unit definitions and costs; array order drives sidebar order
- `public/data/mercury-components.json` - destination components, including laser-power relay/receiver hardware, Ice Extraction Complex, Europa redirection, Venus cloud-settlement modules, and project-only Terminator repair/upgrade packages
- `public/data/mercury-destinations.json` - ordered destination labels, transit times, and direct requirements such as Earth's laser-power gate
- `public/data/mercury-upgrades.json` / `src/app/core/models/mercury-upgrades.model.ts` - per-building prices and output multipliers; only Tier 2 carries a coverage milestone
- `public/data/mercury-onboarding.json`
- `public/data/resources.json`
- `src/app/core/models/mercury-state.model.ts` - exact paid queue costs plus optional `orderId`/irreversible `orderStarted` identity for normal multi-package cancellation; special projects keep separate project contracts
- `src/app/core/models/mercury-data.model.ts`
- `src/app/core/models/mercury-placement.model.ts`
- `src/app/core/models/mercury-work-progress.ts` - fractional work advancement and calendar-month progress/ETA calculations at current fabrication speed
- `src/app/shared/utils/mercury-isometric.utils.ts`
- `src/app/shared/utils/mercury-terrain.utils.ts` - diagonal terminator and crater-field terrain lookup
- `src/app/shared/utils/mercury-building-slot.utils.ts` - shared refinery-footprint site lookup and instance-cap check; site lookup also feeds Mercury resource rates, adjacent-slot unlocks, and building-info selection without changing saved building origins

## Common Pairings

- Root state and data catalogs: `docs/code-map/core-state-and-data.md`
- Planet unlock side effects: `docs/code-map/orrery-and-planet-panel.md`
