# Plan 02 — Catalogue, prerequisites and world milestones

**Depends on:** Plan 01. **Exit:** one coherent, playable catalogue with no dangling ID or
fake prerequisite. Keep the existing layout usable; Plan 05 redraws it. Effects that require
new systems enter the playable catalogue with their owning plans, not with this cutover.

**Status:** Implemented. The live catalogue contains 18 entries: the opening action,
13 timed studies, and four automatic milestones. Retained Venus settlement gates still
require their separate readiness and funding checks.

## 02A — Inventory and cutover contract

- Build a before/after reference matrix as part of the change review: ID, kept/renamed/removed,
  source and inbound references, replacement owner, real payoff and regression test. Scan research
  nodes/layout/arcs, culture triggers and fork effects, assets, Mercury palettes/queues, planet
  unlocks and progression, colonization manifests, save completion/active/fork/arc/acknowledgement
  references and fixtures. For each removed phase/project node, prove the equivalent existing
  planet command remains accessible. Update all required references in one merge.
- **Venus gate to resolve before retiring affected nodes:** [Venus data](../../../../public/data/colonization/venus.json)
  and [landing policy](../../../../src/app/core/systems/colonization/colonization-venus-landing.ts)
  still require Cloud Settlement Descent and/or Marine Habitats on live paths. Descent currently
  also applies a terraforming choice. Do not delete both or make conversion free. Confirm whether
  to keep separately useful capability research with actual readiness gates or replace the
  references with an approved funded planetary readiness rule. Keep both paths playable and
  retain the existing gate until its replacement is ready; gate just that removal if needed.
- **World facts to confirm:** Mars ocean can use canonical reached water/phase history only once
  it actually satisfies the approved ocean definition. Verify which completed Mars bio steps
  mean restored soil and established coastal ecosystems; never use map previews, phase entry
  or old zero-year techs. For Venus, bind carbonate underway to the actual
  `venus_p2_carbonate_seeding` processing start, not merely a selected/unfunded route or the
  alternative tank approach. Confirm exact bindings against loaded content before authoring gates.

## 02B — Atomic catalogue and rules pass

- [Research model](../../../../src/app/core/models/research-track.model.ts),
  [catalogue loader](../../../../src/app/core/services/data/research-data.catalog.ts),
  [unlock evaluator](../../../../src/app/core/systems/tech-unlock.rules.ts) and
  [TechTreeService](../../../../src/app/core/systems/tech-tree.service.ts):
  distinguish timed nodes, the opening action and automatic milestones; use an AND of mandatory
  knowledge, an optional explicitly nonempty any-of knowledge group and required world facts.
  Derive freshness/reasons from the same gate evaluation used by commands. Reject dangling,
  duplicate, self and cyclic dependencies, dangling effects and invalid layout/arc references.
  Validate the Active Radiation Shielding rule as `Fusion Science AND First Era Complete AND
  (Mercury Industrial Hardening OR Dyson Panel Hardening)` without adding a playable node yet.
- [Terraforming state reducer](../../../../src/app/core/services/game-state/terraforming-state.reducer.ts)
  and [bio progression](../../../../src/app/core/systems/bio-phase/bio-phase-progression.service.ts):
  project milestone dates from durable owner state. Check live composer completion and
  [authored bio phases](../../../../public/data/bio-phases.json) for references that still directly
  grant tech. Record a missing first-achieved date only at the authoritative successful transition
  via root state. Neither achievements nor findings enter `activeResearch` or masquerade as
  completed tech. Preserve history through skipped years, reset and load; no grant on
  acknowledgment. Use a real Terminator failure for existing 25-year Robust Propulsion; paid
  retrofit remains separate.
- [Research tracks](../../../../public/data/research-tracks.json),
  [layout](../../../../public/data/research-layout.json),
  [arcs](../../../../public/data/research-arcs.json) and
  [culture events](../../../../public/data/culture-events.json): merge the renewables/deuterium/
  ignition ladder into Fusion Science (one ID); keep Fusion Drives' identity so in-scope transport
  readers share it. Until Plan 07 ships, describe the real existing transport behavior.
  Rename Dome Habitat display to Habitat Architecture without gratuitously changing the
  capability ID; verify its claimed sealed-habitat payoff against the existing build/founding
  contracts without adding a mandatory per-module gate. Keep Closed-Loop Life Support and
  Automated Food Systems' land-use choice; neither faction may permanently bar shared
  engineering. Retire filler, numeric
  research transfers and research-driven planet choices only after auditing other consumers of
  the shared `TechEffect` dispatch used by [culture actions](../../../../src/app/core/systems/culture-event-actions.ts).
  Don't break unrelated authored events to remove a research-only rule.
