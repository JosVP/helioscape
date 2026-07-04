# Technical Implementation Plan: Block 25-9 — Mercury Reservation Accounting

## 1. Architecture & Strategy

### System context

Bug: reserving N units of a resource does not deduct them from the spendable pool — the player can add +500 of everything and then also reserve 500, double-counting. Block 25-9 introduces a `total / reserved / available` model. All cost checks (placement 25-1, queue insert, miner/upgrade costs) must read `available`, not `total`. Depends on Block 9 (reservation inputs UI). Minimal blast radius: one computed signal addition + switching service methods to read `mercuryAvailableResources`.

### Architecture diagram

```mermaid
graph TD
  GS[GameStateService\nmercuryResources: total\nmercuryReservations: Record<id,number>\nmercuryAvailableResources: computed] --> MBS
  MBS[MercuryBuildService\nall cost checks → availableResources] --> GS
  JSON[(mercury-components.json\nreservationGates per component)] --> GS
  UI[reservation inputs HUD] -->|setReservation| GS
  SIDEBAR[Space tab] -->|reservationDisabledComponents| GS
```

### Key design decisions

- **`mercuryResources` stays as the total** (absolute production accumulator). Never change this signal.
- **New `mercuryReservations = signal<Record<string, number>>({})`** in `GameStateService` — how much of each resource is reserved for space projects.
- **`mercuryAvailableResources = computed()`**: `total - reserved`, each key clamped `≥ 0`. This is the single signal all cost checks read.
- **`setReservation(resourceId, amount)`**: clamps `amount` to `[0, total[resourceId]]`. Cannot reserve more than is currently available.
- **Component gating**: add `"reservationGates": ["resourceId", ...]` to each entry in `mercury-components.json`. `readonly reservationDisabledComponents = computed(...)` returns component ids whose gate resources have any non-zero reservation.
- **All cost checks**: `MercuryBuildService._deductCosts()` and `validatePlacement()` switch to read `mercuryAvailableResources()`. `MercuryUpgradeService.buyUpgrade()` (25-5) does the same.

### Data flow

Reservation inputs call `gameState.setReservation(id, amount)`. `mercuryAvailableResources` recalculates. All downstream `computed()` and `validatePlacement()` calls see the updated available values immediately. No mutation of `mercuryResources` — reservation is a view, not a spend.

### Patterns & conventions

- All accounting logic in the service (pure, testable). Components only call `setReservation`.
- No double-counting: `deductCosts` deducts from total, not from available (reservation is not "spent", it's "withheld").
- Dependencies from JSON; no hardcoded resource-to-component mappings.

---

## 2. Subtasks

### Milestone 1 — Data

- [ ] `public/data/mercury-components.json` — add `"reservationGates": ["resourceId", ...]` to each component entry. Components with no gate get `[]`.

### Milestone 2 — State & computed

- [ ] `src/app/core/services/game-state.service.ts` — add `private readonly _mercuryReservations = signal<Record<string, number>>({})`. Expose `readonly mercuryReservations`. Add `readonly mercuryAvailableResources = computed<ResourceStore>(() => { const t = this._mercuryResources(); const r = this._mercuryReservations(); return { commonOre: Math.max(0, t.commonOre - (r['commonOre'] ?? 0)), rareMetals: Math.max(0, t.rareMetals - (r['rareMetals'] ?? 0)), polarVolatiles: Math.max(0, t.polarVolatiles - (r['polarVolatiles'] ?? 0)) }; })`. Add `setReservation(resourceId: string, amount: number): void` (clamped to `[0, total[resourceId]]`). Add `readonly reservationDisabledComponents = computed<string[]>(...)` (reads `mercuryReservations` + `DataService.getAllMercuryComponents()` + `reservationGates`). Include `mercuryReservations` in save/load.

### Milestone 3 — Switch cost checks to available

- [ ] `src/app/core/systems/mercury-build.service.ts` — change `_deductCosts()` to validate against `mercuryAvailableResources()` (not `mercuryResources()`). Keep actual deduction on `mercuryResources` (reservation is not spent, only withheld). Change `validatePlacement()` materials check to read `mercuryAvailableResources()`.

### Milestone 4 — Reservation inputs UI

- [ ] Identify the reservation inputs component (grep for `reservation` in the HUD). Bind input values to `mercuryReservations()` signal. Set `max` attribute to `available + currentReservation` for that resource. On `(change)`: call `gameState.setReservation(resourceId, value)`. Display total / available / reserved triplet for each resource.

### Milestone 5 — Space tab gating

- [ ] `src/app/features/mercury/mercury-hud/sidebar/sidebar.component.ts` — use `gameState.reservationDisabledComponents()` to mark space components as disabled. Add `disabledReason(componentId): string` returning `'Reserved for <project>'` when disabled.
- [ ] `src/app/features/mercury/mercury-hud/sidebar/sidebar.component.html` — Space tab: show disabled state with reason text on gated components.

---

## 3. Assets

None.

---

## 4. Cross-cutting concerns

### Edge cases & pitfalls

- Total drops below existing reservation (resources spent elsewhere): `mercuryAvailableResources` returns 0. The reservation stays set — it will "eat" future incoming resources. This is intentional (the player has committed the reservation).
- `setReservation(id, 999)` when total is 50: clamped to 50. Available = 0.
- `_deductCosts` deducts from `_mercuryResources` (total), not from `_mercuryReservations`. Reservation is a view constraint, not a balance. After deduction, available may become lower — that is correct.
- Upgrading resource totals (future feature): reservation amounts remain unchanged; available updates automatically via `computed()`.

### Save/load

`mercuryReservations` serialised in save payload. On load, `mercuryAvailableResources` recomputes from total and reservations immediately — no drift.

### Memory & performance

`mercuryAvailableResources` is a `computed()` — only re-evaluates when `_mercuryResources` or `_mercuryReservations` changes. Extremely cheap.

### Accessibility & motion

Disabled component buttons must have `aria-disabled="true"` and a visible reason label (not just visually greyed out).

---

## 5. Out of scope / deferred

- Per-project reservation tracking ("reserve 100 ore for Project Ares") — current model is per-resource only.
- Releasing reservations automatically when a space component is launched — future economy feature.

---

## 6. Verification

- [ ] `ng build` succeeds (0 errors)
- [ ] `ng test` (Vitest) passes — accounting tests: total 200 / reserve 150 → available 50; reserve 300 clamped to 200
- [ ] Reserve 100 ore → placement of a building costing 120 ore is blocked (insufficient materials)
- [ ] Reserve all ore → space component in the Space tab shows as disabled with reason
- [ ] Release reservation → component re-enables, placement is valid again
- [ ] Save and reload → reservations persist, available resources correct
- [ ] Ask the user to playtest the +500 / reserve scenario from the bug report

---

## 7. References

- Architecture: `docs/agents/ARCHITECTURE.md` (State architecture — GameStateService)
- Prompt block: `docs/agents/prompts/25-9-mercury-reservation-accounting.txt`
- Data: `public/data/mercury-components.json`, `public/data/resources.json`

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
