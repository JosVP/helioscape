# Orrery And Planet Panel Code Map

## Scope

Planet presentation, selection, orbit rendering, side-panel tabs, planet unlock cross-talk.

## Files

- `src/app/features/orrery/orrery.component.ts` - Three.js orrery shell, lifecycle, hover, click, active-view and browser-visibility RAF synchronization
- `src/app/features/orrery/orrery-animation-controller.ts` - RAF cadence and FPS cap controller
- `src/app/features/orrery/orrery-camera-controller.ts` - UI-safe overview/focus framing, cross-system carousel coordination, and settled-focus reporting
- `src/app/features/orrery/orrery-carousel-placement.ts` - whole-system planet-and-moon carousel placement
- `src/app/features/orrery/orrery-camera-math.ts` - full-viewport UI-safe-frame and camera viewport math
- `src/app/features/orrery/orrery-overview-camera.ts` - inner/outer overview camera position and target selection
- `src/app/features/orrery/orrery-focus.config.ts` - per-body focused camera distance multipliers
- `src/app/features/orrery/orrery-focus-frame.ts` - responsive focused-body NDC placement from camera config and UI-safe viewport
- `src/app/features/orrery/orrery-focus-visibility.ts` - shared eased opacity transitions, focused-view body fades, and orbit interaction hiding
- `src/app/features/orrery/orrery-atmosphere.builder.ts` - high-resolution CSS-style canvas atmosphere shadow plane builder
- `src/app/features/orrery/orrery-atmosphere-texture.ts` - authored inset/outset box-shadow layers and canvas rasterisation
- `src/app/features/orrery/orrery-atmosphere-frame.ts` - perspective-correct silhouette fitting, Sun-facing crescent placement, and bounded intensity
- `src/app/features/orrery/orrery-asteroid-belt.ts` - deterministic low-poly instanced asteroid belt with five shared SVG surface variants
- `src/app/features/orrery/orrery-asteroid-shaders.ts` - GPU orbital motion, axial spin, and Sun-facing asteroid lighting
- `src/app/features/orrery/orrery-disposal.ts` - Three.js material, texture, scene, and renderer disposal helpers
- `src/app/features/orrery/orrery-dom.ts` - canvas listener and observer setup helpers
- `src/app/features/orrery/orrery-frame.ts` - per-frame orbit, glow, layer, render, and focused-view orbit visibility updates
- `src/app/features/orrery/orrery-moons.ts` - data-driven moon meshes, live relocation parents, orbit tracks, and selectable hit areas
- `src/app/features/orrery/orrery-body-focus.ts` - shared planet/moon focus-radius resolution
- `src/app/features/orrery/orrery-moon-focus.ts` - fixed-angle moon-follow distance and parent visibility expansion
- `src/app/features/orrery/orrery-orbit-frame.ts` - deterministic fractional-game-year planet orbit positioning before camera tracking
- `src/app/features/orrery/orrery-interaction-controller.ts` - zone-safe hover, click, colonization drag gestures, pointer raycast, and event-bus interaction controller
- `src/app/features/orrery/orrery-planet-rotation-controller.ts` - transient colonization globe freeze, X/Y drag rotation, and eased automatic-orientation restore
- `src/app/features/orrery/orrery-colonization-markers.ts` - RAF snapshot adapter for distinct DOM markers and persistent focused-world surface visuals
- `src/app/features/orrery/orrery-colonization-surface-selection.ts` - pure stage/trait/projection selection and deterministic game-year visual values
- `src/app/features/orrery/orrery-colonization-surface-controller.ts` - shared focused-Mars/Venus surface footprint and selectable-only contour reconciliation plus resource inspection
- `src/app/features/orrery/orrery-colonization-surface.model.ts` - surface frame, palette, descriptor, owned-resource, and inspection contracts
- `src/app/features/orrery/orrery-colonization-surface-anchor.ts` - latitude/longitude tangent-plane placement and authored angular scaling
- `src/app/features/orrery/orrery-colonization-surface-builder.ts` - compact planar urban, field, transport, infrastructure, and night-light Three.js resources
- `src/app/features/orrery/orrery-colonization-contour-builder.ts` - depth-tested candidate and selected region contour resources
- `src/app/features/orrery/orrery-colonization-surface-disposal.ts` - controller-owned geometry/material subtree cleanup
- `src/app/features/orrery/orrery-colonization-surface.config.ts` - reusable four-stage visual density and surface geometry tuning
- `src/app/features/orrery/colonization-marker-layer.component.ts` - accessible surface and distinct cloud-city marker buttons with phase overlay rings over the existing orrery canvas
- `src/app/features/orrery/orrery-planet-materials.ts` - orrery facade for shared composited planet surfaces
- `src/app/features/orrery/orrery-planet-objects.builder.ts` - orbit ring, planet sphere, authored planetary rings, and hit-area builders
- `src/app/features/orrery/orrery-planets.ts` - planet object collection build/clear helpers
- `src/app/features/orrery/orrery-pointer.ts` - pointer raycast planet resolver
- `src/app/features/orrery/orrery-post-processing.ts` - optional pixelated post-processing setup/disposal
- `src/app/features/orrery/orrery-renderer.ts` - compact orrery frame render input adapter
- `src/app/features/orrery/orrery-render-adapter.ts` - component-to-frame renderer adapter, shipment snapshot bridge, and settled-focus output
- `src/app/features/orrery/orrery-runtime-state.ts` - runtime collection plus vector and shipment-layer factory helpers
- `src/app/features/orrery/orrery-shipments.ts` - pooled one-shot shipment dots, alpha-gradient trails, dynamic planet/moon/Sun endpoints, and continuous fractional progress
- `src/app/features/orrery/orrery-shipment-launch-position.ts` - Earth cargo origin placement on the Sun-facing Venus side or Sun-away Mars side of Earth
- `src/app/features/orrery/orrery-shipment-icons.ts` - SVG icon selection and browser-safe texture management for pooled shipment sprites
- `src/app/features/orrery/orrery-dyson-panel-flight.ts` - Mercury-to-Sun transfer arc and arrival fade for Dyson panel dots
- `src/app/features/orrery/orrery-dyson-swarm.ts` - protected-ecliptic horizontal Dyson point swarm, coverage-derived panel count, and pause-safe rotation
- `src/app/features/orrery/orrery-transit-trajectory.ts` - shared Hohmann-style curve, easing, and gradient-trail sampler used by every moving dot and moon
- `src/app/features/orrery/orrery-transit-sprite-rotation.ts` - rounded camera-space direction-to-sprite angle for upward-facing transit SVGs
- `src/app/features/orrery/orrery-transit-endpoints.ts` - shared moving planet/moon arrival-position predictor
- `src/app/features/orrery/orrery-shipment-curve.ts` - flat quadratic fallback and Sun-centred elliptical transfer/trail sampling
- `src/app/features/orrery/orrery-component.helpers.ts` - local orrery component defaults plus canvas/hover wiring helpers
- `src/app/features/orrery/orrery-scene.builder.ts` - backwards-compatible facade for focused orrery scene modules
- `src/app/features/orrery/orrery-scene-core.ts` - renderer, canvas-centred UI-safe camera projection, lights, and ecliptic grid builders
- `src/app/features/orrery/orrery-scene.config.ts` - per-view cameras plus canonical editable orbit periods, starting angles, radii, sizes, and shipment-orbit projection
- `src/app/features/orrery/orrery-assets.config.ts` - orrery asset paths, asteroid-belt tuning, and orbit-ring geometry
- `src/app/features/orrery/orrery-scene.types.ts` - scene object interfaces
- `src/app/features/orrery/orrery-shaders.ts` - GLSL shader strings for planet lighting, atmosphere glow, layers, and orbit rings
- `src/app/features/orrery/orrery-style-config.ts` - CSS-token backdrop, colonization surface palette, and visual-effect config readers
- `src/app/features/orrery/orrery-sun.builder.ts` - sun, Dyson shell, sun glow, and shine object builders
- `src/app/features/orrery/orrery-textures.ts` - shared canvas, SVG texture, and sun texture helpers
- `src/app/shared/rendering/planet-surface-material.ts` - one-sphere surface composition, phase-safe layers, per-planet honeycomb overlays, cloud UV motion, and pure rotation derivation
- `src/app/shared/rendering/planet-surface-shaders.ts` - single-pass surface, cloud, and night-light shader
- `src/app/shared/rendering/planet-rotation-clock.service.ts` - shared pause/speed-aware visual clock plus continuous per-planet axis/cloud rate integration for orrery and previews
- `src/app/shared/rendering/moon-geometry.ts` - spherical and deterministic irregular moon geometry with measured axis ratios
- `src/app/core/systems/planet-unlock.service.ts` - unlocks planets on year/tech/phase/Mercury zone or dev debug gate bypass
- `src/app/core/systems/inner-world-unlock.service.ts` - shared Mars/Venus unlock side effects
- `src/app/features/hud/planets-menu/planets-menu-rows.service.ts` - Pluto-free planet hierarchy; expands selected-parent moons, marks selected moon systems active, and supplies Mars/Venus Earth-route status
- `src/app/features/planet-panel/planet-panel.component.ts` - selected-body overlay; Mars/Venus Colonization mode plus dossier and moon tabs
- `src/app/features/planet-panel/colonization/colonization-panel.component.ts` - paired projections, Mars settlement selection, and settlement actions
- `src/app/features/planet-panel/colonization/earth-launch-status.component.ts` - compact Mars/Venus chemical departure countdown; hidden once Fusion Drives are ready
- `src/app/features/planet-panel/colonization/venus-cloud-city-panel.component.ts` - regionless Venus city founding, queue ETA, naming, development previews, altitude, identity, and per-city buoyancy decisions
- `src/app/features/planet-panel/colonization/venus-transition-panel.component.ts` - projected destination browsing, four-path requirements/costs/completion results, permanence warning, and final confirmation
- `src/app/features/planet-panel/colonization/colonization-display.ts` - shared population, stage, and complete resource-cost display helpers
- `src/app/features/planet-panel/colonization/colonization-debug-panel.component.ts` - development-only fast-play controls and adjacency inspection
- `public/assets/ai/vignettes/venus-*.png` - production cloud-city and four hybrid-transition scene vignettes
- `src/app/features/planet-panel/colonization/colonization-output.component.ts` - readable derived planet and selected-settlement Industry/Self-Sufficiency contribution breakdown
- `src/app/features/planet-panel/colonization/settlement-history.component.ts` - accessible settlement rename/tags and per-planet colonization timeline
- `src/app/features/planet-panel/colonization/colonization-projection-selector.component.ts` - compact data-ordered Current/future phase timeline
- `src/app/features/planet-panel/planet-panel.component.spec-helpers.ts` - shared focused panel test state and setup
- `src/app/features/planet-panel/telemetry/planet-telemetry.component.ts` - tab-filtered atmosphere, water, magnetic-field, and radiation callouts beside the focused planet
- `src/app/features/planet-panel/overview/overview.component.ts` - target-world habitability plus overview/terraforming statistics presentation
- `src/app/features/planet-panel/logistics/planet-logistics.component.ts` - per-planet orbital and surface infrastructure status
- `src/app/features/planet-panel/project/planet-project.component.ts` - active project status and terraforming modal trigger
- `src/app/features/planet-panel/radial-planet-label/radial-planet-label.component.ts` - reusable data-driven radial tick and planet label SVG
- `src/app/features/planet-panel/moon/moon-overview.component.ts` - moon dimensions, composition, live location, and facilities overview
- `src/app/features/planet-panel/research/research.component.ts` - research slot display inside panel
- `src/app/features/planet-panel/research/research-track-item.component.ts` - single research track row

## Shared Crossovers

- Terraforming tab files live in `docs/code-map/terraforming-and-bio.md`
- Research hub/system files live in `docs/code-map/research-and-culture.md`
- Core state and content lookups live in `docs/code-map/core-state-and-data.md`
