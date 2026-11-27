# Plan: 22-4 — Terraforming & Bio Culture Events

**Block**: 22-4 | **Agent**: developer  
**Depends on**: 22-0 (CE IDs referenced in phase events), 22-1 (terraforming engine fires CEs by ID)  
**Can run after**: 22-1 (needs to know which CE IDs the service fires)  
**Note on Block 24**: Block 24 rewrites the CultureEventService trigger-evaluation (the "fires immediately / year-gate bug"). This block authors content and adds state-based trigger metadata. If Block 24 runs first, conform to its trigger schema. If this block runs first, define the schema clearly so 24 can consume it.

---

## Before you start

Read `public/data/culture-events.json` in full — know every existing event ID, its trigger shape, and which ones reference the now-dropped two-moon Venus path.  
Read `src/app/core/models/culture-event.model.ts` — understand the current trigger interface so you can extend it minimally.  
Read `docs/GDD/terraforming-options.md` v5 and `docs/GDD/bio-phase-management.md` for correct numbers and narrator tone.

---

## Files to modify

| File | Action |
|---|---|
| `public/data/culture-events.json` | **Update** — remove/rewrite obsolete events, add new |
| `src/app/core/models/culture-event.model.ts` | **Extend** trigger interface if needed |

No new JSON files. Keep IDs stable wherever events already exist.

---

## Step 1 — Remove / rewrite obsolete Venus two-moon events

Scan all events for references to:
- "two moons" / "two new moons"  
- "Callisto impact" (there is NO Callisto impact — Callisto is a captured sky moon only)
- "Path C" Venus
- Any event implying a second Europa crash or sequential moon crashes

**Action**: remove these events entirely (they were never reachable; no active save will reference them). Do not replace with stubs — just delete.

The single-Europa closure events **stay**: `ce_venus_new_day` (first day-night cycle from Europa impact), Europa Hunt-for-Life closure. Update their descriptions to match the corrected numbers:
- Solar day result: **configurable 2–8 Earth days (prograde)**
- Ocean coverage: **~35–50%**
- Narrator note: "The sun still rises in the west."

---

## Step 2 — Trigger schema extension

Current trigger shape (check `culture-event.model.ts` for the exact field name — it may be `trigger: { type: 'year', year: number }`).

Add a new trigger variant alongside the existing year trigger:

```ts
export interface StateTrigger {
  type: 'state';
  conditions: StateTriggerCondition[];   // ALL must be true (AND)
}

export type StateTriggerCondition =
  | { kind: 'planet_phase'; planetId: string; minPhase: number }
  | { kind: 'phase_id_complete'; planetId: string; phaseId: string }
  | { kind: 'choice_active'; planetId: string; choiceId: string }
  | { kind: 'cross_flag'; flag: string }
  | { kind: 'kardashev_min'; level: number }
  | { kind: 'year_min'; year: number };   // year can still be a condition within state
```

Update `CultureEventTrigger` union type to include `StateTrigger`.

**Do not rewrite** the `CultureEventService` evaluation logic here — that is Block 24. Just define the schema so the data can express it now.

---

## Step 3 — Mars culture events to add/ensure

### Phase start / completion beats

| ID | Trigger | Description |
|---|---|---|
| `ce_mars_warming_begins` | `phase_id_complete: mars (start)` | Narrator: warming has begun. First atmosphere readings. |
| `ce_mars_warming_complete` | `phase_id_complete: mars_phase_1_warming` | Narrator: the atmosphere holds. |
| `ce_mars_nitrogen_complete` | `phase_id_complete: mars_phase_2_nitrogen` | Narrator: we can breathe the air, in a room, for now. |
| `ce_mars_magnetic_active` | `choice_active: mars_p3_l1_shield OR mars_p3_equatorial_ring` | Narrator: the solar wind bends away. |
| `ce_mars_water_first` | 30% of Phase 4 complete | The first pools. No one swam yet. |
| `ce_mars_habitable` | `phase_id_complete: mars_phase_4_water` | Mars is habitable. |

### Choice-commitment beats

| ID | Trigger | Description |
|---|---|---|
| `ce_mars_laser_array_commit` | `choice_active: mars_p1_orbital_lasers` | The arrays are in orbit. The surface will glow. |
| `ce_mars_polar_detonation_commit` | (if this choice exists — check existing events) | Update to match current Phase 1 framing. |
| `ce_mars_titan_pipeline_commit` | `choice_active: mars_p2_titan_nitrogen` | The relay station is queued. Titan in ~10 years. |
| `ce_mars_venus_nitrogen_import` | `cross_flag: venus_nitrogen_surplus_available` + Mars on Phase 2B | Venus is sending us its surplus. |
| `ce_mars_moon_arrives` | `cross_flag: mars_moon_arrived` (set by service when moon enters orbit) | First light from a moon that wasn't there before. |

### Moon cultural CEs (post-Phase 4)

| ID | Trigger | Description |
|---|---|---|
| `ce_mars_children_who_dont_remember` | ~50yr after moon arrives | Second generation. It is simply their moon. |
| `ce_mars_tidal_shore` | First coastal settlement after Phase 4 | Strong tidal patterns. Scientific and poetic. |
| `ce_mars_what_was_in_the_ocean` | Ganymede chosen + hunt flag not resolved | The question no one will answer. |

---

