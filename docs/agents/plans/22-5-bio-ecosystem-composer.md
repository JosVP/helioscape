# Plan: 22-5 — Bio Ecosystem Composer

**Block**: 22-5 | **Agent**: developer + ui-ux-specialist  
**Depends on**: 22-0 (data model), 22-1 (terraforming conditions output), 22-4 (CE IDs to fire)  
**Note**: `public/data/bio-phases.json` and `src/app/core/systems/bio-phase.service.ts` already exist — extend, don't duplicate.

---

## Before you start

Read `public/data/bio-phases.json` — understand its current shape.  
Read `src/app/core/systems/bio-phase.service.ts` — understand what it already computes and exposes.  
Read `src/app/core/models/bio-phase.model.ts` — current interfaces.  
Read `docs/GDD/bio-phase-management.md` — the full design.  
Read `docs/agents/ARCHITECTURE.md` § "Visual value pattern" — stability meter must use it.  
Read `src/app/features/planet-panel/bio-phase/` if it exists — any early component to extend.

---

## Files to create / modify

| File | Action |
|---|---|
| `public/data/bio-phases.json` | **Extend** — add organism palette + composition slot definitions |
| `public/data/bio-organisms.json` | **Create** — organism catalogue (keep separate from phase data for clarity) |
| `src/app/core/models/bio-phase.model.ts` | **Extend** — new interfaces |
| `src/app/core/systems/bio-phase.service.ts` | **Extend** — composer logic methods |
| `src/app/features/planet-panel/bio-phase/ecosystem-composer/ecosystem-composer.component.ts` + `.html` + `.scss` | **Create** |
| `src/app/features/planet-panel/bio-phase/ecosystem-composer/composer-conditions/composer-conditions.component.ts` + `.html` + `.scss` | **Create** — Panel A |
| `src/app/features/planet-panel/bio-phase/ecosystem-composer/composer-slots/composer-slots.component.ts` + `.html` + `.scss` | **Create** — Panel B |
| `src/app/features/planet-panel/bio-phase/ecosystem-composer/composer-palette/composer-palette.component.ts` + `.html` + `.scss` | **Create** — Panel C |
| `src/app/features/planet-panel/bio-phase/bio-phase.component.ts` | **Extend** — mount composer when bio phase active |

---

## Step 1 — Data extension

### `bio-organisms.json` — organism catalogue

Each organism:
```jsonc
{
  "id": "cyanobacteria",
  "name": "Cyanobacteria",
  "tier": "producer",
  "description": "Single-cell photosynthesisers. The oldest terraformers on Earth.",
  "tolerances": {
    "temperatureCelsiusMin": -15,
    "temperatureCelsiusMax": 70,
    "pressureAtmMin": 0.1,
    "o2PercentMin": 0,          // anaerobic capable
    "moistureRequired": true
  },
  "stabilityContribution": 0.15,
  "unlockCondition": {
    "kind": "always"            // or "tech_completed", "phase_id_complete"
  },
  "narratorLine": "They will be here long after we are done."
}
```

Tiers: `"producer"` | `"decomposer"` | `"consumer_herbivore"` | `"consumer_omnivore"` | `"apex"`

Include ~20 organisms across tiers. Port any already in `bio-phases.json`. Coverage examples:
- Producers: cyanobacteria, algae, moss, grass, conifer, deciduous tree
- Decomposers: soil bacteria, fungi, earthworm
- Consumers: insect, small bird, rodent, fish (for ocean worlds), large herbivore, predator

### `bio-phases.json` extension

Add per-planet bio phase entry if not present. Each entry:
```jsonc
{
  "planetId": "mars",
  "prerequisitePhaseId": "mars_phase_4_water",
  "compositionSlots": [
    { "id": "slot_producer_1", "tier": "producer", "required": true },
    { "id": "slot_decomposer_1", "tier": "decomposer", "required": true },
    { "id": "slot_consumer_1", "tier": "consumer_herbivore", "required": false },
    { "id": "slot_consumer_2", "tier": "consumer_omnivore", "required": false },
    { "id": "slot_apex", "tier": "apex", "required": false }
  ],
  "progressionMilestones": [
    { "fraction": 0.1, "cultureEventId": "ce_bio_mars_first_seeding" },
    { "fraction": 0.5, "cultureEventId": "ce_bio_mars_stable_ecosystem" },
    { "fraction": 0.8, "cultureEventId": "ce_bio_mars_open_air" },
    { "fraction": 1.0, "cultureEventId": "ce_bio_mars_second_life" }
  ]
}
```

### New interfaces in `bio-phase.model.ts`

```ts
export type OrganismTier = 'producer' | 'decomposer' | 'consumer_herbivore' | 'consumer_omnivore' | 'apex';

export interface OrganismTolerances {
  temperatureCelsiusMin: number;
  temperatureCelsiusMax: number;
  pressureAtmMin: number;
  o2PercentMin: number;
  moistureRequired: boolean;
}

export interface Organism {
  id: string;
  name: string;
  tier: OrganismTier;
  description: string;
  tolerances: OrganismTolerances;
  stabilityContribution: number;
  unlockCondition: OrganismUnlockCondition;
  narratorLine: string;
}

export interface CompositionSlot {
  id: string;
  tier: OrganismTier;
  required: boolean;
  assignedOrganismId: string | null;   // null = empty
}

export interface PlanetBioComposerState {
  planetId: string;
  slots: CompositionSlot[];
  committed: boolean;
  progressFraction: number;   // 0-1, year-driven once committed
  progressStartYear: number;
  progressDurationYears: number;
  firedMilestoneIds: string[];
}
```

