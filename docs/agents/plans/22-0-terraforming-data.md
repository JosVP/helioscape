# Technical Implementation Plan: Block 22-0 — Terraforming Data Model & JSON

**Block**: 22-0 | **Lead-developer** plan | **2026-07-03**  
**Depends on**: nothing new — all dependencies exist  
**Unlocks**: 22-1 (service rewrite), and transitively 22-2 through 22-5

---

## 1. Architecture & Strategy

### System context

Block 22-0 is a pure data foundation. It adds one JSON file (`public/data/terraforming.json`) and one
model file (`src/app/core/models/terraforming.model.ts`) — zero runtime Angular code. The existing
`terraforming.service.ts` is **not touched** here; it reads the old flat `CHOICE_RATES` constant
which remains in place until 22-1 rewrites it. The model interfaces are consumed by 22-1 (service),
22-2 (panel UI), 22-3 (phase-event dialog), 22-4 (culture events), and 22-5 (bio composer).

The key design pressure: **single file keyed by `planetId`** (not per-planet files) so cross-planet
dependencies (e.g. Venus nitrogen export → Mars Phase 2, shared Jovian moon pool) are documented in
one place and the service can load the whole graph in one `DataService` call.

### Architecture diagram

```mermaid
graph TD
  JSON[(public/data/terraforming.json)] -->|DataService.loadJson| SVC[TerraformingService — Block 22-1]
  MODEL[terraforming.model.ts] -->|import type| SVC
  MODEL -->|import type| UI[TerraformingPanelComponent — Block 22-2]
  MODEL -->|import type| DIAG[PhaseEventDialogComponent — Block 22-3]
  MODEL -->|import type| CE[CultureEventsService — Block 22-4]
  MODEL -->|import type| BIO[BioEcosystemComposerComponent — Block 22-5]
  INDEX[core/models/index.ts barrel] -->|re-exports| MODEL
```

### Key design decisions

- **Single `terraforming.json`** keyed by `planetId`: avoids multiple HTTP round-trips and makes
  cross-planet flags (carbonate export, shared Jovian moon, nitrogen surplus) self-documenting
  in one place.
- **Earth is a stub**: Earth restoration is already fully modelled in `research-tracks.json`
  (`earth_co2_drawdown`, `earth_soil_restoration`, `earth_ocean_acidification_reversal`). Duplicating
  it here would create two sources of truth. Earth gets `"_stub": true` with empty arrays and a
  `_comment` explaining why.
- **Two-path Venus only**: Wild Venus (Path A, ~117-day solar day) and single Europa Impact (Path B,
  configurable 2–8-day solar day, ~35–50% ocean). **No two-moon / Callisto path** — it is removed from the GDD.
  The `PhasePathVariant` union type reflects this: `'default' | 'wild_venus' | 'europa_impact'`.
- **Opening Decision is a phase of type `'opening_decision'`**: Venus Phase 0 is treated like any
  other phase so the service can apply the same phase-state machine. Its `choices` array has exactly
  two entries (wild / Europa Impact); the service reads the player's pick from `GameStateService`
  `venusSpinPath` signal.
- **`PHASE_CE_IDS` constant eliminated**: The stale constant in `terraforming.service.ts` is replaced
  by `completionCultureEventId` per phase in the JSON. The service rewrite (22-1) removes the
  constant.
- **`debrisHaloOpacity` deferred**: `PlanetVisualParams` does not yet have this field (orrery block
  owns it). The field appears in `VisualTargetSet` as `debrisHaloOpacity?: number` with a
  `_comment` noting it is deferred to the orrery block. The service (22-1) skips unknown
  visual fields gracefully.
- **Visual targets are end-of-phase targets only**: the service lerps from previous target to next
  using `getValueAtYear()`. They are not stored animation state.

### Data flow (runtime — 22-1 onwards)

