# Technical Implementation Plan: 22-1 — Terraforming Service Rewrite

**Block**: 22-1 | **Mode**: lead-developer  
**Depends on**: 22-0 complete — `public/data/terraforming.json` ✓ and `src/app/core/models/terraforming.model.ts` ✓  
**Unlocks**: 22-2 (terraforming UI panel), 22-3 (phase-event dialog), 22-4 (culture-event content must be reachable)

---

## 1. Architecture & Strategy

### System context

`TerraformingService` is a pure **system service**: it reacts to `gameYear` via `effect()` +
`untracked()`, derives progress from `(phaseStartYear, effectiveDuration, currentYear)`, and
calls `GameStateService` mutation methods. It holds zero signals of its own. All canonical state
lives in `GameStateService._terraforming`. Phase visual params are pushed to
`PlanetState.visualParams` every tick (keeping the orrery and planet-panel backwards-compatible).
This sits at Block 22-1 in the build sequence — it is the engine that 22-2 (UI) and 22-3 (event
dialog) consume.

### Architecture diagram

```mermaid
graph TD
  GY[GameStateService.gameYear]
  TF[TerraformingService]
  GS[GameStateService signals]
  DS[(DataService\npublic/data/terraforming.json)]
  EB[EventBusService\nterraformingPhaseChanged$\naddPriorityEvent]
  PV[PlanetState.visualParams\n← orrery / vignette]
  PT[GameStateService._terraforming\nPlanetTerraformingState]

  GY -->|effect + untracked| TF
  DS -->|getTerraformingPlanet| TF
  TF -->|reads| PT
  TF -->|reads| GS
  TF -->|setTerraformingPhase / setPendingPhaseEvent\nmarkTerraformingPhaseComplete etc.| PT
  TF -->|updatePlanetVisualParams\nadvanceTerraformingPhase| GS
  TF -->|addPriorityEvent| EB
  UI22["22-2 TerraformingPanelComponent"] -->|applyChoice / addBoost\nsetSlider / resolveEvent| TF
```

### Key design decisions

- **Pure progress derivation**: `progress = clamp((currentYear − phaseStartYear) / effectiveDuration, 0, 1)`. Never stored as a float. Prevents desync on save/load. `effectiveDuration` *is* stored (computed once on phase entry) so mid-phase data edits do not alter an in-flight playthrough.
- **New `_terraforming` signal, backwards-compatible projections**: `GameStateService._terraforming: Signal<Record<string, PlanetTerraformingState>>` is the canonical source for the new engine. `PlanetState.terraformingPhase` (integer) and `PlanetState.terraformingChoices` (map) are kept in sync as projections for consumers that pre-date this block (orrery, planet-panel vignette).
- **`EuropaState` kept; `authoriseEuropa()` added**: `EuropaState` already lives in `SerializedGameState`. The old `TerraformingService` called `gameState.authoriseEuropa()` which was never implemented — add it now. Venus Opening Decision writes both `_terraforming[venus].venusOpeningDecision` and `_europaState`.
- **Event trigger probability from data**: read `phase.eventTriggerProbability` (default `0.65`). Must NOT be hardcoded; the JSON field is the knob. One event max per phase.
- **No `setTimeout` / `setInterval`**: the effect tick is the only timer. Cross-planet flag propagation is synchronous within the same `processYear()` call.
- **`planet.model.ts` — no new fields needed**: the new `PlanetTerraformingState` replaces the need for new fields on `PlanetState`. Existing fields (`terraformingPhase`, `terraformingChoices`, `lockedOutChoices`) are kept and synced as projections.

### Data flow summary

| Signal read | Purpose | Mutation methods called |
|---|---|---|
| `gameYear` | Effect trigger | — |
| `terraforming()[planetId]` | Progress, event roll, advance | `setTerraformingPhase`, `setPendingPhaseEvent`, `resolvePhaseEvent`, `markTerraformingPhaseComplete` |
| `planets()[planetId]` | Visual params base | `updatePlanetVisualParams`, `advanceTerraformingPhase` |
| `dysonCoveragePercent` | Boost/choice cost check | — |
| `mercuryResources` | Cost deduction | `updateMercuryResources` |
| `europaState` | Opening decision guard | `authoriseEuropa` |

