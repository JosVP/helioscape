# Technical Implementation Plan: Block 25-5 — Mercury Upgrades Tab & Dyson Overdrive

## 1. Architecture & Strategy

### System context

The Upgrades tab in the Mercury sidebar is empty, and there is no Dyson Overdrive mechanic (Block 9 stub). Block 25-5 adds purchasable upgrades (persistent multipliers from JSON) and a tiered Overdrive toggle (boost Dyson/production output at a per-year resource cost). Depends on Block 9. The `effectiveDysonMultiplier` computed signal produced here feeds into 25-6 (power) and 25-11 (launchpad throughput). Overdrive tiers must be save/load safe (no `setTimeout`).

### Architecture diagram

```mermaid
graph TD
  JSON[(new: mercury-upgrades.json)] -->|DataService| US
  GS[GameStateService\nmercuryPurchasedUpgrades\nmercuryOverdriveTier\nmercuryUpgradeMultipliers\neffectiveDysonMultiplier] --> US
  US[new: MercuryUpgradeService\nbuyUpgrade / setOverdriveTier\nprocessYear penalty] --> GS
  SIDEBAR[MercurySidebarComponent\nUpgrades tab] --> US
  DS[DysonService] -->|reads effectiveDysonMultiplier| GS
```

### Key design decisions

- **New `mercury-upgrades.json`** at `public/data/`. Contains `upgrades[]` (id, name, description, cost, prerequisites, effect) and `overdriveConfig.tiers[]` (tier, dysonMultiplier, penaltyPerYear). All game content from JSON.
- **`GameStateService`** gains: `mercuryPurchasedUpgrades: Signal<string[]>`, `mercuryOverdriveTier: Signal<0|1|2>`, `readonly mercuryUpgradeMultipliers = computed(...)` (aggregates purchased effects into `Record<effectType, number>`), `readonly effectiveDysonMultiplier = computed(...)` (upgrades × overdrive).
- **`MercuryUpgradeService`** (new, `providedIn: 'root'`): `buyUpgrade(id)`, `setOverdriveTier(tier)`, `processYear()` via `effect()` for overdrive penalty. If penalty exceeds available resources, auto-downgrade to tier 0 and emit a toast via `EventBus`.
- **`DysonService`** reads `gameState.effectiveDysonMultiplier()` — a single insertion point.
- Overdrive is a **reversible toggle** (no cooldown for now). Tier persists in saved state.

### Data flow

`buyUpgrade()` checks prereqs + `mercuryAvailableResources()`, deducts, records id in `mercuryPurchasedUpgrades`. `mercuryUpgradeMultipliers` is a `computed()` that folds all purchased effects. `effectiveDysonMultiplier` multiplies `upgradeMultiplier × overdriveTier.dysonMultiplier`. `processYear()` applies the overdrive penalty delta to resources each year.

### Patterns & conventions

- Logic in `MercuryUpgradeService`; sidebar reads signals + calls methods.
- Multipliers as `computed()` / readonly signals — never stored separately.
- Content in JSON. No magic numbers, no `setTimeout`.
- `effect()` + `untracked()` for year-tick reactions.

---

## 2. Subtasks

### Milestone 1 — Data

- [ ] `public/data/mercury-upgrades.json` — create file with `upgrades[]` and `overdriveConfig`. Include at least: `faster_mining` (+25% mining rate), `refinery_yield` (+30%, prereq: faster_mining). Overdrive tiers: 1 (+25%, penalty 5 rareMetals/yr), 2 (+50%, penalty 15 rareMetals/yr + 3 polarVolatiles/yr).
- [ ] `src/app/core/services/data.service.ts` — load `mercury-upgrades.json`. Add `getAllMercuryUpgrades(): MercuryUpgrade[]` and `getOverdriveConfig(): OverdriveConfig`.

### Milestone 2 — Models & state

- [ ] `src/app/core/models/mercury.model.ts` — add `MercuryUpgrade`, `OverdriveConfig`, `OverdriveTier` interfaces.
- [ ] `src/app/core/services/game-state.service.ts` — add `_mercuryPurchasedUpgrades = signal<string[]>([])`, `_mercuryOverdriveTier = signal<0|1|2>(0)`. Expose readonly. Add `readonly mercuryUpgradeMultipliers = computed(...)` and `readonly effectiveDysonMultiplier = computed(...)`. Add mutations: `purchaseUpgrade(id)`, `setOverdriveTier(tier)`. Include both in save/load.

