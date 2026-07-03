# Plan: 22-1 — Terraforming Service Rewrite

**Block**: 22-1 | **Agent**: developer  
**Depends on**: 22-0 complete (`public/data/terraforming.json`, `terraforming.model.ts`)  
**Unlocks**: 22-2 (UI), 22-3 (event dialog), 22-4 (culture events must be reachable)

---

## Files to create / modify

| File | Action |
|---|---|
| `src/app/core/systems/terraforming.service.ts` | **Rewrite** (keep file, delete all content) |
| `src/app/core/models/game-state.model.ts` | **Extend** — new terraforming state fields in `SerializedGameState` |
| `src/app/core/models/planet.model.ts` | **Extend** — new fields on `PlanetState` |
| `src/app/core/services/game-state.service.ts` | **Extend** — new signals + mutation methods |
| `src/app/core/services/data.service.ts` | **Extend** — load `terraforming.json` |

---

## Before you start

Read `src/app/core/systems/terraforming.service.ts` in full — note the stale `CHOICE_RATES` constant and `PHASE_VISUAL_TARGETS` constant (both deleted in this rewrite), the existing `applyChoice()` method shape, and the `EuropaState` usage. These inform what `GameStateService` already exposes.

Read `src/app/core/services/game-state.service.ts` to understand the existing signal/mutation pattern before adding to it.

Read `src/app/core/models/game-state.model.ts` — `EuropaState` already exists and should be kept (the Venus Opening Decision integrates with it).

---

## Step 1 — `DataService` extension

Add `terraformingData: TerraformingData` property loaded from `public/data/terraforming.json`.  
Add `getTerraformingPlanet(planetId: TerraformingPlanetId): TerraformingPlanetData` helper.  
Add it to `loadAll()`. Use `import type { TerraformingData } from '@app/core/models'`.

---

## Step 2 — New state fields

### `game-state.model.ts` additions to `SerializedGameState`

```ts
/** Per-planet terraforming runtime state. */
terraforming: Record<string, PlanetTerraformingState>;
```

Define new interface `PlanetTerraformingState`:

```ts
export interface PlanetTerraformingState {
  planetId: string;
  /** ID of the current active phase. */
  currentPhaseId: string;
  /** Game year when the current phase started. */
  phaseStartYear: number;
  /** Effective duration for the current phase (years), computed once on phase entry.
   *  = baseDuration.midpoint * choice.durationModifier * boost adjustments.
   *  Stored so it doesn't change mid-phase if data changes. */
  effectivePhaseDuration: number;
  /** IDs of choices the player has committed this planet to, keyed by choiceId. */
  activeChoiceIds: string[];
  /** IDs of boosts currently active. */
  activeBoostIds: string[];
  /** IDs of always-available options built/active. */
  activeAlwaysAvailableIds: string[];
  /** Venus Opening Decision: 'wild' | 'europa_impact' | null */
  venusOpeningDecision: 'wild' | 'europa_impact' | null;
  /** Slider values keyed by sliderId. */
  sliderValues: Record<string, number>;
  /** Pending phase event (at most one active per planet). */
  pendingPhaseEvent: PendingPhaseEvent | null;
  /** History of fired phase event IDs (prevent re-firing same event). */
  firedPhaseEventIds: string[];
  /** Cross-planet flags set by this planet's choices/phases. */
  crossPlanetFlagsSet: string[];
  /** Phases that have been completed (by phaseId). */
  completedPhaseIds: string[];
}

export interface PendingPhaseEvent {
  eventId: string;
  phaseId: string;
  firedYear: number;
  deadlineYear: number;
  /** null = not yet resolved */
  resolvedResponseId: string | null;
}
```

### `planet.model.ts` — no new fields needed

`PlanetState` already has `terraformingPhase: number` (integer index) and `terraformingChoices`. The new `PlanetTerraformingState` in `SerializedGameState` is the authoritative source for the new engine; `terraformingPhase` is kept in sync by the service for backwards-compatible signal consumers (planet panel, orrery).

---

## Step 3 — `GameStateService` additions

Add a private writable signal: `private _terraforming = signal<Record<string, PlanetTerraformingState>>({})`.  
Expose as: `readonly terraforming = this._terraforming.asReadonly()`.