---

## 2. Subtasks by Milestone

### Milestone 1 — Models & data loading

#### `src/app/core/models/game-state.model.ts`

Add to `SerializedGameState`:
```ts
/** Per-planet terraforming engine state. Block 22-1+. */
terraforming: Record<string, PlanetTerraformingState>;
```

Add new interfaces (in this file, alongside existing `EuropaState`):

```ts
export interface PlanetTerraformingState {
  planetId: string;
  currentPhaseId: string;
  phaseStartYear: number;
  /**
   * Computed once on phase entry; stored so mid-phase data edits don't change
   * an in-flight playthrough. Re-computed when a choice/boost is applied.
   */
  effectivePhaseDuration: number;
  activeChoiceIds: string[];
  activeBoostIds: string[];
  activeAlwaysAvailableIds: string[];
  /** Venus only. Null until Opening Decision is committed. */
  venusOpeningDecision: 'wild' | 'europa_impact' | null;
  sliderValues: Record<string, number>;
  /** At most one pending event per planet at a time. */
  pendingPhaseEvent: PendingPhaseEvent | null;
  /** Event IDs already fired this playthrough (prevent re-roll). */
  firedPhaseEventIds: string[];
  crossPlanetFlagsSet: string[];
  completedPhaseIds: string[];
  /** Arbitrary state flags set by event responses (e.g. 'mars_phase2_sulphur_penalty'). */
  stateFlags: Record<string, unknown>;
}

export interface PendingPhaseEvent {
  eventId: string;
  phaseId: string;
  firedYear: number;
  deadlineYear: number;
  /** null = not yet responded to. */
  resolvedResponseId: string | null;
}
```

**Pitfall**: `SerializedGameState.terraforming` must default to `{}` in `hydrate()` for old saves.

#### `src/app/core/models/index.ts`

Export `PlanetTerraformingState` and `PendingPhaseEvent` from the barrel.

#### `src/app/core/services/data.service.ts`

Add private field:
```ts
private terraformingData: TerraformingData | null = null;
```

Add to the `Promise.all` array in `loadAll()`:
```ts
this.fetchJson<TerraformingData>('/data/terraforming.json'),
```

Assign in the destructure block. Add accessor:
```ts
getTerraformingPlanet(planetId: TerraformingPlanetId): TerraformingPlanetData {
  const data = this.terraformingData?.planets[planetId];
  if (!data) throw new Error(`DataService: no terraforming data for "${planetId}"`);
  return data;
}
```

Import: `import type { TerraformingData, TerraformingPlanetData, TerraformingPlanetId } from '@app/core/models';`

**Test**: add to `data.service.spec.ts` — `getTerraformingPlanet('mars')` returns non-null after `loadAll()`, throws for unknown id.

---

### Milestone 2 — GameStateService signals + mutations

#### `src/app/core/services/game-state.service.ts`

**Add private signal** (with the other private signals at the top of the class):
```ts
private readonly _terraforming = signal<Record<string, PlanetTerraformingState>>({});
```

**Expose public readonly**:
```ts
readonly terraforming: Signal<Record<string, PlanetTerraformingState>> =
  this._terraforming.asReadonly();
```

**Add `authoriseEuropa()` mutation** (the old service referenced this but it was never implemented):
```ts
authoriseEuropa(impactYear: number): void {
  this._europaState.set({
    missionAuthorised: true,
    impactYear,
    impacted: false,
    lifeConfirmed: false,
  });
}

setEuropaImpacted(): void {
  this._europaState.update(e => ({ ...e, impacted: true }));
}
```

**Add `initPlanetTerraforming()` and all mutation methods** (all called only from `TerraformingService`):

```ts
initPlanetTerraforming(planetId: string, state: PlanetTerraformingState): void
setTerraformingPhase(planetId: string, phaseId: string, startYear: number, duration: number): void
addTerraformingChoiceNew(planetId: string, choiceId: string): void
addTerraformingBoostNew(planetId: string, boostId: string): void
addAlwaysAvailableOption(planetId: string, optionId: string): void
setVenusOpeningDecision(decision: 'wild' | 'europa_impact'): void
setTerraformingSlider(planetId: string, sliderId: string, value: number): void
setPendingPhaseEvent(planetId: string, event: PendingPhaseEvent | null): void
resolvePhaseEventNew(planetId: string, responseId: string): void
setCrossPlanetFlag(planetId: string, flag: string): void
markTerraformingPhaseComplete(planetId: string, phaseId: string): void
setTerraformingStateFlag(planetId: string, key: string, value: unknown): void
updateTerraformingEffectiveDuration(planetId: string, duration: number): void
```

