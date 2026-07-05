# Plan: 29-5 — Moon Capture Phase: Prerequisite for Water Extraction

**Block**: 29-5 | **Agent**: developer
**Depends on**: 26-1 (phase gating), 26-4 (asteroid water mechanics), 29-4 (moon gate flag)
**Priority**: MEDIUM-HIGH — moon water extraction needs a capture phase before extraction unlocks

---

## What is needed

From the playtest finding:
> "before we can [extract water], the player should choose whether it wants to move a watery
> moon towards the orbit of mars or not. moving a moon is another terraforming phase that needs
> to happen before we can extract water from it."

Currently the Asteroid/Moon Extraction Rate control either shows unconditionally or never shows.
A dedicated Mars terraforming phase — "Moon Capture" — must exist:
1. Player chooses which watery moon to redirect to Mars orbit (e.g., Deimos redirect, captured
   asteroid, or a Jovian ice moon redirect).
2. The capture takes X years (from JSON).
3. When complete, the cross-planet flag `moon_captured_mars_orbit` is set.
4. Only then does the Moon Extraction Rate control appear (gated in 29-4).

---

## Files to change

| File | What changes |
|---|---|
| `public/data/terraforming.json` | Add `moon_capture_mars` phase to Mars phases list |
| `src/app/core/systems/terraforming.service.ts` | Handle `moon_capture_mars` phase completion — set cross-planet flag |

---

## Change 1 — Add moon capture phase to Mars terraforming data

**File**: `public/data/terraforming.json`

Find the `mars` planet entry. Find the appropriate phase that precedes water delivery. Add a
new phase entry (or add as a sub-choice of an existing phase). The exact position in the sequence
depends on the existing Mars phase list — insert it before the water delivery phase.

Suggested data structure:
```json
{
  "id": "mars_moon_capture",
  "name": "Moon Capture",
  "order": 3,
  "planetId": "mars",
  "type": "standard",
  "narratorDescription": "Before water can be extracted from an orbital body, it must first be placed in a stable Mars orbit. This requires choosing a source and committing the redirect mission.",
  "baseDurationYears": {
    "min": 15,
    "max": 30
  },
  "completionCriteria": {
    "type": "progress_fraction",
    "threshold": 1.0
  },
  "prerequisitePhaseIds": ["mars_phase_2"],
  "choices": [
    {
      "id": "mars_capture_ice_asteroid",
      "name": "Redirect an Ice Asteroid",
      "description": "Redirect a C-type asteroid from the belt. Lower mass than a moon, but achievable with current Mercury capabilities.",
      "cost": { "mercuryComponents": 2, "rareMetals": 5 },
      "durationModifier": 0.8,
      "setsFlagOnComplete": "moon_captured_mars_orbit",
      "isIrreversible": true
    },
    {
      "id": "mars_capture_jovian_moon",
      "name": "Capture a Jovian Ice Moon",
      "description": "Redirect a small Jovian ice moon (e.g., Himalia). Far more water than an asteroid, but requires 5–10 more years of transit.",
      "cost": { "mercuryComponents": 5, "rareMetals": 12 },
      "durationModifier": 1.3,
      "setsFlagOnComplete": "moon_captured_mars_orbit",
      "isIrreversible": true
    }
  ],
  "boosts": [],
  "events": [],
  "visualTargets": {
    "default": {
      "waterGrowthRadius": 0,
      "waterOpacity": 0,
      "greenGrowthRadius": 0,
      "greenOpacity": 0
    }
  }
}
```

---

## Change 2 — Add `setsFlagOnComplete` and wire in `advancePhase()`

### Why NOT `setsFlag`
`setsFlag` already exists on the choice interface (line 157 of `terraforming.model.ts`) and is
already handled in `applyChoice()`:
```ts
if (choice.setsFlag) {
  this.gameState.setCrossPlanetFlag(planetId, choice.setsFlag);
}
```
This fires **immediately when the player picks the choice** — before the capture phase completes.
Using `setsFlag` for moon capture would make the "Moon Extraction Rate" slider appear while the
capture ship is still in transit. That's wrong.

We need a separate `setsFlagOnComplete?: string` that fires when the **phase advances** (completes).

### Step A — Add the new field to the model

**File**: `src/app/core/models/terraforming.model.ts`

Find the choice interface (search for `setsFlag?`) and add a new field directly after it:
```ts
  setsFlag?: string;
  /** Cross-planet flag to set when the phase containing this choice is completed. */
  setsFlagOnComplete?: string;
```

### Step B — Wire it in `advancePhase()`

**File**: `src/app/core/systems/terraforming.service.ts`

In `advancePhase()`, the method starts at line 482. It has this structure:
```ts
private advancePhase(planetId: string, year: number): void {
  const tf = this.gameState.terraforming()[planetId];
  if (!tf) return;

  const justCompletedPhaseId = tf.currentPhaseId;

  // Mark current phase complete
  this.gameState.markTerraformingPhaseComplete(planetId, justCompletedPhaseId);
  this.gameState.advanceTerraformingPhase(planetId);

  const updatedTf = this.gameState.terraforming()[planetId];
  ...
```

**After** the `this.gameState.advanceTerraformingPhase(planetId)` call and **before** reading
`updatedTf`, add:

```ts
  // Set any phase-completion flags from active choices.
  const justCompletedPhase = this.data
    .getTerraformingPlanet(planetId as TerraformingPlanetId)
    .phases.find((p) => p.id === justCompletedPhaseId);
  for (const choiceId of tf.activeChoiceIds) {
    const choice = justCompletedPhase?.choices.find((c) => c.id === choiceId);
    if (choice?.setsFlagOnComplete) {
      this.gameState.setCrossPlanetFlag(planetId, choice.setsFlagOnComplete);
    }
  }
```

`setCrossPlanetFlag` already exists in `GameStateService`. This change is safe to add for all
phases — if no choice has `setsFlagOnComplete`, the loop is a no-op.

### Step C — Use `setsFlagOnComplete` in the moon capture JSON choices

In the `public/data/terraforming.json` moon capture choices added in Change 1, use
`setsFlagOnComplete` (NOT `setsFlag`):

```json
{
  "id": "mars_capture_ice_asteroid",
  ...
  "setsFlagOnComplete": "moon_captured_mars_orbit",
  "isIrreversible": true
},
{
  "id": "mars_capture_jovian_moon",
  ...
  "setsFlagOnComplete": "moon_captured_mars_orbit",
  "isIrreversible": true
}
```

---

## Change 3 — Display: moon capture phase in the choice panel

No new component needed. The existing `TerraformingChoicePanelComponent` renders choices from
the current phase. When `currentPhaseId === 'mars_moon_capture'`, it will automatically show
the two capture choices. No code change required — the data drives it.

---

## Verification checklist

1. Play Mars to phase 3. **Expected**: "Moon Capture" phase appears with the two choice options.
2. Choose "Redirect an Ice Asteroid". **Expected**: the capture phase begins, progress bar runs.
3. Wait for phase to complete. **Expected**: cross-planet flag `moon_captured_mars_orbit` is set. Terraforming advances to next phase.
4. Open Mars terraforming boost panel. **Expected**: "Moon Extraction Rate" control is NOW visible (gate from 29-4 is satisfied).
5. `ng build` — zero TypeScript errors.