Add mutation methods (all called only from `TerraformingService`):
```ts
setPhase(planetId: string, phaseId: string, startYear: number, effectiveDuration: number): void
applyTerraformingChoice(planetId: string, choiceId: string): void
addBoost(planetId: string, boostId: string): void
addAlwaysAvailable(planetId: string, optionId: string): void
setVenusOpeningDecision(decision: 'wild' | 'europa_impact', year: number): void
setSliderValue(planetId: string, sliderId: string, value: number): void
setPendingPhaseEvent(planetId: string, event: PendingPhaseEvent | null): void
resolvePhaseEvent(planetId: string, responseId: string): void
setCrossPlanetFlag(flag: string): void
markPhaseComplete(planetId: string, phaseId: string): void
```

Initialise `terraforming` in `initState()` from the save if present, or with defaults (Phase 1 for Mars, Opening Decision pending for Venus).

---

## Step 4 — `TerraformingService` rewrite

**Class shape:**
```ts
@Injectable({ providedIn: 'root' })
export class TerraformingService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly eventBus = inject(EventBusService);

  constructor() {
    effect(() => {
      const year = this.gameState.gameYear();
      untracked(() => this.processYear(year));
    });
  }
```

Delete `CHOICE_RATES`, `PHASE_VISUAL_TARGETS`, `PHASE_CE_IDS`, `PHASE_TRANSITION_YEARS` constants — all replaced by JSON data.

### `processYear(year: number): void`

For each terraformed planet (`mars`, `venus`):
1. Check if a pending phase event deadline has passed → apply `ignoredEffect`, clear event, fire follow-up CE if any.
2. Check if current phase is complete (see progress derivation below) → call `advancePhase()`.
3. If no event rolled yet this phase, roll for phase event (see event rolling below).
4. Update `PlanetState.visualParams` via `computeVisualParams(planet, year)` → call `gameState.updatePlanetVisualParams(planetId, params)`.

### Phase progress derivation (pure, no stored float)

```ts
getPhaseProgress(planetId: string, year: number): number {
  const tf = this.gameState.terraforming()[planetId];
  const elapsed = year - tf.phaseStartYear;
  return Math.min(elapsed / tf.effectivePhaseDuration, 1.0);
}
```

Progress is always re-derived — never stored. Phase completes when `getPhaseProgress() >= 1.0`.

### `advancePhase(planetId: string, year: number): void`

1. Mark current phase complete in state.
2. Determine next phase ID: look up `TerraformingPlanetData.phases` sorted by `order`, find the next one whose `prerequisitePhaseIds` are all complete and (if `pathVariant` set) matches the current Venus path.
3. Compute `effectivePhaseDuration` for new phase: `baseDuration.midpoint * choiceDurationModifier(nextPhase)`. Store this value.
4. Call `gameState.setPhase(planetId, nextPhaseId, year, effectiveDuration)`.
5. Sync `PlanetState.terraformingPhase` integer (for backwards-compatible consumers).
6. Fire `completionCultureEventId` via `eventBus.cultureEventTriggered$`.
7. Fire `eventBus.terraformingPhaseChanged$`.

### Event rolling