Add `bioComposer: Record<string, PlanetBioComposerState>` to `SerializedGameState` in `game-state.model.ts`.

---

## Step 2 — `BioPhaseService` extension

Add the following pure methods / mutation calls:

```ts
/** Pure: how well does a composition match the current conditions? 0.0–1.0 */
computeStability(
  slots: CompositionSlot[],
  conditions: PhysicalConditionTargets
): number

/** Called when player assigns an organism to a slot */
assignOrganism(planetId: string, slotId: string, organismId: string): void

/** Called when player commits the composition */
commitComposition(planetId: string): void

/** Pure: get available organisms for a planet (unlocked + tier matches slot) */
getAvailableOrganisms(planetId: string, tier: OrganismTier): Organism[]
```

`computeStability()` logic:
1. For each filled slot: check organism tolerances vs `conditions` — out of range = 0 contribution; in range = `stabilityContribution`
2. Check tier balance: a required slot that is empty = 0 stability floor
3. Sum contributions, cap at 1.0
4. This is a **pure function** — takes conditions + slots, returns number. No side effects.

`processYear()` extension (in the `effect()` reaction):
- For committed bio phases: advance `progressFraction` based on elapsed years from `progressStartYear` / `progressDurationYears`
- Fire milestone CEs at correct fractions (check `firedMilestoneIds` to avoid re-firing)
- As conditions improve (terraforming continues), stability can rise — the meter reflects this because `computeStability` is called live

---

## Step 3 — UI components

### `EcosystemComposerComponent` (container, ~80 lines)

Mounts when `bioPhase.isActive(planetId)`. Three panels side by side (desktop) or stacked (narrow):

```html
<div class="ecosystem-composer">
  <app-composer-conditions [planetId]="planetId()" />
  <app-composer-slots [planetId]="planetId()" (slotSelected)="onSlotSelected($event)" />
  <app-composer-palette [planetId]="planetId()" [selectedSlot]="selectedSlot()" />
</div>
```

State: `selectedSlot = signal<CompositionSlot | null>(null)` — clicking a slot in Panel B sets this; clicking an organism in Panel C assigns it.

**"Commit" button** at bottom: enabled when `stability() >= 0.5` (minimum viable threshold from GDD). Calls `bioPhaseService.commitComposition(planetId)`. Shows `stability()` value as a `<app-progress-bar>` above the button.

**Post-commit**: replace the three panels with a single `<app-bio-progress>` view showing phase progression (same progress-bar pattern, year-driven).

---

### `ComposerConditionsComponent` — Panel A

Shows current physical conditions for the planet, derived from `terraformingService.getConditions(planetId, year)`:
- Temperature, pressure, ocean%, O₂%, soil richness
- Each condition as a labelled row with a status tag (good/warn/bad vs organism needs)

No interaction — read-only display.

---

### `ComposerSlotsComponent` — Panel B

Shows the `compositionSlots` array for the planet's bio phase.

Each slot:
- Empty: `[+ Add organism]` placeholder, tier label, required badge if `required: true`
- Filled: organism name, tier badge, small tolerance-match indicator (green/amber/red)
- Clicking a slot emits `(slotSelected)` with the slot

Validity check per slot: `bioPhaseService.isOrganismViable(slotId, conditions)` — show amber border if organism is filled but outside tolerance.

---

### `ComposerPaletteComponent` — Panel C

Shows all organisms available for the currently selected slot's tier.

Filter: only show organisms matching `selectedSlot()?.tier`.  
Each organism card:
- Name, tier, `narratorLine`
- Tolerance display (e.g. "-15°C to 70°C") vs current conditions (coloured match/no-match)
- `stabilityContribution` shown as `+X%`
- Clicking assigns organism to the selected slot → calls `bioPhaseService.assignOrganism()`

If no slot selected: show full palette with tier headers, no assignment interaction.

---

## Stability meter

Located in `EcosystemComposerComponent`:

```ts
stability = computed(() =>
  this.bioPhaseService.computeStability(
    this.composerState()?.slots ?? [],
    this.terraformingService.getConditions(this.planetId(), this.gameState.gameYear())
  )
);
```

`<app-progress-bar [value]="stability()" variant="stability" [animated]="true" />`

The `stability` variant in `ProgressBarComponent` already handles the colour transitions (bad/warn/good). As conditions improve over game years (terraforming continues), stability re-derives live — organisms that were out of tolerance become viable without the player touching anything.

Show reasons for instability: a list under the bar, e.g. "Cyanobacteria: above temperature maximum" or "Required decomposer slot empty."

---

## Assets (placeholders)

Organism icons: `public/assets/ai/svg/bio/organisms/{organismId}.svg` — 32×32px, simple coloured shape per tier (producers green, decomposers brown, consumers blue, apex red). Generate with `create-placeholder-svg`. Include an obvious placeholder marker.

Biome background illustration in the composer header: `public/assets/ai/svg/bio/biome-{planetId}.svg` — 480×120px landscape bar. Generate placeholder.

---

## Out of scope

- Terraforming atmosphere/water engine (22-1)
- Terraforming panel (22-2), phase-event dialog (22-3)
- Culture event service rewrite (Block 24)
- Organism research unlock UI (existing tech tree handles this)
