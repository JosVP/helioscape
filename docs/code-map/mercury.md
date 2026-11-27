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
- `src/app/features/mercury/mercury-hud/building-info/building-info.component.ts` - selected building details and refinery miner assignment controls
- `src/app/features/mercury/mercury-hud/queue-bar/queue-bar.component.ts` - surface/fabrication queues plus separate Dyson factory output, launch capacity/rate, utilization, backlog, and construction-priority feedback; component progress is fabrication-only (including preset-scaled Venus durations), and icons resolve authored catalog paths
- `src/app/features/mercury/mercury-hud/zone-select/zone-select.component.ts` - zone picker
- `src/app/features/mercury/mercury-hud/ore-tooltip/ore-tooltip.component.ts` - ore hover tooltip
- `src/app/features/mercury/mercury-hud/minimap/minimap.component.ts` - minimap canvas lifecycle and pointer events
- `src/app/features/mercury/mercury-hud/minimap/minimap-renderer.ts` - minimap canvas render orchestration and hit projection
- `src/app/features/mercury/mercury-hud/minimap/minimap-terrain.ts` - minimap terrain raster, color, and slot tint helpers
- `src/app/features/mercury/mercury-hud/test-queue-panel/test-queue-panel.component.ts` - debug queue panel

## Systems

- `src/app/core/systems/mercury-build.service.ts` - build/placement/queue/miner command facade and Mercury annual owner; delegates timed work to explicit-year processor with origin-first arrival reconciliation
- `src/app/core/systems/mercury-build-year-processor.service.ts` - `processYear(Y)` / `reconcileArrivals(Y)`; due arrivals, commissioning/miners, resource credit and one prepaid head; dates use Y, retired work precedes notifications, reentry/revision guards stop duplicate or old-campaign work
- `src/app/core/systems/mercury-build-timeline.ts` - `mercuryBuildTimelineEffect()` reconciles captured/load origin before retained forward ticks, never final-year arrivals before earlier work; transient cursor only, automatic effect cleanup, no coordinator activation
- `src/app/core/systems/mercury-build-year*.spec.ts` / `mercury-build-timeline.spec.ts` - fixed-input Mercury-local yearly/coalesced dates, cloud/save lifecycle, zero-transit and callback replacement/reentry regressions
- `src/app/core/systems/logistics.service.ts` - per-planet logistics view over delivered Mercury infrastructure flags
- `src/app/core/systems/mercury-logistics-catalog.service.ts` - live eligible destination/component derivation from destination, terraforming, and bio requirements; excludes consumed Europa while retaining native Ganymede/Callisto export destinations
- `src/app/core/systems/mercury-build.service*.spec.ts` - Mercury build queue/placement specs split by concern
- `src/app/core/systems/mercury-placement.service.ts` - footprint, terrain, occupancy, cost, and authoritative instance-cap validation (construction counts; cost bypass does not bypass caps); refinery sites may lie under any footprint tile
- `src/app/core/systems/mercury-refinery.service.ts` - footprint-aware refinery site resolution for included-miner commissioning and manual miner assignment; delegated by MercuryBuildService
- `src/app/core/systems/mercury-launch.service.ts` - launch pad count and shipping throughput
- `src/app/core/systems/mercury-upgrade.service.ts` - one-time upgrade purchases and overdrive selection; no annual resource upkeep or shortage-driven auto-disable
- `src/app/features/mercury/mercury-hud/sidebar/sidebar-upgrades-tab.component.spec.ts` - authored overdrive labels without recurring-penalty presentation
- `src/app/core/systems/mercury-starting-build.service.ts` - tutorial placement flow and final mass-driver objective screen
- `src/app/core/systems/dyson.service.ts` - factory production, mass-driver capacity/backlog, construction pauses, swarm power, tiers, and milestones; production and CME rolls use timeline-rebased forward ticks only
- `src/app/core/systems/dyson.config.ts` - physical swarm geometry, panel efficiency/energy, CME, upgrade, and milestone tuning
- `src/app/core/systems/dyson-coverage.service.ts` - reversible task allocations and coverage-growth projections

## Primary Data / Models

- `public/data/mercury-map.json`
- `public/data/mercury-buildings.json` - ordered building/unit definitions and costs; array order drives sidebar order
- `public/data/mercury-components.json` - destination components, including laser-power relay/receiver hardware, Ice Extraction Complex, Europa redirection, and Venus cloud-settlement modules
- `public/data/mercury-destinations.json` - ordered destination labels, transit times, and direct requirements such as Earth's laser-power gate
- `public/data/mercury-upgrades.json`
- `public/data/mercury-onboarding.json`
- `public/data/resources.json`
- `src/app/core/models/mercury-state.model.ts`
- `src/app/core/models/mercury-data.model.ts`
- `src/app/core/models/mercury-placement.model.ts`
- `src/app/shared/utils/mercury-isometric.utils.ts`
- `src/app/shared/utils/mercury-terrain.utils.ts` - diagonal terminator and crater-field terrain lookup
- `src/app/shared/utils/mercury-building-slot.utils.ts` - shared refinery-footprint site lookup and instance-cap check; site lookup also feeds Mercury resource rates, adjacent-slot unlocks, and building-info selection without changing saved building origins

## Common Pairings

- Root state and data catalogs: `docs/code-map/core-state-and-data.md`
- Planet unlock side effects: `docs/code-map/orrery-and-planet-panel.md`
