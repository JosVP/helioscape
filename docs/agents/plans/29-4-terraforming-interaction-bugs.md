# Plan: 29-4 — Terraforming Interaction Bugs

**Block**: 29-4 | **Agent**: developer
**Depends on**: 26-1 (phase gating), 26-3 (modal hardening with pauseFor)
**Priority**: HIGH — Mars subphase event locks the player out completely; multiple UI bugs

---

## Bugs covered

| # | Finding | Severity |
|---|---|---|
| A | Mars subphase event pauses game but player cannot interact with ANYTHING | CRITICAL |
| B | Venus choice (Wild/Europa) does nothing for terraforming progression | HIGH |
| C | "Ongoing Infrastructure" shows all options including locked/unavailable ones | MEDIUM |
| D | "Moon Extraction Rate" visible even when no moon is in Mars orbit | MEDIUM |
| E | When game is paused for subphase, also hide the "XX yr remaining" progress bar | MEDIUM |

---

## Bug A — Mars subphase: game pauses but interaction is broken

### Root cause
`GameStateService.interactionLocked` is computed as:
```ts
readonly interactionLocked = computed<boolean>(() => this._isPaused());
```

`TerraformingPhaseEventComponent.isLocked` reads `this.gameState.interactionLocked()`.
The response buttons are disabled with `[disabled]="isLocked() || ..."`.

So: game pauses (via `pauseFor('phase-event')`) → `isPaused = true` → `interactionLocked = true` → ALL buttons disabled. The player cannot interact with the very modal that caused the pause.

### Fix

**File**: `src/app/core/services/game-state.service.ts`

`interactionLocked` must NOT equal `isPaused`. It should be an independent signal used only
to prevent double-clicks during animations. Change the computed to a writable signal.

First, ensure `Signal` is imported (it may already be from `@angular/core`):
```ts
import { ..., Signal } from '@angular/core';
```

**Find:**
```ts
readonly interactionLocked = computed<boolean>(() => this._isPaused());
```

**Change to:**
```ts
private readonly _interactionLocked = signal(false);
readonly interactionLocked: Signal<boolean> = this._interactionLocked.asReadonly();

setInteractionLocked(locked: boolean): void {
  this._interactionLocked.set(locked);
}
```

### Caller migration

After this change `interactionLocked` starts as `false` and only becomes `true` when explicitly
set. Any caller that relied on it equalling `isPaused` must be updated. Here is the full
exhaustive list from the codebase (verified at code-read time):

| File | Current usage | Action |
|---|---|---|
| `terraforming-phase-event.component.ts` (line 44, 218) | `isLocked = computed(() => interactionLocked())` — disables response buttons | **Keep as-is.** This is the ONLY caller that should remain locked by the new writable signal. Lock it with `setInteractionLocked(true)` briefly during the animation, then `setInteractionLocked(false)`. |
| `culture-event-card.component.ts` (lines 87, 92, 99) | Guards close/response clicks | Change to `if (this.gameState.isPaused()) return;` — prevent clicks while ANY pause is active, not just double-clicks. |
| `mercury-grid.component.ts` (lines 372, 408, 959, 969, 1013, 1068) | Guards tile placement/interaction | Change to `if (this.gameState.isPaused()) return;` — Mercury grid should be blocked while game is paused. |
| `research-hub.component.ts` (lines 166, 172, 177, 186, 194, 199, 205) | Guards research actions | Change to `if (this.gameState.isPaused()) return;` — research should be blocked during pause. |

**Pattern for all callers (except phase-event):**
Find every `if (this.gameState.interactionLocked()) return;` (or the equivalent computed)
and replace with `if (this.gameState.isPaused()) return;`.

### Verify the fix
After this change: game pauses when subphase event fires, but buttons in
`TerraformingPhaseEventComponent` are no longer disabled by the pause.

**Spec note**: `game-shell.component.spec.ts` and `mercury-grid.component.spec.ts` already mock
`interactionLocked` as `signal(false).asReadonly()`. They remain compatible — no spec changes
needed for the type change. But if you add new specs that test the locking behaviour, call
`gameState.setInteractionLocked(true)` rather than manipulating the signal directly.

---

## Bug B — Venus choice does nothing for terraforming progression

### Root cause
`commitVenusOpeningDecision()` in `TerraformingService` sets `venusOpeningDecision` and calls
`setTerraformingPhase()`, which records the `phaseStartYear`. However, the phase start is set
to `currentPhaseId` = `venus_opening_decision` — the same phase that just completed. The
`advancePhase()` call is missing.

Looking at the code:
```ts
const updatedTf = this.gameState.terraforming()['venus'];
if (updatedTf) {
  this.gameState.setTerraformingPhase(
    'venus',
    updatedTf.currentPhaseId,   // <-- stays on the opening decision phase!
    year,
    updatedTf.effectivePhaseDuration,
  );
}
```

