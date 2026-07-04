# Plan: 26-3 — Phase Event & Choice Modal Hardening

**Block**: 26-3 | **Agent**: developer + ui-ux-specialist
**Depends on**: 26-1 (phase events now only fire when player started the phase)
**Priority**: HIGH — players can accidentally dismiss critical choices

---

## What is broken

### Bug A — Culture event card closes on backdrop click
In `src/app/features/culture-events/culture-event-card/culture-event-card.component.html`:
```html
<div class="card-overlay__backdrop" aria-hidden="true" (click)="onContinue()"></div>
```
Remove the `(click)` handler. Backdrop must do nothing.

### Bug B — Culture event card closes on Escape immediately
In `culture-event-card.component.ts`, `onKeyDown()` handles Escape by calling `onContinue()`.
This should be blocked for the first 2 seconds after the card opens.

### Bug C — Continue button has no delay
The "Continue" button in the culture event card and the response buttons in the phase event
dialog are clickable immediately. Both should be disabled for 2 seconds after the event opens.

### Bug D — Sub-phase decision timer is too short
`deadlineYears` values in `public/data/terraforming.json` are too small. Double them.

### Bug E — Game should pause when a sub-phase event fires
A new `pauseOnSubPhaseChoice` setting (default: true) causes `GameLoopService` to pause when
a phase event becomes active and resume when it is resolved.

---

## Files to change

| File | What changes |
|---|---|
| `src/app/core/services/game-loop.service.ts` | Add reason-based pause: `pauseFor(reason)` / `resumeFor(reason)` |
| `src/app/core/models/settings.model.ts` | Add `pauseOnSubPhaseChoice: boolean` |
| `src/app/core/services/settings.service.ts` | Expose the new setting |
| `src/app/shared/utils/confirm-lock.ts` | New: shared 2-second lock util |
| `src/app/features/culture-events/culture-event-card/culture-event-card.component.html` | Remove backdrop `(click)` |
| `src/app/features/culture-events/culture-event-card/culture-event-card.component.ts` | Apply 2s lock to Continue; Escape blocked during lock |
| `src/app/features/terraforming-phase-event/terraforming-phase-event.component.ts` | Apply 2s lock; pause on open; resume on resolve; handle timer expiry |
| `src/app/features/terraforming-phase-event/terraforming-phase-event.component.html` | Bind `[disabled]` on buttons |
| `public/data/terraforming.json` | Double all `deadlineYears` values on phase events |

---

## Change 1 — Add reason-based pause to `GameLoopService`

**File**: `src/app/core/services/game-loop.service.ts`

The current `pause()` / `resume()` are simple boolean toggles. Multiple callers can conflict
(e.g., phase event resumes the game while pause menu is still open). Add reason tracking.

Add these new fields and methods to the class body. Keep the existing `pause()` / `resume()`
working as wrappers using reason `'manual'`:

```ts
/** Set of active pause reasons. Clock is stopped whenever this is non-empty. */
private readonly _pauseReasons = new Set<string>();

/** Pause the clock for a named reason. Idempotent per reason. */
pauseFor(reason: string): void {
  if (this._pauseReasons.has(reason)) return;
  this._pauseReasons.add(reason);
  if (this._pauseReasons.size === 1) {
    // First reason — actually stop the clock
    this.cancelScheduled(/* saveRemaining */ true);
    this.gameState.setPaused(true);
  }
}

/** Resume the clock for a named reason. Clock only restarts when all reasons are cleared. */
resumeFor(reason: string): void {
  this._pauseReasons.delete(reason);
  if (this._pauseReasons.size === 0 && this.intervalId === null) {
    this.gameState.setPaused(false);
    this.schedule(this.tickMs());
  }
}
```

Update existing `pause()` and `resume()` to delegate:

```ts
pause(): void {
  this.pauseFor('manual');
}

resume(): void {
  this.resumeFor('manual');
}
```

---

## Change 2 — Add `pauseOnSubPhaseChoice` to settings

