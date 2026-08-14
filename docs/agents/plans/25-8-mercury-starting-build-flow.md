# Technical Implementation Plan: Block 25-8 — Mercury Starting-Build Flow

## 1. Architecture & Strategy

### System context

On first Mercury open there is no guided first-step sequence. The player lands on an empty grid with no clear start. Block 25-8 adds a one-time flow: zone select → step-by-step free starter-building placement → hand-off to normal sandbox + culture event. Depends on 25-1 (`validatePlacement` with `ignoreCost = true`), 25-3 (minimap in zone-select), and the `MercuryZoneSelectComponent` (already exists). Block 24 owns the culture event rendering; this block only fires the event id. Must be reload-resilient (state-driven, no `setTimeout`).

### Architecture diagram

```mermaid
graph TD
  GS[GameStateService\nmercuryStartingBuildStep: number\nmercuryStartingBuildComplete: boolean] --> SBS
  SBS[MercuryStartingBuildService\ncurrentStepDef / advanceStep / completeFlow] --> GS
  JSON[(mercury-map.json\nstartingBuildSequence)] -->|DataService| SBS
  MERCURY[mercury.component.ts\norchestration + step overlay] --> SBS
  ZONE[MercuryZoneSelectComponent\nexisting] --> GS
  GRID[MercuryGridComponent\nreceives forced selectedBuildingId during flow] --> SBS
  EB[EventBusService\npriorityEventTriggered$] --> SBS
```

### Key design decisions

- **Flow state in `GameStateService`**: `mercuryStartingBuildStep: number` (0 = not started, 1..N = step index) and `mercuryStartingBuildComplete: boolean`. Both serialised — reload resumes at correct step.
- **`MercuryStartingBuildService`** (new, `providedIn: 'root'`): pure orchestration. Exposes `isActive`, `currentStepDef`, `advanceStep()`, `completeFlow()`. Logic only; no DOM access.
- **Free placement**: calls `validatePlacement(id, col, row, ignoreCost: true)` from 25-1. No duplicate rules.
- **Starting building sequence** in `mercury-map.json` as a top-level `"startingBuildSequence"` array (zone-independent, same buildings per zone): `[{ order, buildingId, instruction, free: true }]`.
- **Step indicator**: an HTML overlay in `mercury.component.html` (not canvas). `@if (startingBuild.isActive())` → step counter, instruction text, building name. Controlled by signals.
- **Placement confirmation**: on `tileClicked` event from grid, `mercury.component.ts` checks `isActive()` — if yes, validates, places, and calls `startingBuild.advanceStep()`.
- **Zone selection**: `MercuryZoneSelectComponent` already sets `mercuryActiveZone`. Flow begins after zone is selected. If zone already set on reload (step > 0), skip zone-select.
- **Culture event**: `completeFlow()` calls `eventBus.priorityEventTriggered$.next('mercury_first_days')`. A placeholder entry `mercury_first_days` must exist in `culture-events.json`.

### Data flow

`mercury.component.ts` drives the flow by reading `startingBuild.isActive()` + `currentStepDef()` and passing the step's `buildingId` as the forced `selectedBuildingId` input to the grid. On `tileClicked` with a valid placement, it calls `startingBuild.advanceStep()` which updates `mercuryStartingBuildStep` in `GameStateService`.

### Patterns & conventions

- Flow state in service/GameState; component reads + renders. No logic in component.
- Reuse existing placement validation; no new validation rules.
- Listeners cleaned on destroy (the component already does this).

---

## 2. Subtasks

### Milestone 1 — Data

- [ ] `public/data/mercury-map.json` — add top-level `"startingBuildSequence": [{ order, buildingId, instruction, free }]`. Include: `landing_pad` (order 1), `solar_array` (order 2), `mining_outpost` (order 3), `rare_metals_refinery` (order 4).
- [ ] `public/data/mercury-buildings.json` — add `landing_pad` building entry: `allowedSlotType: null`, 2×2 footprint, zero cost, `category: "buildings"`. Placeholder SVG path: `assets/ai/svg/buildings/landing-pad.svg`.
- [ ] `public/data/culture-events.json` — add placeholder entry for `mercury_first_days` (id, title, body text in narrator voice, trigger: `event`). Block 24 will flesh it out.