```
DataService.loadJson<TerraformingData>('terraforming.json')
  → TerraformingService.init()
    → reads GameStateService.planets()[id].terraformingPhase
    → reads GameStateService.venusSpinPath()
    → resolves active TerraformingPhase by id + pathVariant
    → applies conditionTargets via getValueAtYear()
    → applies visualTargets via getValueAtYear()
    → writes back to GameStateService via mutation methods
```

No runtime signal reads happen in 22-0 — this block is pure static data definition.

### Patterns to follow

- `import type` only in model files — no runtime imports.
- Named exports only — no default exports.
- No logic in model files — interfaces and type aliases only.
- All string literals in JSON must match the TypeScript union type values exactly (enforce this
  manually; no schema validation exists yet).
- `_comment` fields in JSON are human-readable notes. The service must ignore unknown fields.

---

## 2. Subtasks

### Milestone 1 — TypeScript model file

- [ ] **`src/app/core/models/terraforming.model.ts`** — Create from scratch.
  - Define all type aliases and interfaces as listed below (§ Full interface list).
  - `import type` only — zero runtime imports.
  - Named exports for every type and interface.
  - Pitfall: `VisualTargetSet` is a `Partial<PlanetVisualParams>` shape but cannot
    `extends PlanetVisualParams` directly (circular dep risk, and `debrisHaloOpacity`
    is not yet on `PlanetVisualParams`). Define it as a standalone interface with the
    same field names — the service casts explicitly in 22-1.
  - No test file — interfaces have no runtime behaviour to test.

#### Full interface list