- [Mercury building data](../../../../public/data/mercury-buildings.json),
  [build palette](../../../../src/app/features/mercury/mercury-hud/sidebar/sidebar.component.ts),
  [outpost transaction](../../../../src/app/core/services/game-state/research-outpost-commission-state.transaction.ts)
  and [KardashevService](../../../../src/app/core/systems/kardashev.service.ts): cut reactor,
  outpost and milestone references to Fusion Science together. Reactors stay paid builds;
  outposts still need First Era Complete + Fusion Science + Closed-Loop Life Support. Keep
  unrelated milestones and verify whether a label implies operational fusion when it measures
  knowledge only. Reuse existing assets when their meaning still fits.
- [Save schema](../../../../src/app/core/services/save-schema.ts) and
  [root hydration](../../../../src/app/core/services/game-state/game-state-hydration.ts):
  check current-catalogue references, including pending fork/choice identity, reveal state and
  arc source. If a saved capability ID is not a research node, validate it against its owner
  rather than requiring every `completedTechs` entry in the research catalogue. No translation
  or compatibility defaults. New/revised durations are estimates until accepted as slice tuning.

## Verification

- Add a real-data reference audit to `data-service-research.spec.ts` and
  `culture-event-references.spec.ts`; test missing/cyclic references, mandatory + alternative
  truth table, achieved vs preview state, and invalid saves without state mutation.
- Run `npm test -- --watch=false --include='**/tech-tree*.spec.ts' --include='**/culture-event-references.spec.ts' --include='**/data-service-research.spec.ts'`.
  Also run affected Kardashev, outpost, Venus transition/founding, Terminator, save and hub specs.
  Build. Playtest mission to Fusion Science, funded reactor unlock, both land-use choices and
  independent planet progression without using the slot for achievements.

## Cutover review

The [catalogue](../../../../public/data/research-tracks.json) and
[layout](../../../../public/data/research-layout.json) changed together. Surviving nodes keep
their coordinates. Replacement nodes reuse fitting icons; retired icons and culture templates
were not repurposed for new gameplay.

