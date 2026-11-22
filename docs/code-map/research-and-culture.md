# Research And Culture Code Map

## Scope

Research progression, unlock rules, effects dispatch, arc findings, culture-event triggering/display, Kardashev milestones.

## Research UI

- `src/app/features/research-hub/research-hub.component.ts` - full-screen research host shell and event wiring
- `src/app/features/research-hub/research-hub-entries.ts` - pure research-node entry list builder
- `src/app/features/research-hub/research-hub-presenter.ts` - pure research hub map, status, prerequisite, and arc-panel view builders
- `src/app/features/research-hub/research-hub-details.presenter.ts` - selected-node details view-model builder
- `src/app/features/research-hub/research-arc-panel.presenter.ts` - pure research-arc progress view builder
- `src/app/features/research-hub/research-hub-feedback.service.ts` - component-scoped transient completion/reveal feedback state and timers
- `src/app/features/research-hub/research-hex-map/research-hex-map.component.ts` - selection-safe pannable map with live planet region rail, zoom, legend, and debug editor
- `src/app/features/research-hub/research-hex-map/research-layout-editor.ts` - debug node-drag state and `research-layout.json` export
- `src/app/features/research-hub/research-hex-map/research-map-geometry.ts` - pure live-node, line, bounds, region, and path geometry
- `src/app/features/research-hub/research-hex-tile/research-hex-tile.component.ts` - category-coloured icon hex and research status visuals
- `src/app/features/research-hub/research-node-details/research-node-details.component.ts` - selected research mission dossier and actions
- `src/app/features/research-hub/fork-choice-modal/fork-choice-modal.component.ts` - fork selection modal
- `src/app/features/research-hub/research-arc-progress-panel/research-arc-progress-panel.component.ts` - arc findings panel
- `src/app/shared/components/research-slot-strip/research-slot-strip.component.ts` - shared research slots in HUD/panel

## Research Systems

- `src/app/core/systems/research.service.ts` - slot-based research year tick and debug instant completion
- `src/app/core/systems/research.service.spec-helpers.ts` - ResearchService spec fakes and builders
- `src/app/core/systems/tech-tree.service.ts` - unlock and fork orchestration
- `src/app/core/systems/tech-effect.service.ts` - dispatches unlocked effects
- `src/app/core/systems/tech-unlock.rules.ts` - pure prerequisite evaluation
- `src/app/core/systems/research-arc.service.ts` - arc findings and culture-event requests
- `src/app/features/research-hub/research-hub-view.model.ts` - research hub view models

## Culture / Milestones

- `src/app/core/systems/culture-event.service.ts` - queue/display facade; queues the Venus launch window three game years after mass-driver commissioning
- `src/app/core/systems/culture-event.service*.spec.ts` - culture-event queue/display/trigger specs split by concern
- `src/app/core/systems/culture-event.service.spec-helpers.ts` - CultureEventService spec fakes and builders
- `src/app/core/systems/culture-event-trigger.service.ts` - year/Dyson/event-bus trigger matching
- `src/app/core/systems/culture-event-timing.ts` - shared normal and interrupted event spacing
- `src/app/core/systems/culture-event-timers.ts` - keyed delayed-callback replacement and injector-destroy cleanup
- `src/app/core/systems/culture-event-context.ts` - pure trigger-to-planet context resolver
- `src/app/features/culture-events/culture-event-card/culture-event-card.component.ts` - modal card logic, including the live three-component Europa redirection/impact cost quote and disabled commitment action
- `src/app/features/culture-events/culture-event-card/culture-event-card-editing.spec.ts` - culture shortcuts preserve genuine text-field editing and respect already-consumed game input
- `src/app/features/culture-events/culture-event-card/_culture-card-shell.scss` - modal card overlay, shell, and portrait styles
- `src/app/features/culture-events/culture-event-card/_culture-card-content.scss` - modal card content and narrator styles
- `src/app/features/culture-events/culture-event-card/_culture-card-actions.scss` - modal card action button and tag styles
- `src/app/features/culture-events/culture-event-toast/culture-event-toast.component.ts` - toast display
- `src/app/features/culture-events/culture-event-bell/culture-event-bell.component.ts` - HUD bell
- `src/app/core/systems/kardashev.service.ts` - yearly level recompute and milestone checks, including 100k Established-colony population gate

## Primary Data / Models

- `public/data/research-tracks.json` - includes Fusion Drives as the authored fusion-transport unlock plus separate Venus terrestrial descent and marine-habitat capabilities
- `public/data/research-layout.json`
- `public/data/research-arcs.json`
- `public/data/culture-events.json`
- `public/data/culture-events/colonization-mars.json` and `colonization-venus.json` - scripted one-shot settlement-history culture moments
- `public/assets/ai/portraits/ce-{mars,venus}-*.png` - dedicated production portraits for settlement-history moments
- `public/data/kardashev-milestones.json`
- `src/app/core/models/research-track.model.ts`
- `src/app/core/models/tech-tree.model.ts`
- `src/app/core/models/research-layout.model.ts`
- `src/app/core/models/research-slot-view.model.ts`
- `src/app/core/models/culture-event.model.ts`

## Common Pairings

- Tech effects often touch: `docs/code-map/terraforming-and-bio.md`, `docs/code-map/mercury.md`
- Root state, catalogs, save: `docs/code-map/core-state-and-data.md`