```ts
export type TerraformingPlanetId = 'mars' | 'venus' | 'earth';
export type PhasePathVariant = 'default' | 'wild_venus' | 'europa_impact';
export type EventSign = 'positive' | 'negative';
export type TerraformingTag = 'naturalist' | 'architect';
export type CompletionCriteriaType = 'progress_fraction' | 'year_elapsed' | 'cross_planet_flag';
export type SliderUnit = 'percent' | 'rate' | 'count';
export type MoonId = 'ganymede' | 'callisto';
export type ResponseTier = 'best' | 'partial' | 'ignore';

export interface TerraformingCost {
  commonOre?: number;
  rareMetals?: number;
  polarVolatiles?: number;
  dysonPercent?: number;        // ongoing Dyson allocation %; 0 if one-time
  mercuryComponents?: number;   // abstract unit matching Mercury build queue
}

export interface CompletionCriteria {
  type: CompletionCriteriaType;
  threshold?: number;           // progress_fraction: 0–1 | year_elapsed: years
  flag?: string;                // cross_planet_flag: flag id
}

// Mirror of PlanetVisualParams fields — only fields that change per phase.
// debrisHaloOpacity is extra (not yet on PlanetVisualParams; orrery block adds it).
export interface VisualTargetSet {
  waterGrowthRadius?: number;
  waterOpacity?: number;
  greenGrowthRadius?: number;
  greenOpacity?: number;
  lavaOpacity?: number;
  lavaHueShift?: number;
  cloudOpacity?: number;
  atmosphereDensity?: number;
  atmosphereColor?: string;
  cloudRotationSpeed?: number;
  axisSpinSpeed?: number;
  cityLightsIntensity?: number;
  debrisHaloOpacity?: number;   // Venus europa_impact Phase 3 only; deferred field
}

export interface PhysicalConditionTargets {
  temperatureCelsius: number;
  pressureAtm: number;
  oceanCoveragePercent: number;
  o2Percent: number;
  co2Percent: number;
  n2Percent: number;
  solarDayEarthDays: number;    // Venus: diverges on europa_impact path
}

export interface TerraformingChoiceCrossEffect {
  type: 'flag_set' | 'duration_modifier' | 'resource_bonus';
  targetPlanet: TerraformingPlanetId;
  targetPhaseId?: string;
  description: string;
  flagId?: string;
  modifier?: number;
}

export interface MoonOption {
  moonIds: MoonId[];
  excludedBy: string[];           // choiceIds that make this unavailable
  commitWindowPhaseId: string;    // phase during which commit must be made
}

export interface TerraformingChoice {
  id: string;
  name: string;
  description: string;
  tag?: TerraformingTag;
  cost: TerraformingCost;
  durationModifier: number;       // 1.0 = no change
  isIrreversible: boolean;
  irreversibilityWarning?: string;
  crossPlanetEffects?: TerraformingChoiceCrossEffect[];
  moonOption?: MoonOption;
  downstreamEffects?: string[];   // human-readable; shown in UI
  availableFromYear?: number;
  setsFlag?: string;
  huntForLifeFlag?: boolean;
}

export interface TerraformingBoost {
  id: string;
  name: string;
  description: string;
  tag?: TerraformingTag;
  cost: TerraformingCost;
  durationAccelerationYears: number;
  applicablePhaseIds: string[];   // explicit list; 'all' is NOT used
  prerequisiteChoiceId?: string;
}

export interface EventResponseOption {
  id: string;
  tier: ResponseTier;
  label: string;
  cost?: TerraformingCost;
  timelineExtensionPercent?: number;
  dysonCostOngoing?: number;
  stateEffect?: Record<string, unknown>;   // service interprets by event id
  availableForFirstYears?: number;
  description: string;
}

export interface TerraformingPhaseEvent {
  id: string;
  name: string;
  description: string;
  sign: EventSign;
  applicableChoiceIds: string[];   // use ['all'] for global events
  triggerWeight: number;
  triggerWindowFraction: number;
  deadlineYears: number;
  responseOptions: EventResponseOption[];
  ignoredEffect: {
    extensionPercent: number;
    description: string;
  };
  cultureEventId?: string;         // CE authored in Block 22-4
}

export interface TerraformingPhase {
  id: string;
  name: string;
  order: number;                   // 0-based; Opening Decision = 0 on Venus
  planetId: TerraformingPlanetId;
  type: 'standard' | 'opening_decision' | 'bio_hook';
  pathVariant?: PhasePathVariant;  // absent = applies to both paths
  narratorDescription: string;
  baseDurationYears: { min: number; max: number };
  completionCriteria: CompletionCriteria;
  completionCultureEventId?: string;
  prerequisitePhaseIds: string[];
  prerequisiteCrossFlags?: string[];
  choices: TerraformingChoice[];
  boosts: TerraformingBoost[];
  events: TerraformingPhaseEvent[];
  visualTargets: Partial<Record<PhasePathVariant, VisualTargetSet>>;
  conditionTargets: Partial<Record<PhasePathVariant, PhysicalConditionTargets>>;
}

export interface SliderParam {
  id: string;
  label: string;
  unit: SliderUnit;
  min: number;
  max: number;
  defaultValue: number;
  step: number;
  affectsPhaseId: string;
  description: string;
}

export interface AlwaysAvailableOption {
  id: string;
  name: string;
  description: string;
  tag?: TerraformingTag;
  cost: TerraformingCost;
  prerequisitePhaseIds?: string[];
  prerequisiteChoiceIds?: string[];
  prerequisiteCrossFlags?: string[];
  effect: string;       // human-readable; service interprets by id
  isRepeatable: boolean;
  isReversible: boolean;
}

export interface TerraformingPlanetData {
  planetId: TerraformingPlanetId;
  openingDecision: TerraformingPhase | null;   // Venus only; null for Mars/Earth
  phases: TerraformingPhase[];
  alwaysAvailable: AlwaysAvailableOption[];
  sliders: SliderParam[];
}

export interface TerraformingData {
  planets: Record<TerraformingPlanetId, TerraformingPlanetData>;
}
```

---

### Milestone 2 — Mars JSON data

