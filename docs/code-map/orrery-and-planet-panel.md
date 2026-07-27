# Orrery And Planet Panel Code Map

## Scope

Planet presentation, selection, orbit rendering, side-panel tabs, planet unlock cross-talk.

## Files

- `src/app/features/orrery/orrery.component.ts` - Three.js orrery shell, lifecycle, hover, click
- `src/app/features/orrery/orrery-animation-controller.ts` - RAF cadence and FPS cap controller
- `src/app/features/orrery/orrery-camera-controller.ts` - one-second selected-planet focus and overview-return camera transitions
- `src/app/features/orrery/orrery-atmosphere.builder.ts` - atmosphere glow sprite builder
- `src/app/features/orrery/orrery-atmosphere-frame.ts` - atmosphere glow per-frame projection and intensity helper
- `src/app/features/orrery/orrery-disposal.ts` - Three.js material, texture, scene, and renderer disposal helpers
- `src/app/features/orrery/orrery-dom.ts` - canvas listener and observer setup helpers
- `src/app/features/orrery/orrery-frame.ts` - per-frame orbit, glow, layer, render, and focused-view orbit visibility updates
- `src/app/features/orrery/orrery-interaction-controller.ts` - hover, click, pointer raycast, and event-bus interaction controller
- `src/app/features/orrery/orrery-planet-materials.ts` - planet surface and layer shader material builders
- `src/app/features/orrery/orrery-planet-objects.builder.ts` - orbit ring, planet mesh, layer mesh, and hit-area builders
- `src/app/features/orrery/orrery-planets.ts` - planet object collection build/clear helpers
- `src/app/features/orrery/orrery-pointer.ts` - pointer raycast planet resolver
- `src/app/features/orrery/orrery-post-processing.ts` - optional pixelated post-processing setup/disposal
- `src/app/features/orrery/orrery-renderer.ts` - compact orrery frame render input adapter
- `src/app/features/orrery/orrery-render-adapter.ts` - component-to-frame renderer adapter
- `src/app/features/orrery/orrery-runtime-state.ts` - runtime collection and vector factory helpers
- `src/app/features/orrery/orrery-scene.builder.ts` - backwards-compatible facade for focused orrery scene modules
- `src/app/features/orrery/orrery-scene-core.ts` - renderer, camera, lights, and ecliptic grid builders
- `src/app/features/orrery/orrery-scene.config.ts` - orbit radii, sizes, speeds
- `src/app/features/orrery/orrery-scene.types.ts` - scene object interfaces
- `src/app/features/orrery/orrery-shaders.ts` - GLSL shader strings for planet lighting, layers, and orbit rings
- `src/app/features/orrery/orrery-style-config.ts` - CSS-token visual config readers
- `src/app/features/orrery/orrery-sun.builder.ts` - sun, Dyson shell, sun glow, and shine object builders
- `src/app/features/orrery/orrery-textures.ts` - canvas texture, SVG texture, glow texture, and sun-shine texture helpers
- `src/app/core/systems/planet-unlock.service.ts` - unlocks planets on year/tech/phase/Mercury zone or dev debug gate bypass
- `src/app/core/systems/inner-world-unlock.service.ts` - shared Mars/Venus unlock side effects
- `src/app/features/planet-panel/planet-panel.component.ts` - selected-planet overlay host, dossier framing, and initial-load animation
- `src/app/features/planet-panel/telemetry/planet-telemetry.component.ts` - live atmosphere, water, magnetic-field, and radiation callouts beside the focused planet
- `src/app/features/planet-panel/overview/overview.component.ts` - dossier stages, habitability, statistics, and active-project presentation
- `src/app/features/planet-panel/moon/moon-overview.component.ts` - Moon facilities tab
- `src/app/features/planet-panel/research/research.component.ts` - research slot display inside panel
- `src/app/features/planet-panel/research/research-track-item.component.ts` - single research track row

## Shared Crossovers

- Terraforming tab files live in `docs/code-map/terraforming-and-bio.md`
- Research hub/system files live in `docs/code-map/research-and-culture.md`
- Core state and content lookups live in `docs/code-map/core-state-and-data.md`
