# Technical Implementation Plan: Block 25-8 — Mercury Starting-Build Flow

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

- **Landing pad building**: add `landing_pad` entry to `mercury-buildings.json` with a placeholder SVG at `public/assets/svg/buildings/landing-pad.svg` (a circular landing zone shape, 64×64).
