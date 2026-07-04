# Technical Implementation Plan: Block 25-11 — Mercury Multi-Launchpad

**Prompt block**: 25-11  
**Date**: 2026-07-04  
**Scope**: Launch pad as a repeatable building; parallel shipping throughput scales with pad count.  
**Depends on**: 25-1 (placement validation), 25-5 (overdrive multiplier), 25-6 (power draw per pad), Block 9 (grid buildings, MercuryBuildService).  
**Depended on by**: Block 22 / economy (delivery rate of shipped goods to Mars/Venus/etc.).

---

## 1. Goal

- **Launch pad** is a normal, repeatable Mercury building (footprint, slot type, cost from JSON). Multiple can be placed.
- **Parallel shipping throughput** = `baseThroughputPerPad × padCount × overdrive × power factor`.
- **Visual**: a simple launch animation per pad, plus a throughput readout in the HUD.
- **Integration**: outbound shipments (Dyson panels, terraforming components, etc.) draw from this shared effective-throughput signal.

---

## 2. Architecture

```mermaid
graph TD
  JSON[(mercury-buildings.json\nlaunch_pad entry)] -->|DataService| MBS
  GS[GameStateService\nmercuryBuildings: includes launch pads] --> LS
  GS -->|effectiveDysonMultiplier (25-5)| LS
  GS -->|mercuryLocalPower (25-6)| LS
  LS[new: MercuryLaunchService\neffectiveShippingThroughput computed] --> GS_WRITE[GameStateService\nshipmentRate signal]
  GRID[MercuryGridComponent\nlaunch animation per pad] --> CANVAS
  HUD[MercuryShippingHUDComponent\nnew or embedded in sidebar] --> LS
```

### Key design decisions

- **`launch_pad` building** in `mercury-buildings.json`: `category: "buildings"`, `allowedSlotType: "mass_driver"` (or a new `"launch_pad"` type — see gaps), 2×2 footprint, repeatable (no `maxInstances`), energy draw from JSON.
- **`MercuryLaunchService`** (new, `providedIn: 'root'`): a thin service that computes `effectiveShippingThroughput` as a `computed()` signal:
  ```ts
  readonly effectiveShippingThroughput = computed(() => {
    const pads = this.gameState.mercuryBuildings()
      .filter(b => b.buildingId === 'launch_pad').length;
    const base = this.data.getLaunchPadConfig().throughputPerPadPerYear;
    const overdriveMultiplier = this.gameState.effectiveDysonMultiplier(); // 25-5
    const { producedGw, consumedGw } = this.gameState.mercuryLocalPower(); // 25-6
    const powerFactor = producedGw > 0 ? Math.min(1, producedGw / consumedGw) : 1;
    return pads * base * overdriveMultiplier * powerFactor;
  });
  ```
- **Throughput config** in `mercury-buildings.json` (or `mercury-components.json`): the `launch_pad` entry's `effects` array includes `{ "type": "shipping_throughput_per_year", "amount": 10 }`. `DataService` exposes `getLaunchPadConfig()` reading this.
- **`GameStateService`** gains `readonly mercuryShippingThroughput: Signal<number>` — computed or written by `MercuryLaunchService`. Other systems (Dyson delivery, terraforming component flow) read this signal.
- **Launch animation**: in `drawFrame()`, for each placed `launch_pad` building:
  - Compute a per-pad animation phase from `(timestamp / PAD_LAUNCH_INTERVAL_MS + padIndex * 0.3) % 1.0` (stagger each pad by a fraction).
  - When phase in `[0, 0.15]`: draw a small ascending dot (rocket) above the pad tile. Move it upward by `phase * 40` pixels, fading out. Simple `fillRect` or `arc`. No image required.
  - Clamp to `reducedMotion` check — skip if enabled.
- **HUD readout**: a small block in the Mercury sidebar or queue area showing "Shipping: X components/yr — N pads active". Wire to `launchService.effectiveShippingThroughput()`.

---

## 3. Files changed

