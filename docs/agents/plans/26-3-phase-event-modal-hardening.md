# Plan: 26-3 — Phase Event & Choice Modal Hardening

**Block**: 26-3 | **Agent**: developer + ui-ux-specialist
**Depends on**: 22-3 (TerraformingPhaseEventComponent), 22-4 (CultureEventCardComponent)
**Priority**: HIGH — players can accidentally dismiss critical choices

---

## Before you start

Read `src/app/features/terraforming-phase-event/terraforming-phase-event.component.ts` and `.html`.
Read `src/app/features/culture-events/culture-event-card/culture-event-card.component.ts` and `.html`.
Read `docs/agents/ARCHITECTURE.md` § "Visual value pattern" — countdown bars use `getValueAtYear()`.

---

## Problem statement (from playtest)

1. **Both modals can be closed immediately** — clicking anywhere (including the backdrop) dismisses
   them. The player can accidentally miss a critical phase choice.
2. **Continue button has no delay** — must be disabled for the first 2 seconds to ensure the player
   has read the content.
3. **Sub-phase choice timer too fast** — players do not have enough time to read options and choose.
   Double the decision window. In the future this should pause the game; implement the pause
   toggle now (boolean config, default `true`). If pause is disabled, the doubled timer is the
   fallback.
4. **Sub-phase choice modal does not close on selection** — after the player picks an option, the
   modal stays open. It must close (or transition to a confirmation) on valid selection.
5. **Sub-phase modal does not close when timer runs out** — after the deadline the fallback effect
   is applied but the modal remains.

---

## Architecture & Strategy

### Modal close rules (applies to BOTH TerraformingPhaseEventComponent and CultureEventCardComponent)

- **Backdrop click does NOT close** — remove any `(click)` handler on the backdrop/overlay div.
- **Only the "Continue" / "Confirm" button closes the modal** — and only after the 2-second lock.
- **2-second lock**: on `ngAfterViewInit`, start a `signal<boolean>(true)` called `confirmLocked`.
  Use `DestroyRef` + a single `setTimeout` (2000ms) to set it to `false`. The button is
  `[disabled]="confirmLocked()"`. Yes, `setTimeout` is acceptable here — it is purely cosmetic UI
  timing, not game logic.

### Sub-phase choice: pause-game toggle

Add `pauseOnSubPhaseChoice: boolean` to `src/app/core/models/settings.model.ts` (default `true`).
`SettingsService` exposes it as a setting. When a sub-phase choice event becomes active:
- If `pauseOnSubPhaseChoice` is `true`: call `GameLoopService.pause()`.
- When the modal closes (player chose or timer expired): call `GameLoopService.resume()` if the
  loop was paused by this modal.

`GameLoopService` must have `pause()` / `resume()` methods if not already present; add them.

### Sub-phase decision window

Double the `decisionWindowYears` (or equivalent duration field) in `terraforming.json` for all
sub-phase events. Do not hardcode — read from data.

### Modal closes on selection

After the player taps an option in `TerraformingChoicePanelComponent`:
1. Call `terraformingService.resolvePhaseEvent(planetId, chosenOptionId)`.
2. Immediately set a `submitted = signal(true)` flag which drives `@if (!submitted())` on the
   choice panel OR transitions to a one-second "choice confirmed" state before self-closing.
3. If the game is paused by this modal, resume it.

### Modal closes on timer expiry

In `TerraformingPhaseEventComponent`, the existing countdown tick watches `deadlineYear`. When
`gameYear >= deadlineYear` and the modal is still open:
1. `terraformingService.resolvePhaseEvent(planetId, null)` (apply `ignoredEffect`).
2. Resume game loop if paused.
3. Close modal.

---

## Files to modify

| File | Change |
|---|---|
| `src/app/features/terraforming-phase-event/terraforming-phase-event.component.ts` | Add 2s confirm lock; remove backdrop close; add pause/resume; handle timer-expiry close; handle selection close |
| `src/app/features/terraforming-phase-event/terraforming-phase-event.component.html` | Remove backdrop click handler; bind confirm button disabled state |
| `src/app/features/culture-events/culture-event-card/culture-event-card.component.ts` | Add 2s confirm lock; remove backdrop close |
| `src/app/features/culture-events/culture-event-card/culture-event-card.component.html` | Remove backdrop click handler; bind confirm button disabled state |
| `src/app/core/systems/game-loop.service.ts` | Add `pause()` / `resume()` if absent; track pause reason stack so multiple callers don't conflict |
| `src/app/core/models/settings.model.ts` | Add `pauseOnSubPhaseChoice: boolean` |
| `public/data/terraforming.json` | Double `decisionWindowYears` on all sub-phase events |

---

## Subtasks

### Milestone 1 — GameLoopService pause/resume
- [ ] `game-loop.service.ts` — add `private _pausedBy = signal<Set<string>>(new Set())`.
  `pause(reason: string)` adds to set and stops the tick interval.
  `resume(reason: string)` removes from set; resumes only when set is empty.
  Expose `isPaused = computed(() => this._pausedBy().size > 0)`.

### Milestone 2 — 2-second confirm lock (shared pattern)
- [ ] Create a small helper `useConfirmLock(destroyRef: DestroyRef, delayMs = 2000): Signal<boolean>`
  in `src/app/shared/utils/confirm-lock.ts` that encapsulates the `signal(true)` + `setTimeout`
  pattern. Both modal components use it.

### Milestone 3 — TerraformingPhaseEventComponent hardening
- [ ] Remove backdrop `(click)` close.
- [ ] Apply confirm lock (2s) to the "Confirm" / "Continue" button.
- [ ] `@if (submitted())` → show confirmation state or close.
- [ ] On `gameYear >= deadlineYear` effect: auto-resolve, resume, close.
- [ ] On option selected: `resolvePhaseEvent()`, `submitted.set(true)`, resume loop.

### Milestone 4 — CultureEventCard hardening
- [ ] Remove backdrop `(click)` close.
- [ ] Apply confirm lock (2s) to the "Continue" button.

### Milestone 5 — Pause-on-choice setting
- [ ] `settings.model.ts` — add `pauseOnSubPhaseChoice: boolean`.
- [ ] `TerraformingPhaseEventComponent` — on event activate: if setting is true, `gameLoop.pause('phase-choice')`. On close: `gameLoop.resume('phase-choice')`.

### Milestone 6 — Data
- [ ] `public/data/terraforming.json` — double `decisionWindowYears` for all sub-phase events.

### Milestone 7 — Verify
- [ ] Open a phase event modal; clicking backdrop does nothing.
- [ ] "Continue" is greyed out for 2 seconds.
- [ ] Game pauses (by default) when a sub-phase choice appears.
- [ ] Selecting an option closes the modal and resumes game.
- [ ] Letting the timer expire closes the modal and resumes game.