- [ ] **`public/data/terraforming.json`** — Create; add the `mars` planet entry.

  **Top-level skeleton:**
  ```jsonc
  {
    "_comment": "Helioscape terraforming data. Source: docs/GDD/terraforming-options.md v5 (two-path Venus: Wild Venus / single Europa Impact). Two-moon Venus path is REMOVED.",
    "planets": { "mars": {...}, "venus": {...}, "earth": {...} }
  }
  ```

  **Mars phases (order 0–4):**

  | `order` | `id` | `name` | `type` | `baseDurationYears` |
  |---|---|---|---|---|
  | 0 | `mars_phase_1_warming` | Warming & Atmosphere | `standard` | `{min:60,max:120}` |
  | 1 | `mars_phase_2_nitrogen` | Nitrogen Import | `standard` | `{min:40,max:120}` |
  | 2 | `mars_phase_3_magnetic` | Magnetic Protection | `standard` | `{min:20,max:35}` |
  | 3 | `mars_phase_4_water` | Water Delivery | `standard` | `{min:40,max:100}` |
  | 4 | `mars_phase_bio` | Biosphere | `bio_hook` | `{min:0,max:0}` |

  Phase 3 (`mars_phase_3_magnetic`): `prerequisitePhaseIds: []` (add-anytime).

  **Choices per phase:**
  - Phase 1: `mars_p1_orbital_lasers`, `mars_p1_statite_mirrors`, `mars_p1_polar_nuclear`
  - Phase 2: `mars_p2_titan_nitrogen`, `mars_p2_venus_export`, `mars_p2_regolith_extraction`
  - Phase 3: `mars_p3_l1_shield`, `mars_p3_equatorial_ring`
  - Phase 4: `mars_p4_captured_moon` (with `moonOption: { moonIds: ['ganymede','callisto'], excludedBy: ['venus_p4_captured_moon'], commitWindowPhaseId: 'mars_phase_2_nitrogen' }`), `mars_p4_asteroid_belt`

  **Boosts:**
  - Phase 1: `mars_boost_sggf_longlived` (architect), `mars_boost_sggf_shortlived` (naturalist), `mars_boost_polar_albedo`
  - Phase 2: `mars_boost_accelerated_processor` (prereq: Choice C)

  **Events — five per phase from the GDD; pitfall — `applicableChoiceIds` must reference real
  choice IDs in the same phase:**
  - Phase 1: `mars_evt_beam_degradation` [A], `mars_evt_dust_storm` [B], `mars_evt_volcanic_sulphur` [C], `mars_evt_cme_strike` [all], `mars_evt_subsurface_volatile` [all]
  - Phase 2: `mars_evt_titan_storm` [A], `mars_evt_venus_disruption` [B], `mars_evt_processor_sinkhole` [C], `mars_evt_nitrogen_sink` [all]
  - Phase 3: `mars_evt_l1_drift` [A], `mars_evt_magnetic_resonance` [B], `mars_evt_cme_construction_gap` [all], `mars_evt_deep_core` [all]
  - Phase 4: `mars_evt_moon_trajectory` [A], `mars_evt_excavation_instability` [A], `mars_evt_composition_mismatch` [B], `mars_evt_ocean_chemistry` [all], `mars_evt_inland_sea` [all]

  **Always-available options:**
  - `mars_aa_magnetic_protection` — add-anytime magnetic Phase 3 shortcut
  - `mars_aa_sggf` — prereq: Phase 1 complete
  - `mars_aa_moon_circularisation` — prereq: Phase 4 captured moon committed
  - `mars_aa_phobos_decision` — prereq: Phase 1 complete; three sub-effects: do_nothing / push_to_stable / mine
  - `mars_aa_laser_redeploy_titan` — prereq: `mars_p1_orbital_lasers` complete
  - `mars_aa_geothermal_drilling` — prereq: `mars_evt_deep_core` positive event fired

  **Sliders:**
  - `mars_slider_extraction_rate` — moon extraction rate for Phase 4 Choice A; `{min:0,max:100,default:50,step:5,unit:'percent'}`

  **Visual targets** — port the existing `PHASE_VISUAL_TARGETS.mars` array from `terraforming.service.ts` as `default` variant end-of-phase values. Phases 0–4 index maps to the five existing array entries.