Use the existing immutable `_terraforming.update(tf => ({ ...tf, [planetId]: { ... }}))` pattern.

**Note on naming**: `addTerraformingChoiceNew` / `resolvePhaseEventNew` use a `New` suffix to avoid collision with the existing `applyTerraformingChoice` / `advanceTerraformingPhase` which remain for backwards-compatible projection writes.

**Update `hydrate()`** (load from save):
```ts
this._terraforming.set(state.terraforming ?? {});
```

**Update `serializeState()`**:
```ts
terraforming: this._terraforming(),
```

**Update `initNewGame()` / `initState()`**: call `initPlanetTerraforming('mars', defaultMarsState())` where `defaultMarsState()` returns `PlanetTerraformingState` with the first phase ID from data, `phaseStartYear = INITIAL_YEAR`, `effectivePhaseDuration` set to the phase's midpoint duration, all other arrays empty. Venus starts with `currentPhaseId: 'venus_opening_decision'`, `venusOpeningDecision: null`.

**Tests**: add to `game-state.service.spec.ts` — cover `setTerraformingPhase`, `addTerraformingChoiceNew`, `setPendingPhaseEvent`, `resolvePhaseEventNew`, `authoriseEuropa`, `setEuropaImpacted`.

---

### Milestone 3 — TerraformingService full rewrite

#### `src/app/core/systems/terraforming.service.ts`

**Delete permanently**:
- `CHOICE_RATES` constant
- `PHASE_VISUAL_TARGETS` constant
- `PHASE_CE_IDS` constant
- `PHASE_TRANSITION_YEARS` constant
- `TERRAFORMED_PLANETS` constant (replaced by data keys)
- Old `processYear()`, `_advancePhase()`, `_computeAndUpdateVisualParams()`
- Old `applyChoice()` body (keep method name; rewrite body)

**Keep** the imports for `GameStateService`, `DataService`, `EventBusService`, `effect`, `untracked`, `inject`. Add `import type` for new model types.

---

#### `constructor`
```ts
constructor() {
  effect(() => {
    const year = this.gameState.gameYear();
    untracked(() => this.processYear(year));
  });
}
```

---

#### `processYear(year: number): void` — private

For each planet in `['mars', 'venus']`:

1. **Unlock guard**: skip if `!gameState.isPlanetUnlocked(planetId)`.
2. **Venus Opening Decision guard**: if `tf.venusOpeningDecision === null && planetId === 'venus'` → skip.
3. **Check pending event deadline**: if `tf.pendingPhaseEvent` exists, `resolvedResponseId === null`, and `year >= deadlineYear` → apply ignored outcome (extend `effectiveDuration` by `ignoredEffect.extensionPercent`), clear pending event, queue CE if set.
4. **Check phase completion**: `getPhaseProgress(planetId, year) >= 1.0` → `advancePhase(planetId, year)`. Guard: don't double-advance in same year.
5. **Roll for event**: only if no `pendingPhaseEvent`, current phase progress ≥ `triggerWindowFraction`, and no event from this phase's pool has been fired yet.
6. **Update visual params**: `computeVisualParams(planetId, year)` → `gameState.updatePlanetVisualParams(planetId, params)`.

After the per-planet loop:
7. **Cross-planet flows**: `checkCrossPlanetFlows(year)`.

---

#### `getPhaseProgress(planetId: string, year: number): number` — **public**

```ts
getPhaseProgress(planetId: string, year: number): number {
  const tf = this.gameState.terraforming()[planetId];
  if (!tf || tf.effectivePhaseDuration <= 0) return 0;
  return Math.min(1, Math.max(0, (year - tf.phaseStartYear) / tf.effectivePhaseDuration));
}
```

---

#### `advancePhase(planetId: string, year: number): void` — private