### Milestone 2 — State

- [ ] `src/app/core/services/game-state.service.ts` — add `private readonly _mercuryStartingBuildStep = signal<number>(0)` and `private readonly _mercuryStartingBuildComplete = signal<boolean>(false)`. Expose readonly signals. Add mutations: `setMercuryStartingBuildStep(step: number)`, `completeMercuryStartingBuild()`. Include in save/load.

### Milestone 3 — Service

- [ ] `src/app/core/systems/mercury-starting-build.service.ts` — new service. `readonly isActive = computed(() => step > 0 && !complete)`. `readonly currentStepDef = computed(...)` (looks up step index in JSON sequence). `beginFlow(): void` (sets step to 1). `advanceStep(): void` (step + 1, or `completeFlow()` if last step). `private completeFlow(): void` (marks complete, emits `priorityEventTriggered$.next('mercury_first_days')`).

### Milestone 4 — Component orchestration

- [ ] `src/app/features/mercury/mercury.component.ts` — inject `MercuryStartingBuildService`. On Mercury first open: if `mercuryStartingBuildStep() === 0` and Mercury is unlocked and zone is selected → call `startingBuild.beginFlow()`. If zone not yet selected → show zone-select first, then begin flow. In `onTileClicked()` during active flow: call `validatePlacement(stepDef.buildingId, col, row, true)`; if valid, place building and call `advanceStep()`.
- [ ] `src/app/features/mercury/mercury.component.html` — add step-indicator overlay: `@if (startingBuild.isActive())` → step counter `({{ step }}/{{ total }})`, instruction text, building name. Above the grid, `pointer-events: none` except for any cancel button.

### Milestone 5 — Assets

- [ ] `public/assets/ai/svg/buildings/landing-pad.svg` — circular landing zone ring, `viewBox 0 0 64 64`, grey/white, `<!-- PLACEHOLDER -->` — `create-placeholder-svg`.

---

## 3. Assets

- [ ] `public/assets/ai/svg/buildings/landing-pad.svg` — landing pad building sprite, `viewBox 0 0 64 64`, circular ring with centre cross — `create-placeholder-svg`.

---

## 4. Cross-cutting concerns

### Edge cases & pitfalls

- Player reloads mid-flow: `mercuryStartingBuildStep > 0` and `!mercuryStartingBuildComplete` → `mercury.component.ts` resumes at the correct step immediately, no zone-select shown again (zone already in state).
- Player tries to place the step building on a wrong tile: `validatePlacement` (with `ignoreCost=true`) will still enforce slot-type and bounds rules — the building won't place, prompt stays.
- Step completion after the last step: `advanceStep()` calls `completeFlow()` which sets `mercuryStartingBuildComplete = true`. `@if (!mercuryStartingBuildComplete)` in `mercury.component.html` removes the overlay.
- `landing_pad` has `allowedSlotType: null` — it can go anywhere. `mining_outpost` requires proximity to a mining location. Ensure the instructions are clear.

### Save/load

`mercuryStartingBuildStep` and `mercuryStartingBuildComplete` serialised. On load, the flow resumes exactly where it left off.

### Memory & performance

The starting-build overlay is conditionally rendered (`@if`). Once complete it is removed from the DOM entirely.

### Accessibility & motion

Step indicator overlay should use `role="status"` so screen readers announce step transitions. Instruction text must be complete sentences.

---

## 5. Out of scope / deferred

- Minimap internals (25-3) — embedded in zone-select; this block only embeds the component.
- Culture event rendering for `mercury_first_days` — **Block 24**.
- Ability to restart the starting flow from the pause menu — future feature.

---

## 6. Verification

- [ ] `ng build` succeeds (0 errors)
- [ ] `ng test` (Vitest) passes
- [ ] First Mercury open → zone-select dialog appears; selecting a zone starts the step flow
- [ ] Step 1 shows placement prompt for landing pad; placing it advances to step 2
- [ ] Attempting to place on an occupied/wrong tile → no advance, prompt stays
- [ ] Reload mid-flow → resumes at the correct step with correct building prompt
- [ ] Completing all steps → overlay disappears, normal Mercury sandbox is accessible
- [ ] `mercury_first_days` culture event fires on completion
- [ ] Ask the user to playtest the full starting-build flow including reload