---

### Milestone 3 — Venus JSON data

- [ ] **`public/data/terraforming.json`** — Add the `venus` planet entry (same file edit).

  **Opening Decision (`type: 'opening_decision'`, `order: 0`):**
  - id: `venus_opening_decision`
  - Two choices only:
    - `venus_od_wild`: `isIrreversible: false`, retains ~117-day solar day. `durationModifier: 1.0`.
    - `venus_od_europa_impact`: `isIrreversible: true`, `setsFlag: 'venus_hunt_for_life_unresolved'`, `huntForLifeFlag: true`. Delivers configurable 2–8 Earth-day solar day and ~35–50% ocean at impact. `availableFromYear: 20`. `irreversibilityWarning`: "Europa is destroyed once the impact trajectory is committed. This is permanent. The Year 100 window closes after that."
  - `completionCriteria: { type: 'progress_fraction', threshold: 1 }` (player picks one choice — 100% immediately)

  **Venus phases:**

  | `order` | `id` | `name` | `pathVariant` | `baseDurationYears` |
  |---|---|---|---|---|
  | 1 | `venus_phase_1_cooling` | Cooling | absent (both paths) | `{min:60,max:90}` Wild / `{min:80,max:120}` Europa; encode as `{min:60,max:120}` — service adjusts by path modifier |
  | 2 | `venus_phase_2_co2_removal` | CO₂ Removal | absent | `{min:55,max:80}` |
  | 3 | `venus_phase_3_wild` | Wild Venus Colonisation | `wild_venus` | narrative |
  | 3 | `venus_phase_3_europa` | Spin Result | `europa_impact` | narrative |
  | 4 | `venus_phase_4_water` | Water Delivery | `wild_venus` | `{min:40,max:110}` |
  | 5 | `venus_phase_bio` | Biosphere | absent | bio_hook |

  Phases 3A and 3B both have `prerequisitePhaseIds: ['venus_phase_2_co2_removal']`; the service
  gates activation on `venusSpinPath` signal.
  Phase 4 has `prerequisitePhaseIds: ['venus_phase_3_wild']`; Europa Impact players skip it.

  **Choices:**
  - Phase 1: `venus_p1_dedicated_mirror` (no Dyson cost), `venus_p1_dyson_redeploy` (ongoing `dysonPercent`). Both combinable — document in `downstreamEffects` that using both yields `durationModifier: 0.85`; the service handles the combination, not the data.
  - Phase 2: `venus_p2_carbonate_seeding` (naturalist, `crossPlanetEffects: [{type:'flag_set', targetPlanet:'mars', flagId:'venus_carbonate_export_available', description:'...'}]`), `venus_p2_co2_tank_depot` (architect). Both set `venus_nitrogen_surplus_available` via `setsFlag` on completion.
  - Phase 3A: `venus_p3a_terminator_rail`, `venus_p3a_stationary_infrastructure`
  - Phase 3B: no choices (narrative phase — record impact result only)
  - Phase 4: `venus_p4_captured_moon` (`moonOption: { moonIds: ['ganymede','callisto'], excludedBy: ['mars_p4_captured_moon'], commitWindowPhaseId: 'venus_phase_3_wild' }`), `venus_p4_asteroid_belt`

  **Boosts:**
  - Phase 1: `venus_boost_vortex_engines`
  - Phase 2: `venus_boost_electrochemical`, `venus_boost_vortex_continued`

  **Events — no `[C]` two-moon events:**
  - Phase 1: `venus_evt_acid_corrosion` [A], `venus_evt_cooling_hotspots` [B], `venus_evt_volcanic_outgassing` [all], `venus_evt_thermal_stratification` [all], `venus_evt_cooling_cascade` [all]
  - Phase 2: `venus_evt_exothermic_hot_zones` [A], `venus_evt_tank_seal_failure` [B], `venus_evt_subsurface_co2_rupture` [all], `venus_evt_geological_survey` [all], `venus_evt_early_nitrogen_separation` [all]
  - Phase 3: `venus_evt_terminator_storm` [A], `venus_evt_microclimate_discovery` [A], `venus_evt_europa_transit_perturbation` [B], `venus_evt_atmospheric_stabilisation` [all]
  - Phase 4: `venus_evt_moon_trajectory` [A], `venus_evt_composition_mismatch` [B], `venus_evt_ocean_chemistry_anomaly` [all], `venus_evt_continental_formation` [all], `venus_evt_extraction_depth` [A]

  **Always-available options:**
  - `venus_aa_daynight_mirrors` — prereq: Phase 2 complete
  - `venus_aa_dyson_shade_adjust` — no prereq; slider-driven; `isReversible: true`
  - `venus_aa_moon_circularisation` — prereq: Phase 4 captured moon committed
  - `venus_aa_cloud_settlement` — prereq: Phase 1 >= 50% OR `venus_evt_thermal_stratification` fired; `isRepeatable: true`; cost: `{ mercuryComponents: 3 }`

  **Special event — cloud settlement buoyancy decision**: Encode as a `TerraformingPhaseEvent` with id
  `venus_evt_cloud_settlement_buoyancy` in Phase 2's `events` array. This gives the service a clean way to
  query it; the UI (22-2) surfaces it separately.

  **Sliders:**
  - `venus_slider_dyson_shade` — `{min:0,max:30,default:0,step:1,unit:'percent',affectsPhaseId:'venus_phase_1_cooling'}`
  - `venus_slider_extraction_rate` — `{min:0,max:100,default:50,step:5,unit:'percent',affectsPhaseId:'venus_phase_4_water'}`

  **Visual targets — per path variant:**
  - Phases 0–2: port existing `PHASE_VISUAL_TARGETS.venus` entries as `default` variant.
  - Phase 3 `wild_venus`: lower water values (`waterOpacity: 0.15`, `waterGrowthRadius: 0.1`).
  - Phase 3 `europa_impact`: higher water (`waterOpacity: 0.5`, `waterGrowthRadius: 0.4`), plus `debrisHaloOpacity: 1.0` (fades to 0 by phase end; deferred field — service ignores until orrery block adds it to `PlanetVisualParams`).
  - Phase 4 `wild_venus`: end-state water from belt/moon delivery (~15–25% coverage).
  - Phase 5 / bio: `default` variant; near-Earth values.