1. `gameState.markTerraformingPhaseComplete(planetId, tf.currentPhaseId)`.
2. `gameState.advanceTerraformingPhase(planetId)` — syncs `PlanetState.terraformingPhase++` for backwards compat.
3. Find next phase: iterate `data.getTerraformingPlanet(planetId).phases` sorted by `order`. Accept first where:
   - `prerequisitePhaseIds ⊆ tf.completedPhaseIds`
   - `prerequisiteCrossFlags` (if any) ⊆ collected flags across all `_terraforming` entries
   - `pathVariant` absent, OR matches current Venus path decision
   - Not already in `tf.completedPhaseIds`
4. If no next phase → planet complete; `gameState.addPriorityEvent(completionCeId, year)`; stop.
5. Compute `effectiveDuration` = `computeEffectiveDuration(nextPhase, tf)`.
6. `gameState.setTerraformingPhase(planetId, nextPhase.id, year, effectiveDuration)`.
7. Queue completion CE of the *just-completed* phase: `gameState.addPriorityEvent(completedPhase.completionCultureEventId, year)` — guard `getCultureEvent(ceId)` first.
8. `eventBus.terraformingPhaseChanged$.next({ planetId, phase: nextPhase.order })`.

---

#### `computeEffectiveDuration(phase, tf): number` — private

```
base = (phase.baseDurationYears.min + phase.baseDurationYears.max) / 2
choiceMod = product of durationModifier for choices in tf.activeChoiceIds whose id is in this phase
boostReduction = sum of durationAccelerationYears for boosts in tf.activeBoostIds applicable to this phase
return Math.max(1, base * choiceMod - boostReduction)
```

Called: (a) on phase entry in `advancePhase`, (b) whenever `applyChoice()` / `addBoost()` succeeds mid-phase (recalculate + `updateTerraformingEffectiveDuration`).

---

#### Event rolling — private `rollPhaseEvent(planetId, year)`

```
candidates = phase.events filtered to:
  - not in tf.firedPhaseEventIds
  - applicableChoiceIds includes 'all' OR at least one of tf.activeChoiceIds
  - current phase progress <= triggerWindowFraction (fire only before threshold)

if no candidates → return
if tf.firedPhaseEventIds already contains any event from this phase's pool → return (one event max)

probability = (phaseData as any).eventTriggerProbability ?? 0.65
if Math.random() >= probability → return (no event this phase)

weighted pick: sum weights, pick by random draw
create PendingPhaseEvent { eventId, phaseId, firedYear: year, deadlineYear: year + event.deadlineYears, resolvedResponseId: null }

gameState.setPendingPhaseEvent(planetId, pending)
addFiredEventId(planetId, chosen.id)
if chosen.cultureEventId && data.getCultureEvent(chosen.cultureEventId):
  gameState.addPriorityEvent(chosen.cultureEventId, year)
```

---

#### `applyEventExtension(planetId, extensionPercent)` — private

```ts
const tf = this.gameState.terraforming()[planetId];
const newDuration = tf.effectivePhaseDuration * (1 + extensionPercent / 100);
this.gameState.updateTerraformingEffectiveDuration(planetId, Math.max(1, newDuration));
```

Called for ignored deadline, or partial/full response outcomes.

---

#### Cross-planet flows — private `checkCrossPlanetFlows(year)`

Check flags collected from all `_terraforming` entries. No new state for what's already modelled as flag+duration; the duration is baked in when choices are applied. The one exception is Europa impact arrival:

```ts
const europa = this.gameState.europaState();
if (europa.missionAuthorised && !europa.impacted && year >= europa.impactYear) {
  this.gameState.setEuropaImpacted();
  // Extend Venus Phase 1 by the impact heat penalty (from opening decision data)
  const venusTf = this.gameState.terraforming()['venus'];
  const impactHeatPenaltyYears = 25; // mid of 20–30yr range from GDD; encode in data as constant
  this.gameState.updateTerraformingEffectiveDuration(
    'venus',
    (venusTf?.effectivePhaseDuration ?? 0) + impactHeatPenaltyYears,
  );
  this.gameState.addPriorityEvent('ce_venus_europa_impact', year);
}
```