---

## 7. References

- Architecture: `docs/agents/ARCHITECTURE.md`
- Prompt block: `docs/agents/prompts/25-8-mercury-starting-build-flow.txt`
- Depends on: 25-1 (`ignoreCost`), 25-3 (minimap in zone-select)
- Data: `public/data/mercury-map.json` (`startingZones`), `public/data/mercury-buildings.json`

**Prompt block**: 25-8  
**Date**: 2026-07-04  
**Scope**: Guided first-open flow: zone select → step-by-step placement of initial free buildings.  
**Depends on**: 25-1 (`validatePlacement(ignoreCost=true)`), 25-3 (minimap in zone-select), Block 19 (Mercury arrival trigger). Zone-select component already exists.  
**Depended on by**: Block 24 (culture event "first days on Mercury" — fire event via existing API at flow completion).

---

## 1. Goal

When Mercury unlocks for the first time:
1. Show the zone-select dialog (with minimap — 25-3).
2. Step the player through placing a set of free starter buildings (read from JSON).
3. On completion, unlock the normal Mercury sandbox and fire a culture event.
4. Resume at correct step if the player reloads mid-flow.

---

## 2. Architecture

```mermaid
graph TD
  GS[GameStateService\nmercuryStartingBuildStep: number\nmercuryStartingBuildComplete: boolean] --> FLOW
  FLOW[MercuryStartingBuildService\nnew — orchestrates flow state] --> GS
  JSON[(mercury-map.json\nstartingBuildings array)] -->|DataService| FLOW
  MERCURY[mercury.component.ts\nflow orchestration — shows/hides UI layers] --> FLOW
  ZONE[MercuryZoneSelectComponent\nexisting — zone pick] --> GS
  GRID[MercuryGridComponent\nreceives building-to-place + validation overlay] --> FLOW
  EB[EventBusService\nfire "mercury_first_days" event] --> FLOW
```

### Key design decisions

- **State in `GameStateService`**: two new fields — `mercuryStartingBuildStep: number` (0 = not started, 1..N = step index, -1 = complete) and `mercuryActiveZone: string | null` (already exists as `selectedMercuryZone` — verify and reuse). Both serialised in save/load.
- **`MercuryStartingBuildService`** (new, `providedIn: 'root'`): holds the orchestration logic. Exposes `readonly currentStep = computed(...)`, `readonly stepBuilding = computed(...)` (the building to place at this step), `advanceStep()`, `completeFlow()`.
- **Free placement**: the starter buildings have zero cost. In `validatePlacement()`, pass `ignoreCost: true`. This parameter was designed into the 25-1 plan.
- **Starting building set**: add `"startingBuildings": [{ "buildingId": "landing_pad", "order": 1 }, ...]` to `mercury-map.json` under each starting zone, OR a separate top-level `"startingBuildSequence"` array (zone-independent). Prefer zone-independent sequence since the slot types in each zone are the same.
- **Step indicator**: a simple overlay in `mercury.component.html` (not inside the canvas): step counter, building name, instruction text. Uses `@if` on `mercuryStartingBuildStep > 0 && !mercuryStartingBuildComplete`.
- **Placement confirmation**: when the player clicks a valid tile for the step's building, `MercuryGridComponent` emits `tileClicked`; `mercury.component.ts` calls `MercuryStartingBuildService.advanceStep()`.
- **Cancel/restart step**: right-click (25-2 deselect) re-shows the current step's placement prompt without advancing.
- **Resilience on reload**: step state is serialised. On reload, `MercuryStartingBuildService` picks up the current step from state and restores placement mode.
- **Culture event**: on `completeFlow()`, call `eventBus.priorityEventTriggered$.next('mercury_first_days')`. Block 24 handles the event rendering; this prompt only fires it.

---

## 3. Files changed

