# Plan 02 — Catalogue, prerequisites and world milestones

**Depends on:** Plan 01. **Exit:** one coherent, playable catalogue with no dangling ID or
fake prerequisite. Keep the existing layout usable; Plan 05 redraws it. Effects that require
new systems enter the playable catalogue with their owning plans, not with this cutover.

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
