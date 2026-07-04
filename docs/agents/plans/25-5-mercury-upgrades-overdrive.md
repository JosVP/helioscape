# Technical Implementation Plan: Block 25-5 — Mercury Upgrades Tab & Dyson Overdrive

**Prompt block**: 25-5  
**Date**: 2026-07-04  
**Scope**: Upgrades tab UI, upgrade purchase logic, Dyson Overdrive tiers.  
**Depends on**: Block 9 (sidebar, economy pipeline), 09-6 (game state).  
**Depended on by**: 25-6 (overdrive modifies effective power supply), 25-11 (throughput upgrade feeds launchpad).

---

## 1. Goal

Two additions:
1. **Upgrades tab**: purchasable one-time (or stackable) upgrades read from JSON, applied as persistent multipliers.
2. **Dyson Overdrive**: a tiered toggle (`+25%` / `+50%`) that boosts Dyson/production at a cost — reversible, game-year derived, save/load safe.

---

## 2. Architecture

```mermaid
graph TD
  JSON[(new: mercury-upgrades.json\nid, name, cost, prereqs, effect)] -->|DataService| US
  GS[GameStateService\nmercuryUpgrades: purchased[]\noverdriveTier: 0|1|2] --> US
  US[new: MercuryUpgradeService\nbuyUpgrade / setOverdrive] --> GS
  SIDEBAR[MercurySidebarComponent\nUpgrades tab] --> US
  PROD[Production pipeline\nmercuryBuildService / dysonService] --> GS
```

### Key design decisions

- **New JSON file** `public/data/mercury-upgrades.json`: upgrade definitions with `id`, `name`, `description`, `cost`, `prerequisites: string[]`, `effect: { type, value }`. Overdrive tiers defined in a separate `overdriveConfig` section (or as a separate JSON key).
- **`GameStateService`** gains:
  - `readonly mercuryPurchasedUpgrades: Signal<string[]>` — array of purchased upgrade ids.
  - `readonly mercuryOverdriveTier: Signal<0 | 1 | 2>` — `0` = off, `1` = +25%, `2` = +50%.
  - `readonly mercuryUpgradeMultipliers: Signal<Record<effectType, number>>` — a `computed()` that aggregates all purchased upgrade effects into a single multiplier map.
- **New `MercuryUpgradeService`**: `buyUpgrade(id)` (validate prereqs + cost → deduct + record), `setOverdriveTier(tier)` (validate affordability of penalty → update state).
- **Overdrive penalty** is a resource drain per game year (e.g. extra `rareMetals` cost), defined in JSON. Driven by `processYear()` in `MercuryUpgradeService`. No `setTimeout`. Save/load safe (tier persists in state).
- **Production integration**: `DysonService` and `MercuryBuildService` read `mercuryUpgradeMultipliers()` and `mercuryOverdriveTier()` via computed derivation in `GameStateService`. A single `readonly effectiveDysonMultiplier = computed(...)` in `GameStateService` combines upgrades + overdrive.

---

## 3. Files changed

### `public/data/mercury-upgrades.json` (new)
Example structure:
```json
{
  "upgrades": [
    {
      "id": "faster_mining",
      "name": "Enhanced Drilling",
      "description": "Our mining crews extract ore 25% faster.",
      "cost": { "commonOre": 50, "rareMetals": 20, "polarVolatiles": 0 },
      "prerequisites": [],
      "effect": { "type": "mining_rate_multiplier", "value": 1.25 }
    },
    {
      "id": "refinery_yield",
      "name": "Catalytic Processing",
      "description": "Refinery yield increases by 30%.",
      "cost": { "commonOre": 80, "rareMetals": 40, "polarVolatiles": 5 },
      "prerequisites": ["faster_mining"],
      "effect": { "type": "refinery_yield_multiplier", "value": 1.30 }
    }
  ],
  "overdriveConfig": {
    "tiers": [
      { "tier": 1, "label": "+25% Output", "dysonMultiplier": 1.25, "penaltyPerYear": { "rareMetals": 5 } },
      { "tier": 2, "label": "+50% Output", "dysonMultiplier": 1.50, "penaltyPerYear": { "rareMetals": 15, "polarVolatiles": 3 } }
    ]
  }
}
```

### `src/app/core/services/data.service.ts` (edit)
- Load `mercury-upgrades.json`. Expose `getAllMercuryUpgrades()` and `getOverdriveConfig()`.

### `src/app/core/services/game-state.service.ts` (edit)
- Add `private readonly _mercuryPurchasedUpgrades = signal<string[]>([])`.
- Add `private readonly _mercuryOverdriveTier = signal<0|1|2>(0)`.
- Expose readonly signals.
- Add `readonly mercuryUpgradeMultipliers = computed(...)` — aggregates all purchased upgrade effects.
- Add `readonly effectiveDysonMultiplier = computed(...)` — `upgradeMultiplier * overdriveMultiplier`.
- Add mutation methods: `purchaseUpgrade(id)`, `setOverdriveTier(tier)`.
- Include in save/load.

### `src/app/core/systems/mercury-upgrade.service.ts` (new, `providedIn: 'root'`)
- `buyUpgrade(id: string): boolean`: prereqs check, cost check + deduction, record in state.
- `setOverdriveTier(tier: 0|1|2): void`: update state.
- `processYear(year: number): void` (via `effect()`): apply overdrive penalty per year.

### `src/app/features/mercury/mercury-hud/sidebar/sidebar.component.ts` (edit)
- Add `readonly upgrades = computed(...)` — all upgrades, with `purchased`, `affordable`, `locked` flags.
- Add `buyUpgrade(id)` calling `mercuryUpgradeService.buyUpgrade(id)`.
- Add `overdriveTier = this.gameState.mercuryOverdriveTier`.
- Add `setOverdrive(tier)` calling service.

### `src/app/features/mercury/mercury-hud/sidebar/sidebar.component.html` (edit)
- Upgrades tab: list upgrade cards (name, description, cost, status badge: purchased/locked/available). Buy button disabled when unaffordable or locked. Show prereq reason.
- Overdrive section: tier buttons (+25% / +50% / Off). Show current penalty per year. Highlight active tier.

### `src/app/core/systems/dyson.service.ts` (edit, minimal)
- Use `gameState.effectiveDysonMultiplier()` when computing Dyson panels per year.

---

## 4. Gaps & decisions

| Gap | Decision |
|---|---|
| Overdrive cooldown? | GDD says "reversible toggle". No cooldown for now; can be added as a JSON field later. Keep state as `tier: 0|1|2`. |
| Overdrive penalty when resources run out | When penalty exceeds available resources: auto-downgrade to tier 0 and emit a toast via EventBus. Don't silently overdraw. |
| Upgrade that boosts build-queue parallelism | Defer until the queue supports parallel slots; this upgrade can exist in JSON but effect is a no-op until wired. Note in JSON with `"status": "future"`. |

---

## 5. Assets

None. Upgrade icons can be text/emoji placeholders in the tab; proper SVG icons are a styling task.
