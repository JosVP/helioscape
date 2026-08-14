# Technical Implementation Plan: Block 25-11 — Mercury Multi-Launchpad

## 1. Architecture & Strategy

### System context

Shipping off Mercury is single-channel. Block 25-11 makes the launch pad a repeatable building so multiple pads can run in parallel, scaling shipping throughput. Throughput is a `computed()` signal: `pads × baseRate × overdrive (25-5) × power factor (25-6)`. Downstream systems (Block 22 terraforming delivery, Dyson component flow) read a single `effectiveShippingThroughput` signal. A simple launch animation per pad provides visual feedback. Depends on 25-1 (placement), 25-5 (overdrive multiplier), 25-6 (power).

### Architecture diagram

```mermaid
graph TD
  JSON[(mercury-buildings.json\nlaunch_pad entry)] --> DS[DataService]
  GS[GameStateService\nmercuryBuildings] --> LS
  GS -->|effectiveDysonMultiplier| LS
  GS -->|mercuryLocalPower| LS
  LS[new: MercuryLaunchService\neffectiveShippingThroughput] --> CONSUMERS
  CONSUMERS[DysonService / TerraformingService\ndelivery rates] --> GS
  GRID[MercuryGridComponent\nlaunch animation per pad] --> CANVAS
  SIDEBAR[sidebar Space tab\nthroughput readout] --> LS
```

### Key design decisions

- **`launch_pad`** in `mercury-buildings.json`: `allowedSlotType: "mass_driver"`, 2×2 footprint, repeatable (`maxInstances: null`). Effects include `{ type: "shipping_throughput_per_year", amount: 10 }`.
- **`MercuryLaunchService`** (new, `providedIn: 'root'`): a thin computed service. `readonly effectiveShippingThroughput = computed(...)` = pad count × base rate × overdrive multiplier × power factor. No mutations — purely derived.
- **Power factor**: `min(1, producedGw / max(consumedGw, 1))`. When under-powered, launches slow proportionally.
- **Launch animation**: per-pad staggered phase = `(timestamp / PAD_LAUNCH_INTERVAL + padIndex * 0.3) % 1.0`. Phase in `[0, 0.15]`: draw a small ascending rect/arc above the pad tile. No image needed — pure canvas. Guarded by `reducedMotion`.
- **Additional `mass_driver` slots**: the current map has one. Add 2 more adjacent `mass_driver` slots to `mercury-map.json` so the building can be placed multiple times.
- **Single throughput read point**: grep for any hardcoded shipping rate constants in `DysonService` / `TerraformingService` and replace with `mercuryLaunchService.effectiveShippingThroughput()` reads.

### Data flow

`MercuryLaunchService.effectiveShippingThroughput` is a `computed()` — recalculated only when `mercuryBuildings`, `effectiveDysonMultiplier`, or `mercuryLocalPower` changes. Consumers inject `MercuryLaunchService` directly (not via `GameStateService`) since this is a derived computation, not stored state.

### Patterns & conventions

- Logic in service; components read + render.
- Throughput as `computed()` / readonly signal.
- Launch timing derived from `timestamp` in RAF — no `setTimeout`, save/load safe.
- RAF resources disposed on destroy.

---

## 2. Subtasks

### Milestone 1 — Data

- [ ] `public/data/mercury-buildings.json` — add `launch_pad` entry: `{ id: "launch_pad", category: "buildings", allowedSlotType: "mass_driver", footprint: [[0,0],[1,0],[0,1],[1,1]], energyDrawGw: 8, buildTimeYears: 6, repeatable: true, maxInstances: null, cost: { commonOre: 60, rareMetals: 40, polarVolatiles: 10 }, effects: [{ type: "shipping_throughput_per_year", amount: 10 }] }`.
- [ ] `public/data/mercury-map.json` — add 2 additional `mass_driver` slots adjacent to the existing one (e.g. `col: 83, row: 82` and `col: 81, row: 84`), same `slotType: "mass_driver"`, `reserved: true`, `startingZone: "zone_3"`.

### Milestone 2 — Service

- [ ] `src/app/core/systems/mercury-launch.service.ts` — new service. `readonly effectiveShippingThroughput = computed(() => { const pads = gameState.mercuryBuildings().filter(b => b.buildingId === 'launch_pad').length; const base = data.getMercuryBuilding('launch_pad')?.effects.find(e => e.type === 'shipping_throughput_per_year')?.amount ?? 0; const mult = gameState.effectiveDysonMultiplier?.() ?? 1; const { producedGw, consumedGw } = gameState.mercuryLocalPower(); const powerFactor = consumedGw > 0 ? Math.min(1, producedGw / consumedGw) : 1; return pads * base * mult * powerFactor; })`.

### Milestone 3 — Integration with consumers

- [ ] `src/app/core/systems/dyson.service.ts` — replace any hardcoded shipping rate with a read of `mercuryLaunchService.effectiveShippingThroughput()` where applicable.
- [ ] Any other services with a hardcoded Mercury shipping constant — switch to the signal.

