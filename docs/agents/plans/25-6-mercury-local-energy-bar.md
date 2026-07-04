# Technical Implementation Plan: Block 25-6 — Mercury Local Energy Bar

## 1. Architecture & Strategy

### System context

`GameStateService.mercuryLocalPower` already computes `{ producedGw, consumedGw }` from placed buildings but is never rendered. Block 25-6 wires it to a new `MercuryEnergyBarComponent` in the HUD. Depends on Block 9 (HUD structure). Feeds into 25-1 (power headroom as a soft placement warning), 25-4 (miner energy draw contributes to consumed), and 25-5 (overdrive supply contribution).

### Architecture diagram

```mermaid
graph TD
  GS[GameStateService\nmercuryLocalPower: { producedGw, consumedGw }] --> BAR
  BAR[MercuryEnergyBarComponent\nnew, thin, OnPush] --> HUD[mercury-hud]
  MBS[MercuryBuildService\nvalidatePlacement()] -->|optional power headroom reason| MBS
```

### Key design decisions

- **`MercuryEnergyBarComponent`** is a thin display-only component. It reads `gameState.mercuryLocalPower` directly — no logic, no new service injection beyond `GameStateService`.
- **Visual value pattern**: bar fill width = `min(100, consumedGw / max(producedGw, 1) * 100)%`. Set via `--bar-width` CSS custom property. Transition `width 1s linear` (tick-driven).
- **Brownout class**: `isOverdrawn = computed(() => consumedGw > producedGw)`. Add CSS class `energy-bar--overdrawn` → colour shifts to warning token.
- **Soft brownout by default**: `validatePlacement()` emits a `'insufficient_power'` reason (a new non-blocking variant) rather than hard-blocking. A `BLOCK_ON_OVERPOWER = false` constant controls this — set true later if playtest demands it.
- **Miner energy draw**: `_computeMercuryLocalPower()` in `GameStateService` must include miner draw (`mercuryMiners().assignments` total × miner `energyDrawGw`). Wire this now so the bar is accurate once 25-4 lands.
- New tokens: `--color-mercury-power-ok` and `--color-mercury-power-warn` in `styles/tokens.scss`.

### Data flow

`mercuryLocalPower` is a `computed()` in `GameStateService` — no mutation methods. `MercuryEnergyBarComponent` reads it via `inject(GameStateService).mercuryLocalPower`. Display values (`barStyle`, `isOverdrawn`) are `computed()` in the component. Save/load safe (derived from buildings, not stored).

### Patterns & conventions

- Visual value pattern (`--bar-width` CSS var, `1s linear` transition) per ARCHITECTURE.md.
- Tokens only in SCSS; no hardcoded colours.
- Thin template; all derivation in `computed()`.

---

## 2. Subtasks

### Milestone 1 — Tokens

- [ ] `src/styles/tokens.scss` — add `--color-mercury-power-ok: #4aff8a` and `--color-mercury-power-warn: #ff8844` if not already present.

### Milestone 2 — Power model extension

- [ ] `src/app/core/services/game-state.service.ts` — review `_computeMercuryLocalPower()`. Extend to include miner energy draw: `+ sum(assignments[slotId] * miner.energyDrawGw for all assigned slots)`. Read `mercuryMiners()` inside the computation. Read miner `energyDrawGw` from `DataService.getMercuryBuilding('miner')` (or inject from a parameter).

### Milestone 3 — Energy bar component

- [ ] `src/app/features/mercury/mercury-hud/energy-bar/energy-bar.component.ts` — new standalone OnPush component. Injects `GameStateService`. `readonly power = this.gameState.mercuryLocalPower`. `readonly barStyle = computed(...)` (sets `--bar-width`). `readonly isOverdrawn = computed(...)`.
- [ ] `src/app/features/mercury/mercury-hud/energy-bar/energy-bar.component.html` — bar container with fill div `[style]="barStyle()"` and `[class.energy-bar--overdrawn]="isOverdrawn()"`. Show `consumedGw | number:'1.0-1'` / `producedGw | number:'1.0-1'` GW numerics.
- [ ] `src/app/features/mercury/mercury-hud/energy-bar/energy-bar.component.scss` — `--bar-width` var; `width 1s linear` transition; `--color-mercury-power-ok` / `--color-mercury-power-warn` token use.