| Before | After / inbound reference owners | Verified payoff |
| --- | --- | --- |
| `earth_advanced_renewables`, `earth_deuterium_extraction`, `earth_fusion_ignition_theory` | Merge into `earth_fusion_science`; update the [reactor](../../../../public/data/mercury-buildings.json), [Type I](../../../../public/data/kardashev-milestones.json), [outpost transaction](../../../../src/app/core/services/game-state/research-outpost-commission-state.transaction.ts), [culture trigger](../../../../public/data/culture-events.json) and [lens arc](../../../../public/data/research-arcs.json). | 40-year study; reactor requires completion, a valid site, and payment. Outposts still require First Era Complete and Closed-Loop Life Support. Type I condition measures knowledge; lens finding describes feasibility, not deployment. |
| `earth_fusion_drives` | Keep ID and 35-year duration; require Fusion Science. Existing transport reads unchanged. | Existing fusion transport behavior only. Plan 07 owns funded dispatch changes. |
| `earth_dome_habitat`, `venus_cloud_settlement_descent`, `venus_marine_habitats` | Rename the first to Habitat Architecture without changing its ID. Descent requires it; Marine Habitats requires Descent. Keep [Venus manifest](../../../../public/data/colonization/venus.json) and [landing policy](../../../../src/app/core/systems/colonization/colonization-venus-landing.ts) gates; remove the Descent effect targeting a nonexistent terraforming choice. | Habitat Architecture opens Descent research; it never builds a habitat. Existing funded Venus founding and descent paths retain their physical, site and readiness requirements. |
| `earth_automated_food_systems`, `moon_closed_loop_life_support` | Keep both; retain `rewild_freed_land` and `develop_freed_land` and their authored culture triggers. | 25-year food study presents one saved choice and frees the slot. Both choices keep common research open. Life support remains a 35-year study and outpost prerequisite. |
| `mars_ocean_confirmed`, `mars_soil_study_complete`, `mars_coastal_stable` | First ID becomes automatic; replace the other two with `mars_soil_restored` and `mars_coastal_ecosystems_established`. Water completion owns The First Ocean event. [World facts](../../../../src/app/core/services/game-state/research-world-facts.ts) read delivered water and authored bio completion; the arc presenter projects dates. | Finished water delivery and actual ocean volume yield the ocean finding. `mars-bio-2` enables Soil Restoration Network; `mars-bio-3` adds a finding and enables Rewilding alongside Soil Restoration. Previews do not count. |
| `venus_carbonate_process_started` | Replace with automatic `venus_carbonate_processing_underway`; use the funded `venus_p2_carbonate_seeding` start. | Unlocks Atmospheric CO2 Drawdown, then Ocean Acidification Reversal after the study. Preview, failed funding and the tank route do not count. |
| `venus_robust_terminator_propulsion` | Keep ID and real failure prerequisite. | 25-year study. Retrofit still requires a separate paid order, fabrication and delivery. |
| `mars_polar_detonation`, `mars_orbital_mirrors`, `mars_magnetic_umbrella`, `mars_comet_water_delivery`, `mars_biological_seeding` | Retire research copies. [Mars terraforming](../../../../public/data/terraforming.json) owns polar detonations, statite mirrors, L1 shielding, actual water routes and the biosphere handoff. | Planet commands use their existing phase, cost and delivery rules. The old comet tech did not name a live water choice; asteroid and Jovian options remain available in the water phase. |
| `mars_aerogel_domes`, `venus_cloud_settlements` | Retire invalid research-only choice IDs. | Existing Mars founding and the [Venus cloud project](../../../../src/app/core/systems/colonization/venus-cloud-settlement.service.ts) own their respective routes; no replacement research command or free settlement. |
| `venus_orbital_shade_mirror`, `venus_carbonate_sequestration`, `venus_europa_impact` | Retire research copies. [Venus terraforming](../../../../public/data/terraforming.json) owns `venus_p1_dedicated_mirror`, `venus_p2_carbonate_seeding` and `venus_od_europa_impact`. | Existing funded planetary routes remain independent of the research slot. |
| `earth_vertical_megacity`, `earth_arcology_framework`, `earth_subsurface_city`, `earth_planetary_resource_grid`, `earth_geoengineering_bureau`, `earth_neural_digital_integration`, `earth_planetary_coordination_network`, `moon_low_gravity_medicine`, `moon_regolith_construction`, `moon_organism_library_t1`, `moon_radiation_resilience`, `moon_isolation_psychology`, `moon_he3_extraction`, `moon_organism_library_t2` | Remove nodes, layout entries and obsolete links; no alias or silent transfer. | No research-only numerical perk or placeholder gate remains. Later plans own Dense Living, hardening, Earth recovery effects and new projects. |
| Saved completed, active, fork and arc references | [Save and hydration checks](../../../../src/app/core/services/game-state/research-state.validation.ts) use the current catalogue or the actual owner for bio capabilities and outpost findings. Freshness is derived from gate changes and rebased on timeline replacement. | Retired IDs, invented fork tuples and persisted automatic findings are rejected before hydration mutates state. Fresh development saves are required after incompatible cutovers. |

**Verified:** Production build and all 4,402 tests passed across 561 files. The [loader audit](../../../../src/app/core/services/data-service-research.spec.ts)
uses the playable catalogue, layout and science arcs. The [cross-catalogue audit](../../../../src/app/core/systems/culture-event-references.spec.ts)
checks inbound references. [World-gate tests](../../../../src/app/core/systems/tech-tree.world-gates.integration.spec.ts)
cover both saved food choices, funded Venus carbonate start, Mars water delivery and bio
completion, and non-mutating save rejection. The full suite also covers funded outposts,
retained Venus founding/descent, and the Terminator repair/retrofit path.

In the isolated browser, confirmed launch, Fusion Science completion exactly at its
40-year estimate, reactor placement and the logged 40 ore / 60 metals / 10 volatiles purchase,
and no start action on an unachieved world milestone. Two fresh campaigns resolved Rewild and
Develop respectively. Each showed its own culture event and left Fusion Science and Closed-Loop
Life Support available. No autosave was reloaded.

The accelerated development playtest progressed Mars through warming, nitrogen, magnetic
protection and into the biosphere phase via the planet controls. Mars Ocean Confirmed stayed
locked because the accelerated phase completion did not deliver water. On Venus, the dedicated
shade mirror opened CO₂ removal; committing Carbonate Catalyst Seeding dated the automatic
milestone and unlocked Atmospheric CO₂ Drawdown with the research slot still empty.
Development shortcuts accelerated phases and bypassed approach costs in that browser run;
normal funding, delivered water and bio completion are covered by the integration tests.