### Milestone 4 — Launch animation

- [ ] `src/app/features/mercury/mercury-grid/mercury-grid.component.ts` — inject `MercuryLaunchService` (or derive pad list from `mercuryBuildings()` local). Add `private drawLaunchAnimations(timestamp: number, buildings: PlacedBuilding[]): void`. For each `launch_pad` building (by index `i`): phase = `(timestamp / 3000 + i * 0.3) % 1.0`. If `phase < 0.15`: compute tile screen pos, draw small ascending shape (rect 4×10px, y offset `phase * -60`). Opacity `1 - phase / 0.15`. Guarded by `!reducedMotion`.
- [ ] `src/app/features/mercury/mercury-grid/mercury-grid.component.ts` — call `drawLaunchAnimations(timestamp, buildings)` in `drawFrame()` after buildings.

### Milestone 5 — HUD readout

- [ ] `src/app/features/mercury/mercury-hud/sidebar/sidebar.component.ts` — inject `MercuryLaunchService`. Add `readonly shippingThroughput = this.launchService.effectiveShippingThroughput`. Add `readonly padCount = computed(() => this.gameState.mercuryBuildings().filter(b => b.buildingId === 'launch_pad').length)`.
- [ ] `src/app/features/mercury/mercury-hud/sidebar/sidebar.component.html` — in Space tab (or a footer strip): `Shipping: {{ shippingThroughput() | number:'1.0-0' }} /yr — {{ padCount() }} pad(s) active`.

### Milestone 6 — Asset

- [ ] `public/assets/ai/svg/buildings/launch-pad.svg` — circular launch ring, `viewBox 0 0 64 64`, grey/white, `<!-- PLACEHOLDER -->` — `create-placeholder-svg`.

---

## 3. Assets

- [ ] `public/assets/ai/svg/buildings/launch-pad.svg` — launch pad building sprite, `viewBox 0 0 64 64`, circular ring with centre post — `create-placeholder-svg`.

---

## 4. Cross-cutting concerns

### Edge cases & pitfalls

- `effectiveDysonMultiplier` is added by 25-5. Guard with `?? 1` so 25-11 works standalone.
- `producedGw === 0` (no power buildings): power factor defaults to `1` (no penalty when nothing is consuming and nothing is producing — 0/0 case). Guard: `consumedGw > 0 ? min(1, produced/consumed) : 1`.
- More than 4 pads: launch animations stagger by `padIndex * 0.3` — wraps cleanly. Cap displayed animations at 4 simultaneously; beyond that only show the throughput readout to avoid visual clutter.
- `launch_pad` building placed on non-`mass_driver` slot: blocked by 25-1 `validatePlacement()` (`allowedSlotType: "mass_driver"`).

### Save/load

No new state. `effectiveShippingThroughput` is derived from `mercuryBuildings` (already saved). Launch animation is cosmetic and derived from wall-clock time.

### Memory & performance

`MercuryLaunchService` has one `computed()`. No listeners, no RAF, no allocations. Launch animation adds a few canvas operations per pad per frame — negligible.

### Accessibility & motion

`reducedMotion` check suppresses launch animations. Throughput readout in the HUD is the primary feedback channel for keyboard-only users.

---

## 5. Out of scope / deferred

- Terraforming delivery consumers actually consuming the throughput signal — **Block 22**.
- Upgrades to individual launch pad capacity (a per-pad upgrade) — future 25-5 extension.
- Multi-launchpad queue visualisation (one queue slot per pad) — future HUD polish.

---

## 6. Verification

- [ ] `ng build` succeeds (0 errors)
- [ ] `ng test` (Vitest) passes
- [ ] `launch_pad` appears in the Buildings tab; can be placed on a `mass_driver` slot
- [ ] Placing a second pad → throughput readout in the Space tab doubles
- [ ] Overdrive active (25-5) → throughput increases proportionally
- [ ] Power overdraw (25-6) → throughput reduces proportionally
- [ ] Launch animation visible per pad; staggered so pads don't fire simultaneously
- [ ] Enable reduced motion → launch animations disappear
- [ ] Ask the user to playtest multi-pad placement and throughput scaling

---

## 7. References

- GDD: `docs/GDD/economy-logistics.md` (mass driver / ion-drive tug shipping pipeline)
- Architecture: `docs/agents/ARCHITECTURE.md`
- Prompt block: `docs/agents/prompts/25-11-mercury-multi-launchpad.txt`
- Depends on: 25-1 (slot-type validation), 25-5 (overdrive multiplier), 25-6 (power factor)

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

- **Launch pad building sprite**: `public/assets/ai/svg/buildings/launch-pad.svg` — a circular launch ring with a central post, 64×64, obvious placeholder. Generate via `create-placeholder-svg`.
- **Rocket animation**: pure canvas drawing (small rect / arc), no image asset needed.
