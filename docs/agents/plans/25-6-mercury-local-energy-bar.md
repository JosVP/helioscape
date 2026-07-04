# Technical Implementation Plan: Block 25-6 — Mercury Local Energy Bar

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