After setting `venusOpeningDecision`, the code should call `advancePhase('venus', year)`, NOT
re-set the current phase.

### Fix

**File**: `src/app/core/systems/terraforming.service.ts`

In `commitVenusOpeningDecision()`, find this block at the end of both branches:
```ts
    const updatedTf = this.gameState.terraforming()['venus'];
    if (updatedTf) {
      this.gameState.setTerraformingPhase(
        'venus',
        updatedTf.currentPhaseId,
        year,
        updatedTf.effectivePhaseDuration,
      );
    }
```

Replace with:
```ts
    // Decision committed — advance past the opening decision phase to Phase 1.
    this.advancePhase('venus', year);
```

This calls the existing `advancePhase()` which correctly marks `venus_opening_decision` as
complete, finds the next phase in sequence, and initialises it.

---

## Bug C — Ongoing Infrastructure shows locked options

### Root cause
`alwaysAvailableVMs()` in `TerraformingBoostPanelComponent` maps ALL items from
`planetData.alwaysAvailable` — including those with a non-null `lockedReason`.
The template renders them in a disabled state.

### Fix

**File**: `src/app/features/planet-panel/terraforming/terraforming-boost-panel/terraforming-boost-panel.component.ts`

Change `alwaysAvailableVMs` to filter out locked items:
```ts
readonly alwaysAvailableVMs = computed((): AlwaysAvailableVM[] => {
  // ... existing setup code ...
  return planetData.alwaysAvailable
    .map((option) => { ... }) // existing mapping
    .filter((vm) => vm.lockedReason === null); // <-- ADD THIS LINE
});
```

The section header already has `@if (hasAlwaysAvailable())` so it will disappear completely
when no items are available — no further template change needed.

---

## Bug D — Moon Extraction Rate visible without moon in orbit

### Root cause
The Moon Extraction Rate slider/control appears regardless of whether a watery moon has been
committed to Mars orbit. The check needs to gate on the terraforming state flag that is set
when a moon is captured (see plan 29-5 for the moon capture phase).

For now (before 29-5 is implemented), add a placeholder gate using the cross-planet flag:

**File**: `src/app/features/planet-panel/terraforming/terraforming-boost-panel/terraforming-boost-panel.component.ts`

Add a computed:
```ts
readonly moonInMarsOrbit = computed(() => {
  const allTf = this.gameState.terraforming();
  const flags = Object.values(allTf).flatMap((t) => t.crossPlanetFlagsSet);
  return flags.includes('moon_captured_mars_orbit');
});
```

In the template (`terraforming-boost-panel.component.html`), find the Moon/Asteroid Extraction
Rate section and wrap it:
```html
@if (moonInMarsOrbit()) {
  <!-- Moon Extraction Rate slider/button group -->
}
```

**Note**: The `moon_captured_mars_orbit` flag is set by the moon capture phase (plan 29-5). Until 29-5 is complete, this control will simply never appear — which is correct behaviour.

---

## Bug E — Hide progress bar when game is paused for subphase

### Root cause
The "XX yr remaining" progress bar in `TerraformingPanelComponent` continues to show (even if
it cannot advance) when the game is paused for a subphase event.

### Fix

**File**: `src/app/features/planet-panel/terraforming/terraforming-panel.component.ts`

Add a computed:
```ts
readonly showProgressBar = computed(() => {
  const tf = this.tf();
  const paused = this.gameState.isPaused();
  if (!tf) return false;
  if (paused && tf.pendingPhaseEvent !== null) return false;
  return true;
});
```

**File**: `src/app/features/planet-panel/terraforming/terraforming-panel.component.html`

Find the progress bar element and wrap with `@if (showProgressBar())`.

---

## Verification checklist

1. Trigger a Mars subphase event. **Expected**: game pauses, modal appears, buttons are NOT disabled. Player can click a response. Game resumes.
2. Commit Venus Opening Decision (Wild). **Expected**: Venus terraforming immediately advances to Phase 1 — the opening decision phase disappears from the panel and the Phase 1 content shows.
3. Commit Europa Impact. **Expected**: same — Venus advances to Phase 1 (with extended duration for the impact heat).
4. Open Mars terraforming panel with no Ongoing Infrastructure available. **Expected**: the "Ongoing Infrastructure" section is completely hidden (no disabled cards).
5. Open Mars terraforming panel. No moon captured. **Expected**: Moon Extraction Rate control is NOT visible.
6. Trigger a subphase event on any planet (pause game). Open the planet panel. **Expected**: the "XX yr remaining" progress bar is hidden while game is paused for that event.
7. `ng build` — zero TypeScript errors.
