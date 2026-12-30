# Research And Culture Code Map

## Scope

Research progression, unlock rules, effects dispatch, arc findings, culture-event triggering/display, Kardashev milestones.

## Design Discussion

- [Research proposal](../Research/research-tree-and-gameplay-proposal.md) - proposed catalogue, not implementation authorization.
- [Additional gameplay changes](../Research/additional-changes.md) - later approved design corrections, including separate hardening, fusion dispatch and cargo-specific recurring supply visuals; not live behavior.
- [Planning handoff](../Research/planning-handoff.md) - source entry points, approved scope and unresolved balance/project boundaries for the next planning chat.

## Research UI

- `src/app/features/research-hub/research-hub.component.ts` - full-screen research host shell and event wiring
- `src/app/features/research-hub/research-hub-entries.ts` - pure research-node entry list builder
- `src/app/features/research-hub/research-hub-presenter.ts` - pure map placement, node progress and status views
- `src/app/features/research-hub/research-hub-details.presenter.ts` - selected-node dossier with live gate checks, authored outcome/tier labels and linked projects
- `src/app/features/research-hub/research-map-links.ts` - derives real knowledge, either-or, launch/world and informational links; selects direct neighbours
- `src/app/features/research-hub/research-arc-panel.presenter.ts` - merges saved findings with automatic world dates; finite progress and non-completing ongoing records
- `src/app/features/research-hub/research-outpost-roster.presenter.ts` - commissioned outposts only, persisted finding/commissioning dates and catalog POC notices
- `src/app/features/research-hub/research-science-records.component.ts` - read-only Science records inspector view; no research-slot use or selection-driven camera movement
- `src/app/features/research-hub/research-hub-feedback.service.ts` - component-scoped transient completion/reveal feedback, fresh gate transitions, and timeline reset
- `src/app/features/research-hub/research-hex-map/research-hex-map.component.ts` - science-cluster jump, overview, link highlighting and manual panning; selection keeps the camera still, with explicit selected-node centering via the zoom label
- `src/app/features/research-hub/research-hex-map/research-map-camera.ts` - cluster framing and center-preserving zoom and resize
- `src/app/features/research-hub/research-hex-map/research-layout-editor.ts` - Settings-scale-aware debug dragging and `research-layout.json` export
- `src/app/features/research-hub/research-hex-map/research-map-geometry.ts` - pure cluster/band geometry, framing bounds, edge paths and pointer scaling
- `src/app/features/research-hub/research-hex-tile/research-hex-tile.component.ts` - category-coloured icon hex and research status visuals
- `src/app/features/research-hub/research-node-details/research-node-details.component.ts` - selected research mission dossier and actions
- `src/app/features/research-hub/fork-choice-modal/fork-choice-modal.component.ts` - fork selection modal
- `src/app/features/research-hub/research-arc-progress-panel/research-arc-progress-panel.component.ts` - arc findings panel
- `src/app/shared/components/research-slot-strip/research-slot-strip.component.ts` - shared one-slot progress display and focus link

## Research Systems

- [mercury-opening.model.ts](../../src/app/core/models/mercury-opening.model.ts) / [planet-unlock.service.ts](../../src/app/core/systems/planet-unlock.service.ts) - saved Mercury launch predicate and shared shell/hub confirmation; emits departure after commitment, retains arrival and setup flow
- `src/app/core/systems/research.service.ts` - one timed project after launch, including collaborative work and debug instant research; passes the first due year through to tech effects
- `src/app/core/systems/research.service.spec-helpers.ts` - ResearchService spec fakes and builders
- `src/app/core/systems/tech-tree.service.ts` - unlock and exact fork orchestration; `getResearchGateChecks()` shares reasons with Hub details, `getWorldMilestoneYear()` exposes achieved dates
- `src/app/core/systems/tech-effect.service.ts` - dispatches unlocked effects with their processing year
- `src/app/core/systems/tech-unlock.rules.ts` - pure gate evaluation: Mercury commitment, mandatory and any-of knowledge, world facts, and authored live Dyson coverage thresholds
- [research-world-facts.ts](../../src/app/core/services/game-state/research-world-facts.ts) - reads actual Mars water/bio completion dates, the paid Venus carbonate start, and durable failure/era facts; writes no research progress
- `src/app/core/systems/research-arc.service.ts` - reconciles completed timed research at its recorded due year; persists one-shot findings and culture requests before broadcasting
- `src/app/core/services/game-state/outpost-life-findings.ts` - translates authored moon-life and Mars fossil events into Hunt for Life findings
- `src/app/features/research-hub/research-hub-view.model.ts` - research hub view models

## Culture / Milestones

