# Plan: 27-1 — Europa Collision: Priority Event with Game Pause

**Block**: 27-1 | **Agent**: developer
**Depends on**: 22-4 (CultureEventService, priority event bus), 23-1 (GameLoopService pause/resume)
**Priority**: CRITICAL — players miss the Europa launch window because it has no modal

---

## Before you start

Read `src/app/core/systems/culture-event.service.ts` — find how priority events are queued and displayed.
Read `src/app/core/systems/game-loop.service.ts` — confirm `pause()` / `resume()` exist (see 26-3 plan).
Read `public/data/culture-events.json` — find or add the `europa_venus_launch_window` event.
Read `docs/GDD/terraforming-options.md` § Venus spin-up — Europa retrograde impact spec.
Read `docs/GDD/main-gdd.md` § critical events and launch windows.

---

## Problem statement (from playtest)

The Europa-into-Venus collision is one of the most consequential player decisions in the game.
Currently if the player does not click on Venus at the right moment, the launch window passes silently.
This event MUST be surfaced as a forced, full-screen priority modal regardless of what the player is
doing, with the game paused until they respond.

---

## Architecture & Strategy

### Priority event system

The existing `CultureEventService` has a `priorityEventTriggered$` Subject (or similar) that causes
an overlay to appear. This block extends that system to:

1. **Force display** — priority events are shown even if the player is in Mercury view, planet panel,
   or anywhere else. The modal is mounted at the `GameShellComponent` level (above all panels).
2. **Pause the game** — on priority event display, call `GameLoopService.pause('priority-event')`.
   On dismiss (player confirms), call `GameLoopService.resume('priority-event')`.
3. **Cannot be dismissed without choosing** — no backdrop close, no escape. Only the choice buttons
   (or an explicit "Ignore — I understand the consequences" option if the event allows ignoring).

### Europa launch window event

The event is triggered by `TerraformingService` when:
- Venus terraforming has reached the Europa-eligible phase.
- `gameYear` reaches the computed launch window year.
- `venusSpinPath` is still `'none'` (player hasn't committed yet).

The event id: `'europa_venus_launch_window'`.

Culture event data (`culture-events.json`) for this event:
```json
{
  "id": "europa_venus_launch_window",
  "type": "priority_choice",
  "title": "Europa Launch Window",
  "body": "...(flavour text from GDD narrator voice)...",
  "isPriority": true,
  "pauseGame": true,
  "canIgnore": true,
  "ignoreLabel": "Let the window pass",
  "options": [
    { "id": "commit_europa", "label": "Redirect Europa to Venus", "effect": "set_venus_spin_europa_retrograde" },
    { "id": "ignore_window", "label": "Let the window pass", "effect": "close_only" }
  ]
}
```

### `isPriority` flag in `CultureEventService`

Add `isPriority: boolean` to the `CultureEvent` model. When `isPriority` is true:
- The event is pushed to the front of the queue (not the back).
- `CultureEventService` calls `GameLoopService.pause('priority-event')` immediately.
- The shell overlay is rendered at `z-index: var(--z-priority-overlay)` — above everything.
- On resolution: `GameLoopService.resume('priority-event')`.

### TerraformingService trigger

In `TerraformingService` tick handler: when the Europa launch window year is reached (computed from
Venus phase state + a configurable `launchWindowYear` from `terraforming.json`), and the player
hasn't committed (`venusSpinPath === 'none'`), emit the `europa_venus_launch_window` priority event.
Guard: only fire once (add a `europaWindowFired: boolean` flag to Venus terraforming state).

---

## Files to create / modify

| File | Change |
|---|---|
| `src/app/core/models/culture-event.model.ts` | Add `isPriority?: boolean`, `pauseGame?: boolean`, `canIgnore?: boolean` |
| `src/app/core/systems/culture-event.service.ts` | Priority queue ordering; pause/resume on priority event |
| `src/app/features/culture-events/culture-event-card/culture-event-card.component.ts` | Render `isPriority` variant: full-screen overlay, no backdrop close, choice buttons for options |
| `src/app/features/game-shell/game-shell.component.html` | Ensure culture event overlay is mounted above all panels (z-order) |
| `src/app/core/systems/terraforming.service.ts` | Add Europa window trigger logic; add `europaWindowFired` state guard |
| `src/app/core/services/game-state.service.ts` | Add `europaWindowFired: boolean` to Venus terraforming state |
| `public/data/culture-events.json` | Add `europa_venus_launch_window` event with full content |
| `public/data/terraforming.json` | Add `launchWindowYear` (relative to phase start) for Venus Europa option |
| `src/styles/tokens.scss` | Add `--z-priority-overlay: 9999` if absent |

---

## Subtasks

### Milestone 1 — Model & data
- [ ] `culture-event.model.ts`: add `isPriority`, `pauseGame`, `canIgnore`, `options[]`.
- [ ] `culture-events.json`: add `europa_venus_launch_window` with narrator-voice text.
- [ ] `terraforming.json`: add `launchWindowYear` to Venus Europa phase option.

### Milestone 2 — CultureEventService priority queue
- [ ] Sort queue so `isPriority` events are always first.
- [ ] On `isPriority` event activation: `gameLoop.pause('priority-event')`.
- [ ] On `isPriority` event resolve: `gameLoop.resume('priority-event')`.
- [ ] Add `europaWindowFired` guard in `GameStateService`.

### Milestone 3 — CultureEventCard priority variant
- [ ] When `event.isPriority`: render full-screen overlay style, no backdrop close handler.
- [ ] Show `options[]` as choice buttons (not just "Continue").
- [ ] "Ignore" option (when `canIgnore`) closes without committing.

### Milestone 4 — Terraforming trigger
- [ ] `TerraformingService`: on tick, check Europa window condition. If met and `!europaWindowFired`, emit event and set flag.

### Milestone 5 — Verify
- [ ] Switch to Mercury view. Reach Europa launch year. Modal appears over Mercury.
- [ ] Game pauses.
- [ ] Choosing "Redirect Europa" sets `venusSpinPath = 'europa_retrograde'`.
- [ ] Choosing "Let window pass" closes modal; game resumes; option is gone.
- [ ] Event fires only once per save.
