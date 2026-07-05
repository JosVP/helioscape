# Plan: 29-7 — Mercury Building Fixes

**Block**: 29-7 | **Agent**: developer
**Depends on**: 28-1 (mercury batch quick fixes), 28-3 (buildings + components)
**Priority**: HIGH — buildings never complete construction; miner assignment broken; placement bugs

---

## Bugs covered

| # | Finding | Severity |
|---|---|---|
| A | Building placed on grid stays "under construction — 0%" forever; never completes | CRITICAL |
| B | Cannot assign miners to refineries because building never becomes operational | CRITICAL (consequence of A) |
| C | Can place solar arrays on reserved slot positions (refinery, mining, mass driver) | HIGH |
| D | Fusion reactor cannot be placed on its dedicated "fusion reactor site" tile | HIGH |
| E | First 4 buildings placement: no onboarding modals; player has no guidance | MEDIUM |

---

## Bug A — Building construction never completes

### Root cause

`MercuryBuildService.processYear()` only processes the **orbital component queue**
(`mercuryBuildQueue`), NOT the **placed buildings** (`mercuryBuildings`).

```ts
processYear(_year: number): void {
  const queue = this.gameState.mercuryBuildQueue();
  if (queue.length === 0) {
    return;   // <-- exits if no orbital component in queue, ignoring ALL placed buildings
  }
  this.gameState.advanceMercuryBuildProgress();
  // ...
}
```

`PlacedBuilding.buildProgressYears` is never incremented. `updateBuildingStatus()` and
`updateBuildingProgress()` exist in `GameStateService` but are never called by the tick handler.

### Fix

**File**: `src/app/core/systems/mercury-build.service.ts`

In `processYear(_year: number)`, BEFORE the orbital queue processing, add building tick logic:

```ts
processYear(_year: number): void {
  // ---- Tick all under-construction placed buildings ----
  const buildings = this.gameState.mercuryBuildings();
  for (const building of buildings) {
    if (building.status !== 'building') continue;
    const newProgress = building.buildProgressYears + 1;
    if (newProgress >= building.totalBuildYears) {
      this.gameState.updateBuildingStatus(building.id, 'operational');
    } else {
      this.gameState.updateBuildingProgress(building.id, newProgress);
    }
  }

  // ---- Tick orbital component queue ----
  const queue = this.gameState.mercuryBuildQueue();
  if (queue.length === 0) {
    return;
  }
  this.gameState.advanceMercuryBuildProgress();
  const updatedHead = this.gameState.mercuryBuildQueue()[0];
  if (updatedHead && updatedHead.progressYears >= updatedHead.totalYears) {
    this._completeBuild(updatedHead);
    this.gameState.shiftMercuryBuildQueue();
  }
}
```

`updateBuildingStatus()` already calls `_unlockAdjacentSlots()` when status becomes
`'operational'`, so adjacency unlocking happens automatically.

---

## Bug B — Miner assignment to refineries

This is a direct consequence of Bug A — refineries never become `'operational'`, so the
miner assignment guard `(b.status === 'operational')` correctly rejects them.

**Fix**: Once Bug A is fixed, refinery construction will complete, and the existing miner
assignment logic will work. No additional code change required for Bug B.

Verify by building a refinery, waiting `totalBuildYears`, and then trying to assign a miner.

---

## Bug C — Solar arrays placeable on reserved slots

### Root cause

The placement validation logic does not cross-check a building's allowed slot types against the
reserved slot position's required building type. Currently, a slot can have a `reservedFor`
field in the JSON, but the validation only checks `noBuildTiles` (explicit no-build zones).

**File**: `src/app/core/systems/mercury-build.service.ts` — find `canPlaceBuilding()` or
`validatePlacement()` (search for the method that returns true/false for placement at a position).

### Fix

In the placement validation method, add:

```ts
// Check reserved slot constraint
const slot = this.slotByPos.get(`${col},${row}`);
if (slot?.reservedFor) {
  // If the slot is reserved for a specific building type, only that building is allowed.
  if (building.id !== slot.reservedFor) {
    return { allowed: false, reason: 'reserved_slot' };
  }
} else if (slot?.slotType && !building.allowedSlotTypes?.includes(slot.slotType)) {
  // If the slot has a type and the building doesn't support it, deny.
  return { allowed: false, reason: 'wrong_slot_type' };
}
```

**Data**: In `public/data/mercury-map.json` (or wherever slot data lives), each reserved slot
must have a `reservedFor: "fusion_reactor"` (or similar building id) field. Add these for the
reserved slots that currently lack them.

**Data**: In `public/data/mercury-buildings.json`, each building should have an
`allowedSlotTypes?: string[]` field (e.g., `["standard"]` for solar arrays which should NOT
be placed on reserved slots).