---

### Milestone 4 — Earth stub & barrel export

- [ ] **`public/data/terraforming.json`** — Add the `earth` stub entry:
  ```jsonc
  "earth": {
    "_stub": true,
    "_comment": "Earth restoration is fully modelled in research-tracks.json (earth_co2_drawdown, earth_soil_restoration, earth_ocean_acidification_reversal). No phase engine is needed here — adding one would create two sources of truth.",
    "planetId": "earth",
    "openingDecision": null,
    "phases": [],
    "alwaysAvailable": [],
    "sliders": []
  }
  ```

- [ ] **`src/app/core/models/index.ts`** — Add barrel export:
  ```ts
  export type { ... } from './terraforming.model';
  ```
  Export every named type and interface from the new model file.
  Pitfall: `TerraformingChoice` already exists on `planet.model.ts` (the runtime choice state).
  Rename to avoid collision — use `TerraformingChoiceDefinition` for the new data interface and
  `TerraformingChoiceState` for the existing one in `planet.model.ts`, OR prefix the new export as
  `TfChoice` — **check for the naming collision first** and pick the cleanest rename.

---

## 3. Assets (placeholders)

None. Block 22-0 is data-only.

---

## 4. Cross-cutting concerns

### Naming collision

`planet.model.ts` already exports `TerraformingChoice` (the runtime state interface). The new
model adds another `TerraformingChoice` (the data definition). **Resolve before writing the barrel
export.** Options:
- Rename new data interface to `TerraformingChoiceDefinition` (recommended — clearest intent).
- Rename existing one to `TerraformingChoiceState`.
Pick one and update the barrel and all import sites. Check with `grep_search` before deciding.