- [culture-event.service.ts](../../src/app/core/systems/culture-event.service.ts) - live occurrence queue/display facade; readonly `currentOccurrence`, `currentAction`, `currentEvent`; `queueOccurrence(request)`, `showEvent(occurrenceId)`, `applyChoice(choice, expected)` / `closeCurrentEvent(expected)` require occurrence+timeline action identity; consumes before guarded effects/feedback
- `src/app/core/systems/culture-event.service*.spec.ts` - culture-event queue/display/trigger specs split by concern
- `src/app/core/systems/culture-event-references.spec.ts` - loaded research, terraforming, milestone, bio and culture-event reference integrity
- `src/app/core/systems/culture-event.service.spec-helpers.ts` - CultureEventService spec fakes and builders
- `src/app/core/systems/culture-event-trigger.service.ts` - year/Dyson/event-bus matching and typed occurrence requests; revision guards stop stale trigger batches/delayed callbacks
- `src/app/core/systems/culture-event-queue-request.ts` - validates supplied occurrence years and queues without replacing due dates with display dates
- `src/app/core/systems/culture-event-timing.ts` - shared normal and interrupted event spacing
- `src/app/core/systems/culture-event-timers.ts` - keyed GameLoop-owned real-time tasks, cancellation on replacement/destroy and synchronous revision guard; no separate culture timer
- `src/app/core/systems/culture-event-context.ts` - typed context resolver and fresh frozen occurrence rendering; settlement and live quote interpolation never mutates authored templates
- [culture-event-actions.ts](../../src/app/core/systems/culture-event-actions.ts) - timeline/display-guarded actions, including authoritative Mercury propulsion quotes, Venus choice/reveal actions, and occurrence-context authored TechEffect dispatch via `TechTreeService`
- [culture-venus-window.ts](../../src/app/core/systems/culture-venus-window.ts) - existing three-game-year mass-driver/Venus launch-window trigger split from display facade
- [culture-event-occurrences.spec.ts](../../src/app/core/systems/culture-event-occurrences.spec.ts), [culture-event-live-lifecycle.spec.ts](../../src/app/core/systems/culture-event-live-lifecycle.spec.ts), [culture-event-reviewer-regressions.spec.ts](../../src/app/core/systems/culture-event-reviewer-regressions.spec.ts), [culture-event-timeline.spec.ts](../../src/app/core/systems/culture-event-timeline.spec.ts), [culture-event-templates.spec.ts](../../src/app/core/systems/culture-event-templates.spec.ts) - shared-template occurrences, absent subscriber durability, stale actions/batches, callback hydrate/reentry/audio, bell/interruption identity and immutable catalog regressions
- `src/app/features/culture-events/culture-event-card/culture-event-card.component.ts` - modal card logic, including the live three-component Europa redirection/impact cost quote and disabled commitment action
- `src/app/features/culture-events/culture-event-card/culture-event-card-editing.spec.ts` - culture shortcuts preserve genuine text-field editing and respect already-consumed game input
- `src/app/features/culture-events/culture-event-card/_culture-card-shell.scss` - modal card overlay, shell, and portrait styles
- `src/app/features/culture-events/culture-event-card/_culture-card-content.scss` - modal card content and narrator styles
- `src/app/features/culture-events/culture-event-card/_culture-card-actions.scss` - modal card action button and tag styles
- `src/app/features/culture-events/culture-event-toast/culture-event-toast.component.ts` - toast display
- `src/app/features/culture-events/culture-event-bell/culture-event-bell.component.ts` - occurrence-keyed HUD bell with contextual titles; only resolved history enters read list, no duplicate unresolved item
- [colonization-milestone.service.ts](../../src/app/core/systems/colonization-milestone.service.ts) - read-only civilization checklist and canonical path/bio terraforming completion; Venus profile follows completed Europa impact or operational mirrors, with no local Minerals condition for unmirrored unspun Venus
- [colonization-highly-developed.ts](../../src/app/core/systems/colonization/colonization-highly-developed.ts) - prepared per-ordinary-settlement one-shot celebration proposals, not globally template-deduplicated
- `src/app/core/systems/kardashev.service.ts` - yearly First Era check reads durable Mars/Venus civilization and canonical terraforming-completion achievements plus Dyson >=50%; phase/population labels and Earth do not satisfy it

## Primary Data / Models

- `public/data/research-tracks.json` - opening action, timed studies, and automatic milestones; Overdrive opens at 20% live coverage; Fusion Science gates paid reactor/outposts/drives; Dense Living, Atomic Sorting, Circular Earth, Molecular Fabrication and Food Synthesis have working payoffs and authored Earth outcomes
- `public/data/research-layout.json` - five science clusters, three tier bands, positions and dossier categories; validated by `src/app/core/services/data/research-layout.validation.ts`
- `public/data/research-arcs.json` - Deep Ocean's real Hadal survey, independent Hunt for Life, and Understanding the Universe's outpost-only ongoing roster; no Fusion-only lens finding
- `public/data/culture-events.json` - Fusion Science completion and the two Automated Food Systems choice events; The First Ocean follows Mars water-phase completion
- `public/data/culture-events/colonization-mars.json` and `colonization-venus.json` - history plus independent civilization, terraforming-complete and reusable Highly Developed templates; annual milestone awards use authoritative Mars/Venus state, with Venus physical spin from completed Europa impact and mirrors
- `public/assets/ai/portraits/ce-{mars,venus}-*.png` - dedicated production portraits for settlement-history moments
- `public/data/kardashev-milestones.json`
- `src/app/core/models/research-track.model.ts` - `EarthResearchOutcome` is presentation metadata, not a second saved completion flag
- `public/data/ai/colonization/outposts/*.json` - fixed 100 staff, first authored finding at commissioning +60, explicit later findings; retain POC provenance
- `src/app/core/models/tech-tree.model.ts`
- `src/app/core/models/research-layout.model.ts`
- `src/app/core/models/research-slot-view.model.ts`
- `src/app/core/models/culture-event.model.ts`

## Common Pairings

- Tech effects often touch: `docs/code-map/terraforming-and-bio.md`, `docs/code-map/mercury.md`
- Root state, catalogs, save: `docs/code-map/core-state-and-data.md`
