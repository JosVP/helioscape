# Plan: 26-1 — Stop Automatic Terraforming Progression

**Block**: 26-1 | **Agent**: developer
**Priority**: CRITICAL — game-breaking bug found in playtest
**Depends on**: 22-1 (TerraformingService exists)
**Unlocks**: 26-2 (panel UI makes sense only once phases are player-gated)

---

## What is broken (read the code first, then fix)

Open `src/app/core/systems/terraforming.service.ts` and find `processYear()` (~line 400).
For **Venus** there is already a guard:

```ts
// Skip Venus until Opening Decision is committed
if (planetId === 'venus' && tf.venusOpeningDecision === null) continue;
```

**Mars has no equivalent guard.** As soon as Mars is unlocked the phase clock runs, phase events
fire randomly, and phases complete — all without any player input. Result: "Mars Phase I Complete",
"The Atmosphere Stirs", "Nitrogen Sink Discovery" all pop up before the player has committed
a single terraforming choice.

Additionally, `addPriorityEvent` in `GameStateService` has no dedup check — the same
culture event id can be inserted into the queue multiple times, causing "Mars Bio Phase Complete"
to keep reappearing.

---

## Files to change

| File | What changes |
|---|---|
| `src/app/core/systems/terraforming.service.ts` | Add `hasPlayerStartedPhase()` helper; guard steps 2 & 3 in `processYear()` |
| `src/app/core/services/game-state.service.ts` | Add dedup check in `addPriorityEvent()`; verify `resolvePhaseEventNew()` nulls out the event |

---

## Change 1 — Add `hasPlayerStartedPhase()` helper

**File**: `src/app/core/systems/terraforming.service.ts`

Add this new private method. Place it after the existing `canAffordCost` private helper:

```ts
/**
 * Returns true if the player has committed at least one choice for the current
 * phase, OR the phase has no choices (automated phase — always active).
 * Used to gate phase advancement and event rolling until the player acts.
 */
private hasPlayerStartedPhase(
  planetId: string,
  phaseId: string,
  tf: PlanetTerraformingState,
): boolean {
  const phaseData = this.getPhaseData(planetId, phaseId);
  if (!phaseData || phaseData.choices.length === 0) return true;
  return phaseData.choices.some((c) => tf.activeChoiceIds.includes(c.id));
}
```

---

## Change 2 — Guard steps 2 and 3 in `processYear()`

**File**: `src/app/core/systems/terraforming.service.ts`

Find `processYear()`. It contains this block (search for the comment "Skip Venus"):

```ts
      // Skip Venus until Opening Decision is committed
      if (planetId === 'venus' && tf.venusOpeningDecision === null) continue;

      // 1. Check pending event deadline
      if (tf.pendingPhaseEvent && tf.pendingPhaseEvent.resolvedResponseId === null) {
        if (year >= tf.pendingPhaseEvent.deadlineYear) {
          this.applyIgnoredOutcome(planetId, tf.pendingPhaseEvent);
          this.gameState.setPendingPhaseEvent(planetId, null);
        }
      }

      // 2. Check phase completion — re-read tf after potential mutations
      const tfNow = this.gameState.terraforming()[planetId];
      if (!tfNow) continue;
      if (this.getPhaseProgress(planetId, year) >= 1.0) {
        this.advancePhase(planetId, year);
        continue; // visual params will be updated on the next tick
      }

      // 3. Roll for phase event
      const tfAfterCheck = this.gameState.terraforming()[planetId];
      if (!tfAfterCheck) continue;
      if (!tfAfterCheck.pendingPhaseEvent) {
        this.rollPhaseEvent(planetId, year);
      }
```

Replace **only those lines** with:

```ts
      // Skip Venus until Opening Decision is committed
      if (planetId === 'venus' && tf.venusOpeningDecision === null) continue;

      // Gate: phase clock and event rolling are frozen until the player commits
      // at least one choice for the current phase. Phases with no choices (automated
      // processes) are considered always-started. Visual params (step 4) still run.
      const phaseStarted = this.hasPlayerStartedPhase(planetId, tf.currentPhaseId, tf);

      // 1. Check pending event deadline (only while phase is player-started)
      if (phaseStarted && tf.pendingPhaseEvent && tf.pendingPhaseEvent.resolvedResponseId === null) {
        if (year >= tf.pendingPhaseEvent.deadlineYear) {
          this.applyIgnoredOutcome(planetId, tf.pendingPhaseEvent);
          this.gameState.setPendingPhaseEvent(planetId, null);
        }
      }

      if (phaseStarted) {
        // 2. Check phase completion — re-read tf after potential mutations
        const tfNow = this.gameState.terraforming()[planetId];
        if (!tfNow) continue;
        if (this.getPhaseProgress(planetId, year) >= 1.0) {
          this.advancePhase(planetId, year);
          continue; // visual params will be updated on the next tick
        }
      }

      // 3. Roll for phase event — only while phase is player-started
      const tfAfterCheck = this.gameState.terraforming()[planetId];
      if (!tfAfterCheck) continue;
      if (phaseStarted && !tfAfterCheck.pendingPhaseEvent) {
        this.rollPhaseEvent(planetId, year);
      }
```

Step 4 (visual params update) is unchanged — it runs regardless of `phaseStarted`.

---

## Change 3 — Add dedup to `addPriorityEvent`

**File**: `src/app/core/services/game-state.service.ts`

Find `addPriorityEvent`. It currently looks like this:

```ts
  addPriorityEvent(eventId: string, queuedAtYear: number): void {
    this._cultureEventQueue.update((queue) => {
      const priorityEntry: CultureEventEntry = {
        eventId,
        queuedAtYear,
        priority: true,
        wasInterrupted: false,
      };
      if (queue.length === 0) {
        return [priorityEntry];
      }
      const [current, ...rest] = queue;
      const interrupted: CultureEventEntry = { ...current, wasInterrupted: true };
      return [priorityEntry, interrupted, ...rest];
    });
  }
```

Add a dedup check as the very first line inside the `update` callback:

```ts
  addPriorityEvent(eventId: string, queuedAtYear: number): void {
    this._cultureEventQueue.update((queue) => {
      // Never add the same event-id twice — prevents "Mars Bio Phase Complete" loop.
      if (queue.some((e) => e.eventId === eventId)) return queue;

      const priorityEntry: CultureEventEntry = {
        eventId,
        queuedAtYear,
        priority: true,
        wasInterrupted: false,
      };
      if (queue.length === 0) {
        return [priorityEntry];
      }
      const [current, ...rest] = queue;
      const interrupted: CultureEventEntry = { ...current, wasInterrupted: true };
      return [priorityEntry, interrupted, ...rest];
    });
  }
```

---

## Change 4 — Verify `resolvePhaseEventNew` nulls the event (read before touching)

**File**: `src/app/core/services/game-state.service.ts`

Search for `resolvePhaseEventNew`. Confirm it calls `setPendingPhaseEvent(planetId, null)`
after recording the response. If it only sets `resolvedResponseId` but does NOT null out the
object, the event dialog never hides. Fix: ensure the final line is:

```ts
this.setPendingPhaseEvent(planetId, null);
```

If it already does this — no change needed.

---

## Verification checklist

1. Start a new game. Unlock Mars (or use the dev save where Mars is unlocked).
   - Do NOT open the Terraforming tab.
   - Advance 20 years.
   - **Expected**: No terraforming events appear. No "Mars Phase I Complete".

2. Open Mars → Terraforming tab. Click "Commit" on any choice.
   - Advance 5 years.
   - **Expected**: Phase progress bar starts moving. Events may start rolling.

3. When a sub-phase event (e.g. "Nitrogen Sink Discovery") appears:
   - Click one of the response buttons.
   - **Expected**: Event dialog closes immediately.

4. Advance until a phase completes. Observe "Mars Phase I Complete" culture event.
   - Close it. Advance more years.
   - **Expected**: "Mars Phase I Complete" does NOT appear again.

5. `ng build` — zero TypeScript errors.

---

## Edge cases & pitfalls

- **Save/load**: if an existing save has `chosenPathId: null` but a phase appears to be in progress,
  clamp state to the safe side (treat as unchosen). Add a migration shim in `SaveService` if needed.
- **Multiple planets**: each planet's state is independent. Venus being unchosen must not affect Mars.
- **`untracked()`**: any state mutation inside `effect()` must remain wrapped in `untracked()`.