### Milestone 4 — Soft placement warning

- [ ] `src/app/core/systems/mercury-build.service.ts` — add `'insufficient_power'` to `PlacementReason` union (or as a warning variant). In `validatePlacement()`, after all hard checks: if `BLOCK_ON_OVERPOWER` and adding the building's `energyDrawGw` would exceed `producedGw` → return this reason. Default `BLOCK_ON_OVERPOWER = false`.

### Milestone 5 — HUD wiring

- [ ] The parent HUD component (or `mercury.component.html`) — import `MercuryEnergyBarComponent` and place `<app-mercury-energy-bar>` in the HUD layout (above queue bar or in the resource strip). No additional wiring needed — the component self-connects via `GameStateService`.

---

## 3. Assets

None.

---

## 4. Cross-cutting concerns

### Edge cases & pitfalls

- `producedGw = 0` at game start (no power buildings): `isOverdrawn` will be true immediately. The bar should show "0 / 0 GW" without dividing by zero. Guard: `max(producedGw, 1)` in the `barStyle` computation.
- If miner `energyDrawGw` is not yet in JSON (25-4 adds it): default to 0 — the computation won't double-count.

### Save/load

No new state. `mercuryLocalPower` is derived from `mercuryBuildings` + `mercuryMiners`, both already serialised.

### Memory & performance

One lightweight component, zero listeners, zero RAF. `computed()` only re-evaluates when buildings or miners change.

### Accessibility & motion

Bar uses `role="meter"` with `aria-valuenow`, `aria-valuemin="0"`, `aria-valuemax` set to `producedGw`. Overdrawn state uses both colour and an ⚠ icon (not colour alone) for colorblind accessibility.

---

## 5. Out of scope / deferred

- Hard-block placement when overdrawn (toggle `BLOCK_ON_OVERPOWER = true` after playtest).
- Brownout throttling of production rate when overdrawn — future design decision.
- Overdrive supply contribution — wired in when 25-5 lands (`effectiveDysonMultiplier` can add to produced GW).

---

## 6. Verification

- [ ] `ng build` succeeds (0 errors)
- [ ] `ng test` (Vitest) passes
- [ ] Energy bar visible in the Mercury HUD
- [ ] Place a solar array → produced GW increases, bar fill decreases (less of capacity used)
- [ ] Place buildings with energy draw → consumed GW increases
- [ ] Consumed > produced → bar turns warning colour
- [ ] Start game with no buildings → bar shows 0 / 0 GW without crash
- [ ] Ask the user to playtest energy bar accuracy

---

## 7. References

- Architecture: `docs/agents/ARCHITECTURE.md` (Visual value pattern)
- Prompt block: `docs/agents/prompts/25-6-mercury-local-energy-bar.txt`
- Data: `public/data/mercury-buildings.json` (`energyDrawGw`)

**Prompt block**: 25-6  
**Date**: 2026-07-04  
**Scope**: Wire the existing `mercuryLocalPower` computed signal to a visible energy bar in the Mercury HUD.  
**Depends on**: Block 9 (HUD structure), 09-6 (`mercuryLocalPower` already computed in GameStateService).  
**Depended on by**: 25-1 (power check as optional placement reason), 25-4 (miner energy draw), 25-5 (overdrive modifies supply).

---

## 1. Goal

`GameStateService.mercuryLocalPower` already computes `{ producedGw, consumedGw }` but is never displayed. Build the energy bar component and hook it up, including a brownout state when consumption exceeds supply.

---

## 2. Architecture

```mermaid
graph TD
  GS[GameStateService\nmercuryLocalPower: { producedGw, consumedGw }] --> BAR
  BAR[MercuryEnergyBarComponent\nnew, thin] --> HUD[mercury-hud / resource bar area]
  MBS[MercuryBuildService\nvalidatePlacement()] -->|optional: power headroom check| MBS
```

### Key design decisions