Roll once per phase, at `phaseStartYear + (triggerWindowFraction * effectivePhaseDuration)` years in:
- If `firedPhaseEventIds` already contains the event IDs in this phase's pool, skip.
- Filter pool to events whose `applicableChoiceIds` include an active choice (or `'all'`).
- Roll: `Math.random() < 0.65` (probability from data — store as `eventTriggerProbability: 0.65` on the phase in JSON so it's not hardcoded).
- If roll succeeds, pick one event from pool weighted by `triggerWeight`.
- Store as `pendingPhaseEvent` in state. Record `firedYear` and `deadlineYear = year + event.deadlineYears`.
- Push to `firedPhaseEventIds`.

### Public API

```ts
/** Called by UI/future tech-tree integration */
applyChoice(planetId: string, phaseId: string, choiceId: string): void
addBoost(planetId: string, phaseId: string, boostId: string): void
buildAlwaysAvailable(planetId: string, optionId: string): void
commitVenusOpeningDecision(decision: 'wild' | 'europa_impact'): void
setSliderValue(planetId: string, sliderId: string, value: number): void
resolvePhaseEvent(planetId: string, responseId: string): void

/** Called by UI for display */
getPhaseProgress(planetId: string, year: number): number
getEffectiveDuration(planetId: string): number
canAffordChoice(planetId: string, choiceId: string): boolean
```

### `applyChoice()` — key logic

1. Load choice from data (`getTerraformingPlanet(planetId).phases.flatMap(p => p.choices).find(c => c.id === choiceId)`).
2. Validate: not already active, prereqs met, can afford cost.
3. Deduct cost from `GameStateService` resource stores.
4. If `isIrreversible`, add to `lockedOutChoices` (existing field on `PlanetState`).
5. Apply `setsFlag` → `gameState.setCrossPlanetFlag(flag)`.
6. If `huntForLifeFlag` → set `venus_hunt_for_life_unresolved` cross-planet flag.
7. Recalculate `effectivePhaseDuration` for current phase incorporating this choice's `durationModifier`.
8. Apply `crossPlanetEffects` as flag sets or future triggers.

### `commitVenusOpeningDecision()` — special path

For `'europa_impact'`:
- Validate year < 100 (window check — read from opening decision choice `availableFromYear` and the prompt's "window closes Year 100" note; encode as `windowCloseYear: 100` on the choice).
- Set `venusOpeningDecision: 'europa_impact'` in state.
- Set `europa_impact_committed` cross-planet flag.
- Set `venus_hunt_for_life_unresolved` flag.
- Store Europa transit arrival year: `currentYear + random(20, 40)`.
- Phase 1 `effectivePhaseDuration` is extended by the Opening Decision's duration modifier.
- Mark `EuropaState` in `SerializedGameState` (keep existing field, set `committed: true, arrivalYear: ...`).

For `'wild'`: simply set the flag, no other side effects.

### Cross-planet flows

Implement as flag checks in `processYear`:
- If `venus_nitrogen_surplus_available` is set and Mars Phase 2 Choice B (`mars_p2_venus_export`) is active → Mars effective Phase 2 duration is reduced by the cross-planet bonus modifier (from choice data).
- If `venus_carbonate_export_available` is set → Mars gets a small resource bonus (encode as `durationAccelerationYears` on a Mars Phase 2 boost that becomes available).
- If `mars_aa_laser_redeploy_titan` is active and Mars Phase 2 Choice A is selected → bonus duration reduction.

### `computeVisualParams()` — pure derivation

```ts
computeVisualParams(planetId: string, year: number): Partial<PlanetVisualParams> {
  // 1. Get current phase's visualTargets (by pathVariant if applicable)
  // 2. Get previous completed phase's visualTargets as start values
  // 3. Lerp between them using getPhaseProgress(planetId, year)
  // 4. Return merged partial — GameStateService merges with base params
}
```

Use `getValueAtYear()` from `shared/utils/math.utils` for each field.  
Venus path-variant: check `venusOpeningDecision` in state to pick the right `visualTargets` key.

### Physical conditions readout (for 19-3 / 22-2)

Expose computed helpers:
```ts
getConditions(planetId: string, year: number): PhysicalConditionTargets
```
Same lerp approach as `computeVisualParams` but over `conditionTargets`. Exposed as a method (not a stored signal) to keep it pure. The UI calls it directly; it's save/load safe because it derives purely from year.

---

## Step 5 — Remove stale code

Delete from `terraforming.service.ts`:
- `CHOICE_RATES` constant
- `PHASE_VISUAL_TARGETS` constant  
- `PHASE_CE_IDS` constant
- `PHASE_TRANSITION_YEARS` constant
- Old `processYear()` body
- Old `applyChoice()` body that referenced stale choice IDs (`mars_polar_detonation` etc.)

The old choice IDs in `PlanetState.lockedOutChoices` in existing saves will be orphan strings — harmless, but note it in a comment.

---

## Architecture compliance checklist

- [ ] All state in `GameStateService` — service contains zero signals of its own
- [ ] `effect()` + `untracked()` pattern for year-tick reaction
- [ ] No `setTimeout`/`setInterval`
- [ ] Progress and conditions are pure derivations (no stored float that drifts)
- [ ] Venus two-path correct: Europa only on Choice B; Ganymede/Callisto for Mars OR Wild Venus (mutual exclusion checked via cross flags)
- [ ] Cleanup: no subscriptions held in the service (it uses effect() which auto-disposes)
- [ ] `import type` for all model imports
- [ ] Strict types, no `any`

---

## Out of scope

- UI components (22-2), event dialog (22-3), culture event content (22-4), bio composer (22-5)
- Adding `debrisHaloOpacity` to `PlanetVisualParams` — defer to orrery block; include the `conditionTargets` entry but the visual field isn't rendered yet