Venus nitrogen surplus flag → `'venus_nitrogen_surplus_available'`. Mars P2 Choice B reads this flag when computing its `effectiveDuration` inside `computeEffectiveDuration()` — it reduces the Mars duration by the cross-planet bonus. No per-tick work needed.

---

#### `computeVisualParams(planetId, year): Partial<PlanetVisualParams>` — private

```
variant = (tf.venusOpeningDecision === 'europa_impact') ? 'europa_impact'
         : (tf.venusOpeningDecision === 'wild')         ? 'wild_venus'
         :                                                'default'

phaseData = getPhaseData(planetId, tf.currentPhaseId)
prevPhaseData = getCompletedPhaseByOrder(planetId, phaseData.order - 1)

currTargets = phaseData.visualTargets[variant] ?? phaseData.visualTargets['default'] ?? {}
prevTargets = prevPhaseData?.visualTargets[variant] ?? prevPhaseData?.visualTargets['default'] ?? {}

t = getPhaseProgress(planetId, year)

return { lerp each numeric field, lerpColor for atmosphereColor }
```

Skip `debrisHaloOpacity` — it is declared in `VisualTargetSet` but `PlanetVisualParams` doesn't have it yet. Log a warning in dev if encountered.

---

#### `getConditions(planetId: string, year: number): PhysicalConditionTargets` — **public**

Same lerp pattern over `conditionTargets`. Used by 22-2 planet panel conditions readout. Pure method — safe to call from templates via `computed()` in the consuming component.

---

#### Public API

```ts
// Called by 22-2 UI
applyChoice(planetId: string, phaseId: string, choiceId: string): void
addBoost(planetId: string, phaseId: string, boostId: string): void
buildAlwaysAvailable(planetId: string, optionId: string): void
commitVenusOpeningDecision(decision: 'wild' | 'europa_impact'): void
setSliderValue(planetId: string, sliderId: string, value: number): void
resolvePhaseEvent(planetId: string, responseId: string): void

// Read helpers for UI
getPhaseProgress(planetId: string, year: number): number
getConditions(planetId: string, year: number): PhysicalConditionTargets
canAffordChoice(planetId: string, choiceId: string): boolean
```

**`applyChoice()` key logic**:
1. Find definition in `data.getTerraformingPlanet(planetId)` phases.
2. Guard: not in `tf.activeChoiceIds`; not in `PlanetState.lockedOutChoices`; `canAffordChoice()` passes.
3. Deduct cost: `gameState.updateMercuryResources(negative delta)`.
4. `gameState.addTerraformingChoiceNew(planetId, choiceId)`.
5. Backwards-compat projection: `gameState.applyTerraformingChoice(planetId, choiceId, choice.isIrreversible)`.
6. `isIrreversible` → `gameState.lockOutTerraformingChoices(planetId, [choiceId])`.
7. `setsFlag` → `gameState.setCrossPlanetFlag(planetId, flag)`.
8. `huntForLifeFlag` → `gameState.setCrossPlanetFlag(planetId, 'venus_hunt_for_life_unresolved')`.
9. Recalculate `effectivePhaseDuration`; call `updateTerraformingEffectiveDuration`.
10. Apply `crossPlanetEffects` — each `flag_set` type calls `setCrossPlanetFlag`.

**`commitVenusOpeningDecision()` — `'europa_impact'` path**:
1. Guard: `gameState.gameYear() < 100`. If blocked: no-op, call `gameState.addPriorityEvent('ce_venus_europa_window_closed', year)`.
2. `gameState.setVenusOpeningDecision('europa_impact')`.
3. `gameState.setCrossPlanetFlag('venus', 'europa_impact_committed')`.
4. `gameState.setCrossPlanetFlag('venus', 'venus_hunt_for_life_unresolved')`.
5. `arrivalYear = currentYear + Math.floor(Math.random() * 21) + 20`.
6. `gameState.authoriseEuropa(arrivalYear)`.
7. Extend Venus Phase 1 `effectiveDuration` by the impact path's duration-modifier factor (read from opening decision choice `durationModifier`).

**`commitVenusOpeningDecision()` — `'wild'` path**:
1. `gameState.setVenusOpeningDecision('wild')`.
2. `gameState.setCrossPlanetFlag('venus', 'venus_wild_committed')`.
3. Venus Phase 1 starts at standard temperature — no duration adjustment.