- **`MercuryEnergyBarComponent`** is a new thin component at `src/app/features/mercury/mercury-hud/energy-bar/`. It reads `gameState.mercuryLocalPower()` directly — no logic, no additional service.
- **Visual value pattern**: bar width = `consumedGw / max(producedGw, 1) * 100%`. Set via `--bar-width` CSS custom property. Transition: `width 1s linear` (tick-driven).
- **Brownout state**: `consumedGw > producedGw` → add a CSS class `energy-bar--overdrawn`. Colour shifts from green/blue token to warning amber/red via token-named variables.
- **Brownout behaviour**: when overdrawn, new building placements should warn (not hard-block by default — this keeps the game approachable). `validatePlacement()` from 25-1 can receive a `warnPower = true` reason (separate from `invalid`). The exact behaviour (warn vs block) is configurable via a constant in `MercuryBuildService`.
- **Numeric GW display**: show `consumedGw / producedGw` GW. Use Angular's `DecimalPipe` (already imported in queue-bar).
- **Supply sources**: `mercuryLocalPower` is already computed from placed buildings with negative `energyDrawGw` (generators). Verify the existing logic covers solar arrays + fusion reactor. If miners (25-4) add energy draw, their contribution comes from the miner JSON `energyDrawGw` field via the same `_computeMercuryLocalPower()` private method.

---

## 3. Files changed

### `src/app/features/mercury/mercury-hud/energy-bar/energy-bar.component.ts` (new)
```ts
@Component({
  selector: 'app-mercury-energy-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe],
  templateUrl: './energy-bar.component.html',
  styleUrl: './energy-bar.component.scss',
})
export class MercuryEnergyBarComponent {
  private readonly gameState = inject(GameStateService);

  readonly power = this.gameState.mercuryLocalPower;

  readonly barStyle = computed(() => {
    const { producedGw, consumedGw } = this.power();
    const pct = Math.min(100, producedGw > 0 ? (consumedGw / producedGw) * 100 : 100);
    return { '--bar-width': `${pct}%` };
  });

  readonly isOverdrawn = computed(() => {
    const { producedGw, consumedGw } = this.power();
    return consumedGw > producedGw;
  });
}
```

### `src/app/features/mercury/mercury-hud/energy-bar/energy-bar.component.html` (new)
```html
<div class="energy-bar" [class.energy-bar--overdrawn]="isOverdrawn()">
  <span class="energy-bar__label">Power</span>
  <div class="energy-bar__track">
    <div class="energy-bar__fill" [style]="barStyle()"></div>
  </div>
  <span class="energy-bar__values">
    {{ power().consumedGw | number:'1.0-1' }} / {{ power().producedGw | number:'1.0-1' }} GW
  </span>
</div>
```

### `src/app/features/mercury/mercury-hud/energy-bar/energy-bar.component.scss` (new)
- `.energy-bar__fill { width: var(--bar-width, 0%); transition: width 1s linear; background: var(--color-mercury-power-ok); }`
- `.energy-bar--overdrawn .energy-bar__fill { background: var(--color-mercury-power-warn); }`
- All colours from `tokens.scss` — add tokens if not yet present: `--color-mercury-power-ok: #4aff8a`, `--color-mercury-power-warn: #ff8844`.

### `src/app/styles/tokens.scss` (edit)
- Add `--color-mercury-power-ok` and `--color-mercury-power-warn` if not present.

### `src/app/features/mercury/mercury-hud/` — parent HUD component (edit)
- Import `MercuryEnergyBarComponent` and place `<app-mercury-energy-bar>` in the HUD layout (e.g. above or below the queue bar, or in the resource strip).

### `src/app/core/services/game-state.service.ts` (edit, minimal)
- Review `_computeMercuryLocalPower()`. Ensure miners (from 25-4) `energyDrawGw` from JSON is summed when `mercuryMiners.assignments` has entries. If not yet wired, add: `+ sum of (assignments[slotId] * miner.energyDrawGw)`.

---

## 4. Gaps & decisions

| Gap | Decision |
|---|---|
| `_computeMercuryLocalPower` includes miner draw? | Not yet (miners are 25-4). Add the hook now so the bar is immediately accurate once miners are built. Pass `mercuryMiners()` into the computation. |
| Hard-block placement when overdrawn? | Soft-warn in the placement preview (amber footprint + "insufficient power" label). Hard-block can be toggled with a `BLOCK_ON_OVERPOWER = false` constant — default off for playtest approachability. |
| Brownout effect on production? | Defer game-mechanic brownout throttling (reduce output) to a future iteration. The bar shows the state; the penalty is a design decision to validate with playtest. |

---

## 5. Assets

None.
