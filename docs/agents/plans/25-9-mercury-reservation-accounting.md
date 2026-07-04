# Technical Implementation Plan: Block 25-9 — Mercury Reservation Accounting

**Prompt block**: 25-9  
**Date**: 2026-07-04  
**Scope**: Fix the "+500 all then reserve 500" double-count bug; reserved materials must be withheld from the spendable pool.  
**Depends on**: Block 9 (mercury HUD reservation inputs), 25-1 (placement checks must read `available`, not `total`).  
**Depended on by**: Nothing else in Block 25, but correctness here gates all cost checks.

---

## 1. Goal

**Bug**: reserving N of a resource doesn't reduce the available pool — player can reserve and still spend the same units. Fix by introducing a clear `total / reserved / available` model where **available = total − reserved** and all cost checks read `available`.

---

## 2. Architecture

```mermaid
graph TD
  GS[GameStateService\nmercuryResources: total\nmercuryReservations: Record<resourceId, number>] --> AVAIL
  AVAIL[computed: mercuryAvailableResources\n= total - reserved] --> MBS
  AVAIL --> UI[reservation inputs + cost displays]
  MBS[MercuryBuildService\nall cost checks → availableResources] --> GS
  JSON[(mercury-components.json\nreservation → component gating)] --> GS
```

### Key design decisions

- **`mercuryResources`** signal continues to hold the **total** (absolute) amounts. It is the source of truth for how much Mercury has produced overall.
- **New `mercuryReservations` signal** in `GameStateService`: `Record<resourceId, number>` — how much of each resource is reserved for space projects. Default all zeros.
- **New `readonly mercuryAvailableResources = computed(...)` in `GameStateService`**: `{ commonOre: total.commonOre - reservations.commonOre, ... }`. Clamped to `≥ 0`.
- **All spend/placement/queue checks** in `MercuryBuildService` read `mercuryAvailableResources()` instead of `mercuryResources()`. This is the single code change required for cost logic (minimal blast radius).
- **Reservation inputs UI**: the reservation panel in the Mercury HUD already has inputs. Add `setReservation(resourceId, amount)` to `GameStateService`. The input's max value is `Math.min(requestedAmount, available + currentReservation)` — you can't reserve more than you have available.
- **Component gating**: when materials are reserved for a space project, the matching `mercury-components.json` entries become disabled. This dependency is data-driven: add a `"reservationGates": ["commonOre"]` field to each component in `mercury-components.json`. A computed `reservationDisabledComponents` in `GameStateService` returns component ids whose gate resources are fully reserved.
- **Releasing a reservation**: `setReservation(id, 0)` re-enables the component.
- **Save/load**: `mercuryReservations` added to the save payload.

---

## 3. Files changed

### `src/app/core/services/game-state.service.ts` (edit)
- Add `private readonly _mercuryReservations = signal<Record<string, number>>({})`.
- Expose `readonly mercuryReservations`.
- Add `readonly mercuryAvailableResources = computed<ResourceStore>(() => {
    const total = this._mercuryResources();
    const res = this._mercuryReservations();
    return {
      commonOre: Math.max(0, total.commonOre - (res['commonOre'] ?? 0)),
      rareMetals: Math.max(0, total.rareMetals - (res['rareMetals'] ?? 0)),
      polarVolatiles: Math.max(0, total.polarVolatiles - (res['polarVolatiles'] ?? 0)),
    };
  })`.
- Add `setReservation(resourceId: string, amount: number): void` — clamps `amount` to `[0, total[resourceId]]`.
- Add `readonly reservationDisabledComponents = computed<string[]>(...)` — components whose `reservationGates` resources are non-zero reserved.
- Include `mercuryReservations` in save/load.

### `src/app/core/systems/mercury-build.service.ts` (edit, minimal)
- Change `_deductCosts()` and `validatePlacement()` to read `this.gameState.mercuryAvailableResources()` instead of `this.gameState.mercuryResources()`.

### `public/data/mercury-components.json` (edit)
- Add `"reservationGates": ["commonOre"]` (or the appropriate resource) to each component entry. Example:
  ```json
  { "id": "odn", ..., "reservationGates": ["rareMetals", "polarVolatiles"] }
  ```
  Components that don't have a resource gate get `"reservationGates": []`.

### `src/app/features/mercury/mercury-hud/` — reservation inputs component (edit, whichever component owns them)
- Bind inputs to `mercuryReservations()` signal. `max` attribute = `total - otherReservations`.
- On change: call `gameState.setReservation(resourceId, newValue)`.
- Show `total / available / reserved` triplet for each resource (not just total).
- Show "reserved for <project>" label when a component is disabled.

### `src/app/features/mercury/mercury-hud/sidebar/sidebar.component.ts` (edit)
- Space tab: filter components through `reservationDisabledComponents()`. Show disabled state + reason text.

---

## 4. Gaps & decisions

| Gap | Decision |
|---|---|
| What if total drops below reservation (resources spent)? | `setReservation` clamps to total. If total shrinks below existing reservation (e.g. resources spent elsewhere), `mercuryAvailableResources` returns 0 for that resource — it can't go negative. The reservation remains set; it will "eat" future incoming resources. |
| Reservation panel component name | Grep the codebase for `reservation` to find the existing UI; wire setReservation to it. If it's in the sidebar Space tab, edit there. |
| Components with multiple gate resources | `reservationDisabledComponents`: a component is disabled if ANY of its `reservationGates` has a non-zero reservation. "Locked for a specific resource" — not "all gates must be reserved". |

---

## 5. Tests

- `mercuryAvailableResources` computed: total 200 ore, reserved 150 → available 50.
- `setReservation(id, 300)` clamped to total 200 → available 0.
- Cost check reads available, not total.
- Reserve → available drops → placement correctly shows "insufficient materials".
