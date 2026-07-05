# Plan: 29-2 — Europa Crash Window: Remove Year Gate, Fire 5s After Unlock

**Block**: 29-2 | **Agent**: developer
**Depends on**: 27-1 (CultureEventService `pauseGame` support), 26-3 (GameLoopService.pauseFor/resumeFor)
**Priority**: CRITICAL — europa crash window fires at wrong time (year 85); never fires correctly

---

## What is broken

### Problem A — year-based trigger
Plan 27-1 introduced `_checkVenusLaunchWindowTrigger(year)` which fires `ce_venus_launch_window`
at year 85. The GDD has been revised: **no hard year gate**. The window opens the moment BOTH
Venus AND Mars are unlocked, after a 5-second real-world delay (so the player has time to see
the new planets are available). The window never closes unless the player commits or explicitly
declines.

### Problem B — priority event does not pause correctly
The existing `ce_venus_europa_window_closed` and `ce_venus_europa_impact` events queue via
`addPriorityEvent()` which sets `priority: true` in the queue entry. But `CultureEventService`
only pauses the game if `eventDef.pauseGame === true`. The `ce_venus_launch_window` event
JSON's `pauseGame` field depends on it being present in the data file. This needs to be
verified / enforced.

### Problem C — `commitVenusOpeningDecision` still checks `year >= 2133`
The hard-year window close check (`if (year >= 2133) { ... }`) in `TerraformingService` must be
removed. The window is open whenever `venusOpeningDecision === null`.

---

## Files to change

| File | What changes |
|---|---|
| `src/app/core/systems/culture-event.service.ts` | Remove `_checkVenusLaunchWindowTrigger`; add `_checkVenusUnlockTrigger` with 5-second timer |
| `src/app/core/systems/terraforming.service.ts` | Remove `year >= 2133` window-close guard from `commitVenusOpeningDecision` |
| `public/data/culture-events.json` | Ensure `ce_venus_launch_window` has `"pauseGame": true` and correct trigger type |

---

## Change 1 — Remove year-based trigger; add unlock-based trigger

**File**: `src/app/core/systems/culture-event.service.ts`

### 1a — Remove from the year effect block

Find:
```ts
    effect(() => {
      const year = this.gameState.gameYear();
      untracked(() => {
        this._checkYearTriggers(year);
        this._checkEuropaTrigger(year);
        this._checkVenusLaunchWindowTrigger(year);
      });
    });
```

Change to:
```ts
    effect(() => {
      const year = this.gameState.gameYear();
      untracked(() => {
        this._checkYearTriggers(year);
        this._checkEuropaTrigger(year);
      });
    });
```

### 1b — Add a new effect for planet unlock watching

Add a new `effect()` in `constructor()`, AFTER the year-based one:
```ts
    // Venus launch window: fires 5 real seconds after both Venus and Mars are unlocked.
    effect(() => {
      const unlocks = this.gameState.planetUnlocks();
      const venusUnlocked = unlocks['venus']?.status === 'unlocked';
      const marsUnlocked = unlocks['mars']?.status === 'unlocked';
      untracked(() => {
        this._maybeScheduleVenusLaunchWindow(venusUnlocked, marsUnlocked);
      });
    });
```

### 1c — Add the new private method

Remove `_checkVenusLaunchWindowTrigger` entirely. Replace with:

```ts
  private _venusWindowScheduled = false;

  /**
   * Fires the Europa launch window modal 5 real seconds after both Venus
   * and Mars are unlocked (only if the player has not yet committed).
   * The setTimeout is acceptable here — it is purely a UX delay, not a game tick.
   */
  private _maybeScheduleVenusLaunchWindow(venusUnlocked: boolean, marsUnlocked: boolean): void {
    if (!venusUnlocked || !marsUnlocked) return;
    if (this._venusWindowScheduled) return;
    if (this._isAlreadyFired('ce_venus_launch_window')) return;
    const venusState = this.gameState.terraforming()['venus'];
    if (venusState?.venusOpeningDecision !== null) return;

    this._venusWindowScheduled = true;
    setTimeout(() => {
      // Re-check: player might have committed in the 5 seconds
      const tf = untracked(() => this.gameState.terraforming()['venus']);
      if (tf?.venusOpeningDecision !== null) return;
      if (this._isAlreadyFired('ce_venus_launch_window')) return;
      this.queueEvent('ce_venus_launch_window', true);
    }, 5000);
  }
```

---

## Change 2 — Remove hard year check in TerraformingService

**File**: `src/app/core/systems/terraforming.service.ts`

Find in `commitVenusOpeningDecision`:
```ts
    if (decision === 'europa_impact') {
      // Europa window closes after the first 100 years (game starts at 2033)
      if (year >= 2133) {
        this.gameState.addPriorityEvent('ce_venus_europa_window_closed', year);
        return;
      }
      this.gameState.setVenusOpeningDecision('europa_impact');
```

Change to (remove the year check entirely):
```ts
    if (decision === 'europa_impact') {
      this.gameState.setVenusOpeningDecision('europa_impact');
```

The window is open as long as `venusOpeningDecision === null`. No hard year gate.

---

## Change 3 — Culture events JSON: fix trigger and confirm pauseGame

**File**: `public/data/culture-events.json`

Find the `ce_venus_launch_window` entry. Update its trigger from `year_reached` to a new type
that the service can ignore (since the service now drives firing imperatively, not via
data-driven year trigger). Use `type: "scripted"` or simply remove the trigger field:

```json
{
  "id": "ce_venus_launch_window",
  "title": "The Europa Window",
  "...": "...",
  "trigger": {
    "type": "scripted"
  },
  "priority": true,
  "pauseGame": true
}
```

You will need to add `"scripted"` to the `CultureEventTrigger` discriminated union in
`culture-event.model.ts` if it does not exist:

```ts
export type CultureEventTrigger =
  | StateTrigger
  | { type: 'scripted' }   // <-- add this variant
  | ...;
```

The service's `_checkYearTriggers` already filters by `e.trigger.type === 'year_reached'`,
so scripted events are never auto-triggered by year — only by the new method above.

---

## Verification checklist

1. New game. Unlock both Venus and Mars. **Expected**: after exactly 5 real-world seconds,
   the Europa launch window modal appears, game pauses, regardless of which screen is open.
2. Dismiss by clicking "Let the window pass". **Expected**: modal closes, game resumes, event
   is in history so it never fires again.
3. New game. Unlock Venus and Mars. Click "Commit Europa to Venus" before 5 seconds. The modal
   may still fire (if the 5-second timer already started), but `venusOpeningDecision` is set to
   `'europa_impact'` and the queueEvent call in the timer is a no-op.
4. Save at the moment both planets are unlocked. Reload. **Expected**: the 5-second timer
   restarts (acceptable — it's a session-level guard only). The window fires again if not
   already committed.
5. `ng build` — zero TypeScript errors.