**File**: `src/app/core/models/settings.model.ts`

Find the settings interface and add the new field:
```ts
pauseOnSubPhaseChoice: boolean;
```

**File**: `src/app/core/services/settings.service.ts`

Find the default settings object and add:
```ts
pauseOnSubPhaseChoice: true,
```

Then expose a readable accessor (match existing pattern in the service):
```ts
get pauseOnSubPhaseChoice(): boolean {
  return this._settings().pauseOnSubPhaseChoice ?? true;
}
```

---

## Change 3 — Create `confirm-lock.ts` utility

**File**: `src/app/shared/utils/confirm-lock.ts` (create new file)

```ts
import { DestroyRef, Signal, signal } from '@angular/core';

/**
 * Returns a signal that is `true` for `delayMs` milliseconds after creation,
 * then becomes `false`. Used to disable confirmation buttons briefly after a
 * dialog opens so players don't accidentally dismiss important modals.
 *
 * The internal setTimeout is automatically cleared if the component is destroyed
 * before the delay completes.
 */
export function useConfirmLock(destroyRef: DestroyRef, delayMs = 2000): Signal<boolean> {
  const locked = signal(true);
  const id = setTimeout(() => locked.set(false), delayMs);
  destroyRef.onDestroy(() => clearTimeout(id));
  return locked.asReadonly();
}
```

---

## Change 4 — `CultureEventCardComponent`: remove backdrop close, add lock

**File**: `src/app/features/culture-events/culture-event-card/culture-event-card.component.html`

Find and remove the `(click)` from the backdrop:

```html
<!-- BEFORE -->
<div class="card-overlay__backdrop" aria-hidden="true" (click)="onContinue()"></div>

<!-- AFTER -->
<div class="card-overlay__backdrop" aria-hidden="true"></div>
```

**File**: `src/app/features/culture-events/culture-event-card/culture-event-card.component.ts`

Add these changes to the class:

1. Import `useConfirmLock` and `DestroyRef`:
```ts
import { useConfirmLock } from '@app/shared/utils/confirm-lock';
// DestroyRef is already available via inject() — check if already imported
```

2. Add `confirmLocked` signal as a class field. Reset it each time a new event opens:
```ts
private readonly destroyRef = inject(DestroyRef);
readonly confirmLocked = signal(true);
private _lockTimeoutId: ReturnType<typeof setTimeout> | null = null;
```

3. In the existing `effect()` that tracks `isVisible()`, add lock reset on show:
```ts
effect(() => {
  const visible = this.isVisible();
  const eventId = this.event()?.id ?? null;
  void eventId;
  untracked(() => {
    if (visible) {
      // Reset confirm lock for this event
      if (this._lockTimeoutId !== null) clearTimeout(this._lockTimeoutId);
      this.confirmLocked.set(true);
      this._lockTimeoutId = setTimeout(() => {
        this.confirmLocked.set(false);
        this._lockTimeoutId = null;
      }, 2000);

      this._previousFocus = document.activeElement as HTMLElement | null;
      this._focusedChoiceIndex.set(0);
      Promise.resolve().then(() => this._focusCard());
    } else {
      if (this._lockTimeoutId !== null) {
        clearTimeout(this._lockTimeoutId);
        this._lockTimeoutId = null;
      }
      this._previousFocus?.focus();
      this._previousFocus = null;
    }
  });
});
```

4. Also clean up in the component's `ngOnDestroy` (add it if missing):
```ts
ngOnDestroy(): void {
  if (this._lockTimeoutId !== null) clearTimeout(this._lockTimeoutId);
}
```

5. In `onKeyDown`, block Escape while locked:
```ts
if (e.key === 'Escape') {
  e.preventDefault();
  if (!this.confirmLocked()) {   // <-- add this guard
    this.onContinue();
  }
```