### Milestone 3 — Upgrade service

- [ ] `src/app/core/systems/mercury-upgrade.service.ts` — new service. `buyUpgrade(id): boolean`: validate prereqs from `mercuryPurchasedUpgrades()`, validate cost from `mercuryAvailableResources()`, deduct, call `gameState.purchaseUpgrade(id)`. `setOverdriveTier(tier): void`. `processYear()` via `effect()` + `untracked()`: apply overdrive penalty; if resources insufficient → `setOverdriveTier(0)` + `eventBus.toast$.next('Overdrive offline — insufficient resources')`.
- [ ] `src/app/core/systems/mercury-upgrade.service.spec.ts` — tests: buy upgrade (happy + prereq missing + insufficient resources), overdrive penalty application, auto-downgrade on resource shortage.

### Milestone 4 — Dyson integration

- [ ] `src/app/core/systems/dyson.service.ts` — multiply Dyson panels per year by `gameState.effectiveDysonMultiplier()` in the existing computation.

### Milestone 5 — Upgrades tab UI

- [ ] `src/app/features/mercury/mercury-hud/sidebar/sidebar.component.ts` — inject `MercuryUpgradeService`. Add `readonly upgrades = computed(...)` (all upgrades enriched with `purchased`, `affordable`, `locked`, `lockReason` flags). Add `buyUpgrade(id)`. Add `readonly overdriveTier = gameState.mercuryOverdriveTier`. Add `setOverdrive(tier)`.
- [ ] `src/app/features/mercury/mercury-hud/sidebar/sidebar.component.html` — Upgrades tab: upgrade cards (name, description, cost, badge: Purchased/Locked/Available). Buy button disabled when locked or unaffordable, with reason label. Overdrive section: Off / +25% / +50% buttons, active tier highlighted, penalty per year shown.

---

## 3. Assets

None. Upgrade icons are text placeholders in the tab; proper SVG icons are a styling task.

---

## 4. Cross-cutting concerns

### Edge cases & pitfalls

- Circular prereq chains: validate that JSON prereq ids are resolvable at `DataService` load time (throw a dev-mode error).
- Overdrive penalty when resources drop below the penalty amount mid-year: auto-downgrade before applying partial penalty. Never go below zero.
- `mercuryUpgradeMultipliers` for effect types with no purchased upgrade must default to `1.0` (identity multiplier), not `0`.

### Save/load

`mercuryPurchasedUpgrades` and `mercuryOverdriveTier` serialised in save payload. On load, `effectiveDysonMultiplier` is recomputed from signals — no stored animation state.

### Memory & performance

`mercuryUpgradeMultipliers` is a `computed()` recomputed only when `mercuryPurchasedUpgrades` changes (rare). No performance concern.

### Accessibility & motion

Disabled buttons must have `aria-disabled="true"` and a visible reason (not just greyed out). Overdrive active tier should use both colour and text/icon to convey state (colorblind-safe).

---

## 5. Out of scope / deferred

- Build-queue parallelism upgrade (the upgrade can exist in JSON as `"status": "future"` but has no effect yet).
- Cooldown on overdrive toggle — deferred pending playtest feedback.
- Overdrive visual pulse on the Dyson coverage indicator — future polish.

---

## 6. Verification

- [ ] `ng build` succeeds (0 errors)
- [ ] `ng test` (Vitest) passes
- [ ] Upgrades tab shows upgrade cards with correct locked/available/purchased states
- [ ] Buy an upgrade → status changes to Purchased, multiplier takes effect on resource production
- [ ] Enable Overdrive tier 1 → Dyson panels per year increases by 25%
- [ ] Advance years with Overdrive active → rare metals deducted each year
- [ ] Drain rare metals → Overdrive auto-disables with a notification
- [ ] Save and reload → purchased upgrades and overdrive tier restored
- [ ] Ask the user to playtest the upgrades and overdrive flow

---

## 7. References

- GDD: `docs/GDD/economy-logistics.md`, `docs/GDD/main-gdd.md` (Dyson swarm, production)
- Architecture: `docs/agents/ARCHITECTURE.md`
- Prompt block: `docs/agents/prompts/25-5-mercury-upgrades-overdrive.txt`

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