**`resolvePhaseEvent()` — key logic**:
1. Get pending event data from phase's `events` array.
2. Find response option by `responseId`.
3. Guard: `availableForFirstYears` not exceeded (`year - firedYear <= availableForFirstYears`).
4. Deduct cost if `response.cost` set.
5. Apply `timelineExtensionPercent` via `applyEventExtension`.
6. Apply `stateEffect` record: each entry → `gameState.setTerraformingStateFlag(planetId, key, value)`.
7. `gameState.resolvePhaseEventNew(planetId, responseId)`.

---

### Milestone 4 — Tests

#### `src/app/core/systems/terraforming.service.spec.ts`

Rewrite (delete stale tests). Use `TestBed`; mock `DataService` returning a minimal fixture (Mars, one phase with two choices and one event); spy on `GameStateService` mutations.

| Test | What it verifies |
|---|---|
| `getPhaseProgress` at `year === phaseStartYear` | Returns `0` |
| `getPhaseProgress` at `year === phaseStartYear + effectivePhaseDuration` | Returns `1` |
| `getPhaseProgress` far past duration | Clamps at `1` |
| Phase advances when progress ≥ 1 | `advanceTerraformingPhase` and `setTerraformingPhase` are called |
| Newly advanced phase has `phaseStartYear === year` | Phase anchor is correct |
| `applyChoice` deducts Mercury cost | `updateMercuryResources` called with negative delta |
| `applyChoice` irreversible → locked out | `lockOutTerraformingChoices` called with choice id |
| `applyChoice` with `setsFlag` | `setCrossPlanetFlag` called |
| `applyChoice` recalculates `effectiveDuration` | `updateTerraformingEffectiveDuration` called after choice |
| Event does NOT roll before `triggerWindowFraction` | `setPendingPhaseEvent` not called at `t = 0.5` with `windowFraction = 0.65` |
| Event rolls at or after trigger window | `setPendingPhaseEvent` called when `t >= 0.65` |
| Event deadline passes — ignored outcome applied | `updateTerraformingEffectiveDuration` called with extended value |
| `resolvePhaseEvent` best tier | `timelineExtensionPercent` 0 → no duration change |
| `resolvePhaseEvent` partial tier | Duration extended by `timelineExtensionPercent` |
| Venus Opening Decision `'wild'` | `setVenusOpeningDecision('wild')` called; `authoriseEuropa` NOT called |
| Venus Opening Decision `'europa_impact'` | `authoriseEuropa` called; `venusOpeningDecision` set |
| Venus Opening Decision after year 100 | No state change; window-closed CE queued |
| `computeVisualParams` at `t = 0` | Returns previous phase visual targets |
| `computeVisualParams` at `t = 1` | Returns current phase visual targets |
| Europa impact arrival fires in `processYear` | `setEuropaImpacted` called at `year === impactYear` |
| Save/load round-trip | Serialize `terraforming`, restore; `getPhaseProgress` gives same value |

---

## 3. Assets

No visual or audio assets in this block. `debrisHaloOpacity` is declared in `VisualTargetSet` (from 22-0) but `PlanetVisualParams` doesn't have it yet. Skip silently in `computeVisualParams`; the orrery block will add it.

---

## 4. Cross-cutting concerns

### Edge cases & pitfalls

| Scenario | Handling |
|---|---|
| `processYear` called before `DataService.loadAll()` | `getTerraformingPlanet()` will throw — guard: data is loaded by `APP_INITIALIZER` before any component/service ticks. Add a dev-mode assertion. |
| Planet not yet unlocked | `isPlanetUnlocked()` guard at top of per-planet loop. |
| Venus before Opening Decision | `venusOpeningDecision === null` guard skips Venus entirely. |
| Phase with zero active choices | `effectivePhaseDuration` = base midpoint × 1.0; progression continues (no choices required to advance). |
| Both SGGF boost variants applied simultaneously | Both `durationAccelerationYears` sum — correct per GDD. |
| Mars P2 Titan requires Dyson relay queued first | `canAffordChoice()` must check for flag `'dyson_relay_station_queued'` set by `MercuryBuildService` when the relay component is enqueued. Add flag check to `applyChoice` validation. |
| Old save with no `terraforming` field | `hydrate()` reads `state.terraforming ?? {}` → empty; `processYear` skips planets with no state. |
| Old save stale `lockedOutChoices` strings | Harmless orphan strings; comment in service. |
| `effectiveDuration` driven negative by boosts | `Math.max(1, ...)` in `computeEffectiveDuration`. |
| Phase event CE not yet authored (Block 22-4) | Guard: `if (ceId && data.getCultureEvent(ceId))` before `addPriorityEvent`. |
| Duplicate `addTerraformingChoiceNew` | Mutation method guards with `includes` check. |
| 4× game speed | Identical code path — effect fires every tick regardless of speed. |