---

## Bug D — Fusion reactor can't be placed on fusion reactor site tile

### Root cause
The fusion reactor site tile likely has `reservedFor: "fusion_reactor"` in the map data.
The placement check may fail because `building.id !== slot.reservedFor` — but the building
id in `mercury-buildings.json` may be `"fusion_reactor"` while the slot has a different key,
OR the `unlockCondition` check prevents placement entirely.

### Investigation steps (developer must verify before implementing):
1. Find the fusion reactor entry in `public/data/mercury-buildings.json`. Note its `id`.
2. Find the `fusion_reactor_site` slot in `public/data/mercury-map.json`. Note its `reservedFor` value.
3. Check that the IDs match exactly (case, underscores).

### Fix

Likely fixes (apply whichever matches):
- If IDs don't match: update `reservedFor` in the map JSON to match the building `id`.
- If the placement validation rejects because `unlockCondition !== null`: the validation
  should not apply `unlockCondition` checks for reserved-slot buildings. Add special logic:
  ```ts
  // If this is a reserved slot and the building matches, allow placement regardless of unlock.
  if (slot?.reservedFor === building.id) return { allowed: true };
  ```
- If `allowedSlotTypes` rejects the fusion reactor site: add `"fusion_reactor_site"` to the
  fusion reactor's `allowedSlotTypes` array.

---

## Bug E — First 4 buildings: add onboarding modals

### What is needed
When the player first opens Mercury and starts the initial build sequence (steps 1–4), show:
1. An intro modal explaining Mercury's purpose and that we're building a base.
2. Before each step (1 through 4), a modal showing: building icon, building name, and what it does.
3. Closing the modal keeps the existing "Step X / 4" tooltip shown during placement.

### Data

Add a new section to `public/data/mercury-buildings.json` or a separate
`public/data/mercury-onboarding.json` with per-step modal content:
```json
{
  "intro": {
    "title": "Establishing Mercury Base",
    "body": "Mercury will be our industrial heart. The components we build here — factories, refineries, dyson panels — will power the entire terraforming programme.\n\nWe start with four essential structures delivered from Earth. From there, the base becomes self-sustaining."
  },
  "steps": [
    { "step": 1, "buildingId": "landing_pad", "body": "The landing pad receives components and personnel from Earth. Without it, no materials can arrive." },
    { "step": 2, "buildingId": "mining_station", "body": "The mining station extracts common ore and rare metals from Mercury's crust." },
    { "step": 3, "buildingId": "refinery", "body": "The refinery processes raw ore into usable materials. Assign miners to increase throughput." },
    { "step": 4, "buildingId": "solar_array", "body": "Solar arrays capture Mercury's intense solar energy. All buildings require power to operate." }
  ]
}
```

### Component

Create a new `MercuryOnboardingModalComponent` at:
`src/app/features/mercury/mercury-onboarding-modal/mercury-onboarding-modal.component.ts`

- Use `input.required<{ title: string; body: string; icon?: string }>()` for content.
- `output<void>()` called `confirmed`.
- Show icon (if present), title, body, and a "Got it" button.
- Simple modal styling — no backdrop close (player must read it).

### Trigger in MercuryGridComponent (or parent mercury component)

In the component that manages `mercuryStartingBuildStep`, add an effect:
```ts
effect(() => {
  const step = this.gameState.mercuryStartingBuildStep();
  const complete = this.gameState.mercuryStartingBuildComplete();
  untracked(() => {
    if (complete) return;
    if (step === 0) {
      // Show intro modal
      this._showOnboardingModal('intro');
    } else if (step >= 1 && step <= 4) {
      // Show per-step modal
      this._showOnboardingModal(`step_${step}`);
    }
  });
});
```

Use a signal `onboardingModal = signal<OnboardingContent | null>(null)` to control display.
In the template, `@if (onboardingModal(); as content) { <app-mercury-onboarding-modal ... /> }`.

---

## Verification checklist

1. Place a building on the Mercury grid. Wait `totalBuildYears` game years. **Expected**: building status changes to "operational". The "under construction — 0%" label disappears.
2. Build a refinery (wait for completion). Attempt to assign a miner. **Expected**: assignment succeeds.
3. Try to place a solar array on a reserved refinery slot. **Expected**: placement is blocked with a "reserved slot" reason.
4. Try to place the fusion reactor on the dedicated fusion reactor site. **Expected**: placement is allowed (assuming unlock condition is met or cleared).
5. Open Mercury for the first time on a new game. **Expected**: intro modal appears before any placement. Each step 1–4 shows a step-specific modal before placement. Closing the modal shows the "Step X / 4" tooltip.
6. `ng build` — zero TypeScript errors.