### `public/data/mercury-map.json` (edit)
- Add top-level `"startingBuildSequence"`:
```json
"startingBuildSequence": [
  { "order": 1, "buildingId": "landing_pad",    "instruction": "Place the landing pad in your starting zone.", "free": true },
  { "order": 2, "buildingId": "solar_array",    "instruction": "Place a solar array to power the colony.",    "free": true },
  { "order": 3, "buildingId": "mining_outpost", "instruction": "Place a mining outpost near an ore deposit.",  "free": true },
  { "order": 4, "buildingId": "rare_metals_refinery", "instruction": "Place a refinery on a refinery slot.", "free": true }
]
```
- Add `landing_pad` building to `mercury-buildings.json` if not present (a 2×2 `allowedSlotType: "any"` building, zero cost, `free: true` flag — or rely on `ignoreCost`).

### `src/app/core/services/game-state.service.ts` (edit)
- Add `private readonly _mercuryStartingBuildStep = signal<number>(0)`.
- Expose `readonly mercuryStartingBuildStep`.
- Add mutations: `setMercuryStartingBuildStep(step: number)`, `completeMercuryStartingBuild()`.
- Include in save/load.

### `src/app/core/systems/mercury-starting-build.service.ts` (new, `providedIn: 'root'`)
```ts
@Injectable({ providedIn: 'root' })
export class MercuryStartingBuildService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly eventBus = inject(EventBusService);

  readonly isActive = computed(() => {
    const step = this.gameState.mercuryStartingBuildStep();
    return step > 0 && !this.gameState.mercuryStartingBuildComplete();
  });

  readonly currentStepIndex = this.gameState.mercuryStartingBuildStep;

  readonly currentStepDef = computed(() => {
    const steps = this.data.getMercuryStartingBuildSequence();
    const idx = this.gameState.mercuryStartingBuildStep() - 1;
    return steps[idx] ?? null;
  });

  beginFlow(): void { this.gameState.setMercuryStartingBuildStep(1); }

  advanceStep(): void {
    const steps = this.data.getMercuryStartingBuildSequence();
    const next = this.gameState.mercuryStartingBuildStep() + 1;
    if (next > steps.length) {
      this.completeFlow();
    } else {
      this.gameState.setMercuryStartingBuildStep(next);
    }
  }

  private completeFlow(): void {
    this.gameState.completeMercuryStartingBuild();
    this.eventBus.priorityEventTriggered$.next('mercury_first_days');
  }
}
```

### `src/app/features/mercury/mercury.component.ts` (edit)
- Inject `MercuryStartingBuildService`.
- On Mercury first open (check `gameState.mercuryStartingBuildStep() === 0 && mercuryUnlocked`): call `startingBuildService.beginFlow()` if the zone is already selected, or show zone-select first.
- Pass `startingBuildService.currentStepDef()?.buildingId` as `selectedBuildingId` to the grid during the flow (overrides normal sidebar selection).
- Handle `tileClicked` during flow: if `isActive && placed successfully` → `startingBuildService.advanceStep()`.

### `src/app/features/mercury/mercury.component.html` (edit)
- Add step-indicator overlay: `@if (startingBuild.isActive())` → show step counter + instruction text + building name. Position absolutely over the grid, pointer-events none except for the cancel/redo button.

---

## 4. Gaps & decisions

| Gap | Decision |
|---|---|
| When does Mercury "first open"? | When `gameState.mercuryStartingBuildStep() === 0` AND Mercury is unlocked (`mercuryUnlocked` flag in GameStateService). Set step to 1 on first render of `MercuryComponent`. |
| Landing pad not yet in mercury-buildings.json | Add it. `allowedSlotType: null` (any terrain), 1×1 or 2×2 footprint, zero-cost, narrative description. |
| Zone selection before step 1 | Zone-select already sets `mercuryActiveZone` in state. Starting-build flow waits until zone is selected. If zone is already set (reload), skip zone-select and go straight to step. |
| Culture event `mercury_first_days` not in culture-events.json | Add a placeholder entry. Block 24 owns event rendering; just need the id present in JSON for the state gate. |

---

## 5. Assets

- **Landing pad building**: add `landing_pad` entry to `mercury-buildings.json` with a placeholder SVG at `public/assets/ai/svg/buildings/landing-pad.svg` (a circular landing zone shape, 64×64).