### `public/data/mercury-buildings.json` (edit)
- Add `launch_pad` building:
```json
{
  "id": "launch_pad",
  "displayName": "Launch Pad",
  "description": "We construct a mass-driver launchpad to ship refined materials into orbit and beyond.",
  "category": "buildings",
  "cost": { "commonOre": 60, "rareMetals": 40, "polarVolatiles": 10 },
  "energyDrawGw": 8,
  "buildTimeYears": 6,
  "repeatable": true,
  "maxInstances": null,
  "unlockCondition": null,
  "placementRule": "flat",
  "allowedSlotType": "mass_driver",
  "footprint": [[0,0],[1,0],[0,1],[1,1]],
  "effects": [{ "type": "shipping_throughput_per_year", "amount": 10 }]
}
```

### `src/app/core/systems/mercury-launch.service.ts` (new, `providedIn: 'root'`)
- Computed `effectiveShippingThroughput` as described above.
- `processYear()` via `effect()`: accumulate shipped units (could tick a shipped-components counter in `GameStateService`).

### `src/app/core/services/game-state.service.ts` (edit)
- Add `readonly mercuryShippingThroughput: Signal<number>` — either a `computed()` that delegates to `MercuryLaunchService.effectiveShippingThroughput()` or simply read by consumers directly from `MercuryLaunchService`.
- Prefer keeping the signal in `MercuryLaunchService` as a `computed()` (it's derived, not stored state). Consumers that need it can inject `MercuryLaunchService`.

### `src/app/core/services/data.service.ts` (edit, minimal)
- Add `getLaunchPadConfig(): { throughputPerPadPerYear: number }` — reads the `effects` entry from the `launch_pad` building JSON.

### `src/app/features/mercury/mercury-grid/mercury-grid.component.ts` (edit)
- Inject `MercuryLaunchService` (or read pad count from `mercuryBuildings()`).
- In `drawFrame(timestamp)`: add `drawLaunchAnimations(timestamp, buildings)` — see above.
- Add `private drawLaunchAnimations(timestamp: number, buildings: PlacedBuilding[]): void`.

### `src/app/features/mercury/mercury-hud/sidebar/sidebar.component.ts` (edit)
- Inject `MercuryLaunchService`.
- Add `readonly shippingThroughput = this.launchService.effectiveShippingThroughput`.

### `src/app/features/mercury/mercury-hud/sidebar/sidebar.component.html` (edit)
- In the Space tab or a footer strip: show "Shipping throughput: {{ shippingThroughput() | number:'1.0-0' }} /yr — {{ padCount() }} pad(s)".

---

## 4. Integration with delivery consumers

Downstream systems (Block 22 terraforming delivery, Dyson component flow) that currently use a fixed shipping rate must be updated to read `mercuryLaunchService.effectiveShippingThroughput()`. This is a **single read point change** — grep for any hardcoded shipping rate constants and replace with the signal.

---

## 5. Gaps & decisions

| Gap | Decision |
|---|---|
| `allowedSlotType: "mass_driver"` — only one `mass_driver` slot in mercury-map.json | The existing `mass_driver` slot hosts the first pad. For additional pads, either add more `mass_driver` slots to the map OR change `allowedSlotType` to `"flat"` and rename the existing slot as a landmark. Prefer: add 2 additional `mass_driver` slots in `mercury-map.json` adjacent to the first. |
| Power factor for launch throughput | When power is overdrawn (25-6), launches slow proportionally. `powerFactor = min(1, producedGw / consumedGw)`. When not overdrawn, factor = 1. |
| Launch animation stuttering with many pads | Stagger phases by pad index so rockets don't all launch simultaneously. Cap at 4 simultaneous animations; beyond that show a throughput counter only. |
| Shipped-component accounting | `MercuryLaunchService.processYear()` decrements `mercuryResources` or increments a `shippedComponents` counter in GameStateService. Defer exact accounting to Block 22 integration. For now, throughput is a rate signal only. |

---

## 6. Assets

- **Launch pad building sprite**: `public/assets/svg/buildings/launch-pad.svg` — a circular launch ring with a central post, 64×64, obvious placeholder. Generate via `create-placeholder-svg`.
- **Rocket animation**: pure canvas drawing (small rect / arc), no image asset needed.