### Save/load

- `SerializedGameState.terraforming` is the new save field. Defaults to `{}` for old saves.
- `effectivePhaseDuration` is stored — restoring a save reuses the exact same timeline. Progress re-derives from `(phaseStartYear, effectivePhaseDuration, currentYear)`.
- `pendingPhaseEvent` (with `deadlineYear`) is fully serialised; countdown continues correctly after reload.
- `EuropaState` remains in save as-is.

### Memory & performance

- No RAF, DOM listeners, or subscriptions. `effect()` auto-disposes on destroy (root-scope = permanent).
- `processYear` loops two planets, O(events) per planet — negligible at both 1× and 4× speeds.
- `computeVisualParams` is ~10 `lerp()` calls per planet per tick — fine.

### Accessibility & motion

This service produces data only; all rendering is in the orrery and planet-panel components, which own their own motion token compliance.

---

## 5. Out of scope / deferred

| Feature | Block |
|---|---|
| Terraforming UI panel (sliders, choices, phase progress bar) | 22-2 |
| Phase-event dialog (countdown, response options, timer bar) | 22-3 |
| Culture event content for all CE IDs referenced here | 22-4 |
| Bio ecosystem composer | 22-5 |
| `debrisHaloOpacity` on `PlanetVisualParams` | Orrery block |
| Jovian moon transit visual (Bezier arcs, labels) | 06-1b |
| `JovianMoonState` / `ProbeMissionState` full implementation | TODO.md Block 0.4 amendment |
| Sky city buoyancy, terminator rail city logic | Future Venus city block |
| Earth restoration engine | Earth research block |

---

## 6. Milestones & verification checklist

### Milestone order

1. `game-state.model.ts` + `models/index.ts`
2. `data.service.ts`
3. `game-state.service.ts` (signal, mutations, `hydrate`, `authoriseEuropa`, `setEuropaImpacted`)
4. `terraforming.service.ts` rewrite
5. `terraforming.service.spec.ts`

### Build & test verification

- [ ] `ng build` — zero TypeScript errors, zero new warnings
- [ ] `ng test` (Vitest) — all existing tests green; new `terraforming.service.spec.ts` tests pass

### Manual smoke checks (dev server)

- [ ] Start new game; year advances without console errors
- [ ] Unlock Venus; confirm Venus is skipped in `processYear` until Opening Decision committed
- [ ] Commit Wild Venus Opening Decision; confirm Venus Phase 1 `currentPhaseId` and `phaseStartYear` set correctly (log `gameState.terraforming()`)
- [ ] Apply a Mars Phase 1 choice; confirm `effectivePhaseDuration` is recalculated (log before/after)
- [ ] Fast-forward past `triggerWindowFraction`; confirm a pending event appears in `terraforming()` state
- [ ] Save game; reload; confirm `getPhaseProgress('mars', year)` returns the same value
- [ ] Fast-forward a planet to phase completion; confirm `advanceTerraformingPhase` fires and new phase begins

> Ask user to playtest: Mars Phase 1 choice → boost → phase event fires and deadline expires → phase advances to Phase 2 → save/reload mid-phase.

---

## 7. TODO.md update

Move the following entry from **Active** to **Completed** after implementation:

> **TerraformingService — Rewrite for new phase structure and choice IDs** (Added 2026-06-12)

This plan covers all items in that TODO: per-planet/per-phase choice IDs, event RNG with data-driven probability, SGGF two-sub-option boosts, Titan relay gate, Venus two-path only (no `callisto_europa_retrograde`), Jovian moon transit as flag-set triggers.