6. In the template, bind the Continue and choice buttons:
```html
<!-- Continue button -->
<button type="button" class="card-overlay__btn card-overlay__btn--continue"
  [disabled]="confirmLocked()"
  (click)="onContinue()">
  Continue
</button>

<!-- Choice buttons -->
<button type="button" class="card-overlay__btn"
  [disabled]="confirmLocked()"
  (click)="onChoice(choice)">
```

---

## Change 5 — `TerraformingPhaseEventComponent`: lock, pause on open, resume on resolve

**File**: `src/app/features/terraforming-phase-event/terraforming-phase-event.component.ts`

1. Add imports:
```ts
import { DestroyRef, signal } from '@angular/core';
import { SettingsService } from '@app/core/services/settings.service';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { useConfirmLock } from '@app/shared/utils/confirm-lock';
```

2. Add injections and signals in the class body:
```ts
private readonly gameLoop = inject(GameLoopService);
private readonly settings = inject(SettingsService);
private readonly destroyRef = inject(DestroyRef);

readonly confirmLocked = signal(true);
private _lockTimeoutId: ReturnType<typeof setTimeout> | null = null;
```

3. Add an `effect()` in the constructor that watches `activeEvent()`:
```ts
// In constructor, after the existing effect:
effect(() => {
  const event = this.activeEvent();
  untracked(() => {
    if (event !== null) {
      // New event opened — reset confirm lock
      if (this._lockTimeoutId !== null) clearTimeout(this._lockTimeoutId);
      this.confirmLocked.set(true);
      this._lockTimeoutId = setTimeout(() => {
        this.confirmLocked.set(false);
        this._lockTimeoutId = null;
      }, 2000);

      // Pause game if setting is enabled
      if (this.settings.pauseOnSubPhaseChoice) {
        this.gameLoop.pauseFor('phase-event');
      }
    } else {
      // Event was cleared — clean up lock and resume
      if (this._lockTimeoutId !== null) {
        clearTimeout(this._lockTimeoutId);
        this._lockTimeoutId = null;
      }
      this.gameLoop.resumeFor('phase-event');
    }
  });
});
```

4. Add `ngOnDestroy`:
```ts
ngOnDestroy(): void {
  if (this._lockTimeoutId !== null) clearTimeout(this._lockTimeoutId);
  this.gameLoop.resumeFor('phase-event'); // ensure we never leave game paused
}
```

5. Implement `OnDestroy` interface in the class declaration:
```ts
export class TerraformingPhaseEventComponent implements OnDestroy {
```

6. Update `selectResponse()` — no change needed; it already calls `resolvePhaseEvent()` which clears `pendingPhaseEvent`, which makes `activeEvent()` → null, which triggers the effect above to resume.

**File**: `src/app/features/terraforming-phase-event/terraforming-phase-event.component.html`

Bind `[disabled]` on all option buttons:
```html
<button
  type="button"
  class="event-dialog__option event-dialog__option--{{ option.tier }}"
  [disabled]="isLocked() || !isOptionAvailable(option) || confirmLocked()"
  (click)="selectResponse(option.id)"
>
```

---

## Change 6 — Double `deadlineYears` in `terraforming.json`

**File**: `public/data/terraforming.json`

Find every phase event in Mars and Venus phases that has a `"deadlineYears"` field. Double it.
For example: `"deadlineYears": 5` → `"deadlineYears": 10`.

Search the file: `grep -n "deadlineYears" public/data/terraforming.json`

Do NOT let the doubled value exceed the phase's `baseDurationYears.max`. If doubling would
exceed it, cap it at `baseDurationYears.max - 5` (leave at least 5 years before phase end).

---

## Verification checklist

1. Open a culture event card. Click the backdrop. **Expected**: nothing happens.
2. Open a culture event card. Press Escape immediately. **Expected**: nothing happens for 2 seconds.
3. After 2 seconds: press Escape. **Expected**: card closes.
4. A phase event fires. **Expected**: game clock stops. Phase event response buttons are greyed out for 2 seconds.
5. After 2 seconds: click a response. **Expected**: dialog closes. Game clock resumes.
6. `ng build` — zero TypeScript errors.

