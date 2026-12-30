# Plan 01 — Opening action and one research slot

**Depends on:** nothing beyond baseline. **Exit:** a fresh campaign stays still until the
Mercury launch is confirmed; one timed project can advance at once, including collaborative
research. Keep existing catalogue outcomes in this plan. Remove old ID/effect content in Plan 02.

**Planning assumption:** preserve pause/switch/resume and its saved progress. A paused project
does not advance; resuming requires the same single slot. Collaboration is narrative, not a
second scheduler. Carry this assumption explicitly into implementation review.

**Status:** implemented. Browser checks covered both launch controls, a stopped opening year,
and pause/switch/resume with retained progress. Automated checks cover saved clock position,
normal Mercury arrival, debug gating and rejection of invalid research saves.

## 01A — Campaign opening

- [GameSessionService](../../../../src/app/core/systems/game-session.service.ts) starts the loop
  as soon as gameplay is ready today. Separate ready-to-render from clock-started. Derive the
  launch gate from saved Mercury mission commitment (in transit or arrived after a real launch),
  not a second flag, elapsed time, title routing or debug's ability to expose Mercury. Preserve
  named pause owners, autosave error behavior and cleanup. An unlaunched save reloads stopped;
  a valid launched save resumes its current clock state.
- [PlanetUnlockService](../../../../src/app/core/systems/planet-unlock.service.ts) and
  [planet-unlock reducer](../../../../src/app/core/services/game-state/planet-unlock.reducer.ts):
  move launch from `completedTechs`-driven observation to one guarded player command over
  `planetUnlocks()`. Commit mission ID, actual departure and authored arrival before starting
  time or publishing feedback. Preserve the journey, arrival event and starter-zone flow.
  Guard duplicate/reentrant confirmation and stale timeline submissions. The current debug
  direct-unlock branch must not set `unlocked` before launch and thereby block the valid
  mission command. Don't store the mission in timed/completed research.
- [Research catalogue](../../../../public/data/research-tracks.json),
  [planet manifest](../../../../public/data/planets.json) and
  [hub entries](../../../../src/app/features/research-hub/research-hub-entries.ts): represent
  the existing mission ID as an opening action (not a zero-year timed track). In this same
  cutover, replace the mission's references in both knowledge prerequisite lists with the
  actual launch fact so existing opening research still unlocks. Keep its authored icon
  and journey. Expose direct confirmation in the
  [game shell](../../../../src/app/features/game-shell/game-shell.component.ts) and a
  consistent mission entry in the hub; route both to the same command. Timed start/resume
  must fail closed before launch even via direct API or instant-research debug.

## 01B — Single-slot cutover

- [Slot selectors](../../../../src/app/core/services/game-state/research-state.selectors.ts),
  [store](../../../../src/app/core/services/game-state/game-state.store.ts),
  [research reducer](../../../../src/app/core/services/game-state/research-state.reducer.ts)
  and [ResearchService](../../../../src/app/core/systems/research.service.ts): expose one stable
  slot, enforce it in root `startResearch`/`resumeResearch` as well as service admission; remove
  planet population thresholds and the collaborative slot ID. Derive progress from start year
  and paused carry. Process completion at its actual due year through existing `Research` order.
  Remove obsolete RP/slot selectors only after updating their callers; leave unrelated state alone.
- [Save schema](../../../../src/app/core/services/save-schema.ts),
  [serialization](../../../../src/app/core/services/game-state/game-state-serialization.ts)
  and [hydration](../../../../src/app/core/services/game-state/game-state-hydration.ts):
  keep useful paused-track history and enforce one running track with the canonical active slot,
  no slot on paused records, no duplicate IDs or opening action in research history. Use the
  same checks for direct hydration and save-slot validation.
- [Shared slot strip](../../../../src/app/shared/components/research-slot-strip/research-slot-strip.component.ts),
  [planet research tab](../../../../src/app/features/planet-panel/research/research.component.ts)
  and [research hub](../../../../src/app/features/research-hub/research-hub.component.ts):
  replace multi-slot indicators across HUD, panel and hub. Keep focus, pause/resume, locked
  reasons, `New` acknowledgement and debug behavior that does not bypass admission.

## Verification

- Extend `game-session.service.spec.ts`, `planet-unlock.service.spec.ts` and
  `research.service-chronology.spec.ts`: fresh/load before and after launch, double confirmation,
  actual departure and arrival, no years or prelaunch research, stepped versus catch-up.
- Extend research action, slot strip and `save-schema.spec.ts` coverage: one running project
  even at high population, collaborative project uses that one slot, paused/saved progress
  unchanged, forged second active track rejected. Use real state for admission coverage.
- Start with `npm test -- --watch=false --include='**/game-session.service.spec.ts' --include='**/research.service*.spec.ts' --include='**/save-schema.spec.ts'`; include affected UI and unlock specs before merge.
  Build; manually start a fresh game, wait before launch, confirm once, and pause/switch/resume.