## Step 4 — Venus culture events to add/ensure

### Opening Decision beats

| ID | Trigger | Description |
|---|---|---|
| `ce_venus_wild_chosen` | `choice_active: venus_od_wild` | We will live at the edge of the light. |
| `ce_venus_europa_authorised` | `choice_active: venus_od_europa_impact` | Europa has left Jupiter orbit. There is no recall. |
| `ce_venus_europa_impact_occurs` | `cross_flag: venus_europa_impacted` (service sets at arrival year) | The sky turned white for three days. |
| `ce_venus_new_day` | Phase 3B entry (europa path) | First full day-night cycle. The sun rose in the east. **Configurable 2–8 day solar day.** |

### Phase completion beats

| ID | Trigger | Description |
|---|---|---|
| `ce_venus_cooling_complete` | `phase_id_complete: venus_phase_1_cooling` | The temperature is survivable. Not habitable — survivable. |
| `ce_venus_co2_removal_complete` | `phase_id_complete: venus_phase_2_co2_removal` | The sky is clear. We did not think we would live to see it. |
| `ce_venus_ocean_forming` | 30% Phase 4 progress (Wild Venus) | The first rain on Venus in four billion years. |
| `ce_venus_habitable` | Phase 4/bio start | Venus is habitable. |

### Infrastructure beats

| ID | Trigger | Description |
|---|---|---|
| `ce_venus_first_cloud_settlement` | First cloud settlement built | 50km above the surface. Pressure: 1 atm. Temperature: 75°C. For now, this is home. |
| `ce_venus_cloud_settlement_buoyancy_warn` | Phase 2 >= 70% + cloud settlements > 0 | The atmosphere is thinning. The cities are losing lift. (Triggers the buoyancy decision event in 22-3.) |
| `ce_venus_settlements_landing` | Buoyancy decision: ground option chosen | People who spent their entire lives in the sky, touching ground. |
| `ce_venus_settlements_active_lift` | Buoyancy decision: active lift chosen | The city will float forever. Or until we decide otherwise. |
| `ce_venus_terminator_rail_built` | `choice_active: venus_p3a_terminator_rail` | The city moves at walking pace with the sun. |
| `ce_venus_first_daynight_mirror` | `choice_active: venus_aa_daynight_mirrors` (first activation) | The mirrors angle east. For the first time, Venus has a night. |
| `ce_venus_moon_arrives` | `cross_flag: venus_moon_arrived` | First light from a moon that has never existed here. |

### Hunt for Life (Europa path)

| ID | Trigger | Description |
|---|---|---|
| `ce_venus_hunt_for_life_open` | Europa impact + Year ~50 | The question opens, quietly. We chose to collide with a moon that might have held life. We may never know. |
| `ce_venus_hunt_for_life_unresolved` | Bio phase begins (Europa path) | We built an ocean where an ocean died. The data is gone. Maybe that is an answer. |

---

## Step 5 — Earth restoration CEs

These are triggered by the research track completions (not terraforming phase engine). Coordinate with the existing research track events if any exist.

| ID | Trigger | Description |
|---|---|---|
| `ce_earth_co2_drawdown_begins` | `tech_completed: earth_co2_drawdown` (first milestone) | The atmospheric CO₂ curve bends for the first time in three centuries. |
| `ce_earth_ocean_acidification_reversed` | `tech_completed: earth_ocean_acidification_reversal` | The reefs began returning before anyone expected. |
| `ce_earth_soil_restored` | `tech_completed: earth_soil_restoration` | The topsoil is measured in centimetres now. It used to be millimetres. |

These use `kind: 'cross_flag'` or a tech-completion trigger. Block 24 wires the tech-completion trigger source; for now define them with a `type: 'state'` trigger matching `planet_phase` or `cross_flag` as appropriate.

---

## Step 6 — Bio phase CEs (coordinate with 22-5)

The bio composer (22-5) fires these by ID when milestones are reached. Ensure these events **exist** in `culture-events.json`:

| ID | Milestone |
|---|---|
| `ce_bio_mars_first_seeding` | First organism palette committed on Mars |
| `ce_bio_mars_stable_ecosystem` | Stability threshold crossed (Mars) |
| `ce_bio_mars_open_air` | First open-air life zone (Mars Phase 4 + bio) |
| `ce_bio_mars_second_life` | Fossil discovery — the game never says what it is |
| `ce_bio_venus_first_seeding` | First organism palette committed on Venus |
| `ce_bio_venus_stable_ecosystem` | Stability threshold crossed (Venus) |
| `ce_bio_both_worlds` | Both Mars and Venus have stable ecosystems |

Descriptions in the GDD's narrator voice: calm, precise, first-person plural, no triumphalism.

---

## Narrator voice checklist

Every new or updated event must pass:
- First-person plural present tense: "We can see it from orbit."
- Factual, not melodramatic: "The atmosphere holds." not "We've done the impossible!"
- Numbers match current GDD: Venus solar day configurable 2–8 Earth days, ocean ~35–50% (Europa path), Callisto/Ganymede are captured moons (not crashed)
- No reference to two-moon Venus, Callisto impact, or Path C

---

## Out of scope

- CultureEventService trigger-evaluation rewrite ("only 3 events show" bug) — Block 24
- Terraforming engine (22-1), UI (22-2, 22-3), bio composer UI (22-5)