### JSON correctness pitfalls

- Every `applicableChoiceIds` array must reference real choice IDs in the same phase (or `['all']`).
  There is no schema validation — verify manually.
- `triggerWeight` values within a single event pool should sum to a round number (1+1+2 = 4, etc.)
  for readability.
- All CE IDs referenced in `cultureEventId` fields must have a note `// to be created in 22-4` —
  either inline in the JSON `_comment` field on that event, or in the top-level `_comment`.
- Venus Phase 3A and 3B both have `order: 3` — the service resolves ambiguity by `pathVariant`.
  The developer must not give them the same `id`.
- `conditionTargets` for Venus Europa Impact phases must reflect post-impact physical end-state:
  configurable 2–8-day solar day, 35–50% ocean coverage, temperature post-cooling.

### Save/load

This block produces only static data loaded at game start — no serialisable state introduced.
The 22-1 service rewrite owns exact-current-schema persistence for its new `GameStateService` fields.

### Performance

`terraforming.json` will be large (~1 500–3 000 lines). It is loaded once on game init by
`DataService`; no lazy loading needed. Keep JSON formatting consistent (2-space indent) to stay
diff-friendly.

---

## 5. Out of scope / deferred

| Topic | Block that owns it |
|---|---|
| `terraforming.service.ts` rewrite | 22-1 |
| `game-state.model.ts` new fields (`JovianMoonState`, `PhaseEventState`, `venusSpinPath`) | 22-1 (via TODO.md GameStateModel entry) |
| Any UI component | 22-2+ |
| `culture-events.json` CE authoring | 22-4 |
| Bio ecosystem composer data | 22-5 |
| `debrisHaloOpacity` on `PlanetVisualParams` | Orrery block |
| `ProbeMissionState` and probe JSON | TODO.md — Block ~07-6 |
| Ganymede magnetosphere gameplay flag | Not in GDD scope for any current block |
| Pluto | Not in GDD scope |

---

## 6. Verification

- [ ] `ng build` succeeds — 0 TypeScript errors
- [ ] `ng test` (Vitest) passes — no regressions; no new spec file needed for this block
- [ ] TypeScript compiler resolves all exports from `core/models/index.ts` without collision
- [ ] Grep `TerraformingChoice` in `planet.model.ts` — confirm naming collision resolved before committing
- [ ] All Venus `[C]` two-moon event IDs absent from the JSON (grep `_two_moon` / `callisto_venus`)
- [ ] `earth` entry present with `_stub: true` and empty arrays
- [ ] Mars Phase 3 `prerequisitePhaseIds` is `[]`
- [ ] Venus Phase 4 `prerequisitePhaseIds` is `['venus_phase_3_wild']`
- [ ] `venus_od_europa_impact` has `isIrreversible: true` and `huntForLifeFlag: true`
- [ ] Ask the user to grep `PHASE_CE_IDS` in `terraforming.service.ts` — must still be present (unchanged until 22-1)

---

## 7. References

- GDD: `docs/GDD/terraforming-options.md` (v5, two-path Venus)
- GDD: `docs/GDD/main-gdd.md`
- Architecture: `docs/agents/ARCHITECTURE.md`
- Prompt block: `docs/agents/prompts/22-0-terraforming-data.txt`
- Existing visual targets to port: `src/app/core/systems/terraforming.service.ts` → `PHASE_VISUAL_TARGETS`
- Existing model to check for naming collision: `src/app/core/models/planet.model.ts` → `TerraformingChoice`
- Barrel: `src/app/core/models/index.ts`
