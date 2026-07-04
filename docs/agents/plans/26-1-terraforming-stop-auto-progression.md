# Plan: 26-1 — Terraforming: Stop Automatic Progression

**Block**: 26-1 | **Agent**: developer
**Depends on**: 22-1 (TerraformingService), 22-0 (data shapes)
**Unlocks**: 26-2 (panel UI works correctly only when progression is guarded)
**Priority**: CRITICAL — game-breaking bug found in playtest

---

## Before you start

Read `src/app/core/systems/terraforming.service.ts` in full — locate every place where
`currentPhaseId`, `currentSubPhaseId`, and any progress/completion signal is mutated.
Read `src/app/core/services/game-state.service.ts` — understand `terraforming` signal shape.
Read `public/data/terraforming.json` — phases, sub-phases, their `requiresChoice` flags.

---

## Root cause (verify before coding)

`TerraformingService` is advancing phases and firing sub-events purely on year-tick comparison
without checking whether the player has committed to a path. Likely:
- A tick effect compares `gameYear >= phaseStartYear + phaseDuration` and advances.
- The sub-phase event fires when its trigger year is reached, regardless of player state.
- `resolvePhaseEvent()` may be called automatically on deadline, bypassing the `null`-choice path.

---

## Architecture & Strategy

### Guard principle
Every phase transition and sub-phase event trigger MUST be blocked if `pendingPhaseEvent !== null`
(choice outstanding). A phase must NOT complete until the player has committed to a path
(`chosenPathId !== null` on the current phase state).

### Key design decisions

1. **`TerraformingService.onTick()` guard** — before any year-based phase advance, check:
   - `terraformState.chosenPathId !== null` for the current phase. If null, phase clock is frozen
     (do not increment the effective start year; the GDD intent is that unchoosen phases do not run).
   - `terraformState.pendingPhaseEvent === null`. If a sub-phase event is outstanding, do nothing.

2. **Sub-phase event trigger guard** — only fire a sub-phase event if the current phase's
   `chosenPathId` is set AND no event is already pending.

3. **`resolvePhaseEvent()` is player-only** — remove or guard any automatic call to this method
   on deadline. Instead, when the deadline passes with no choice: apply the `ignoredEffect` (the
   existing fallback) and clear `pendingPhaseEvent`, but this should be the ONLY auto-resolution
   and it must still require the phase to be active (i.e., chosen).

4. **Bio Phase guard** — `BioPhaseService` (or whichever fires "Mars Bio Phase Complete") must not
   fire completion events automatically. Check its tick handler for the same unchoosen-phase problem.

5. **Data flag `requiresChoice`** — if `terraforming.json` phases do not already have this flag,
   add it. Phases with `requiresChoice: true` freeze their clock until `chosenPathId` is set.

---

## Files to modify

| File | Change |
|---|---|
| `src/app/core/systems/terraforming.service.ts` | Add choice-guard in tick handler; guard sub-phase trigger; guard `resolvePhaseEvent` auto-call |
| `src/app/core/systems/bio-phase.service.ts` | Guard bio-phase completion events — only fire if terraforming phase is active and chosen |
| `public/data/terraforming.json` | Add `"requiresChoice": true` to phases that need player input before they run |

---

## Subtasks

### Milestone 1 — Audit the tick handler
- [ ] In `terraforming.service.ts` find the `effect()` / `onTick()` that advances phases. Log (in
  dev) what triggers phase transitions. Confirm the exact unchoosen-phase path.

### Milestone 2 — Phase clock freeze
- [ ] `TerraformingService`: add helper `isPhaseActive(state): boolean` — returns `true` only if
  `chosenPathId !== null`. In the tick handler, skip ALL year-based phase-advance logic when
  `!isPhaseActive(state)`. The phase start year and deadline are recalculated relative to the year
  the player commits, not relative to a fixed calendar year (i.e., commitment year becomes the
  new phase start year).

### Milestone 3 — Sub-phase event guard
- [ ] `TerraformingService`: only queue a sub-phase event (set `pendingPhaseEvent`) when:
  `isPhaseActive(state) && state.pendingPhaseEvent === null && gameYear >= triggerYear`.

### Milestone 4 — Bio-phase guard
- [ ] `BioPhaseService`: only fire "phase complete" / "bio complete" events when the corresponding
  planet's terraforming phase is active (`chosenPathId !== null`) and the bio phase criteria are met
  via player-driven state, not purely on year ticks.

### Milestone 5 — Data
- [ ] `public/data/terraforming.json`: review all phases; mark each with `"requiresChoice": true`
  or `false`. Phases that auto-run (e.g., an automated background process with no player option)
  stay `false`.

### Milestone 6 — Verify
- [ ] Load a fresh save. Confirm no terraforming events fire until player opens a planet panel and
  chooses a path. Confirm choosing a path starts the clock. Confirm sub-phase events appear only
  after path is chosen. Confirm "Mars Bio Phase Complete" does not loop.

---

## Edge cases & pitfalls

- **Save/load**: if an existing save has `chosenPathId: null` but a phase appears to be in progress,
  clamp state to the safe side (treat as unchosen). Add a migration shim in `SaveService` if needed.
- **Multiple planets**: each planet's state is independent. Venus being unchosen must not affect Mars.
- **`untracked()`**: any state mutation inside `effect()` must remain wrapped in `untracked()`.
