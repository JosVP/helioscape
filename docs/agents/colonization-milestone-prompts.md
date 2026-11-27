# Helioscape Colonization Review and Milestone Prompts

> **Historical implementation prompts — superseded for v6 redesign work.**
> Use the [v6 architecture review and smaller implementation plans](plans/colonization-v6/README.md).
> These older prompts describe prototype rules; do not reintroduce strategic leaps, adjacency discounts,
> opaque Self-Sufficiency scores, capital relocation or cloud-to-Terminator conversion from them.

Source documents:

- `C:\Users\jvanpanhuis\Downloads\Helioscape_Colonization_GDD.docx`
- `C:\Users\jvanpanhuis\Downloads\Helioscape_Colonization_Codex_Implementation_Plan.docx`

Use one milestone prompt per fresh chat. Run chats in order. Each prompt assumes earlier milestones may
exist, but tells Codex to verify the repository instead of trusting that assumption.

## Lead review

The design has a sound core. Minerals, Fertility, and Livability stay readable while their interaction
with diminishing returns, thresholds, adjacency, and future projections creates real choices. Mars and
Venus can share one simulation without sharing one narrative arc. Scope guardrails correctly reject a
city-builder, detailed logistics, and individual citizen simulation.

Engineering corrections and decisions:

- Repository rules override the plan's request for save versions and migrations. Development saves use
  the exact current `SerializedGameState` schema. Update reset, serialization, and hydration directly.
- Settlement population must be the authoritative colony population. Keep existing
  `PlanetState.population` synchronized to the settlement total so current Research Power and Kardashev
  conditions work. Do not invent a second independent population system.
- “Mercury materials” must resolve to typed costs in the existing `ResourceStore` (`commonOre`,
  `rareMetals`, `polarVolatiles`). Do not add a vague fourth material currency.
- Store player commitments and historical facts. Derive projections, outputs, tags, costs, and visual
  values where practical. Never persist a second copy of a value that can be calculated safely.
- An expansion that runs for years needs persisted start/end data, not timer state. Progress must derive
  from `gameYear`, including after save/load and speed changes.
- M1 and M4 overlap in the supplied plan. M1 should establish exact state, config, validation, unlocks,
  save/load, and a small deterministic growth kernel. M4 should add full diminishing returns, every
  development stage, regional outputs, Self-Sufficiency, and notifications.
- M2 owns small interactive markers anchored to the focused globe. M5 owns persistent settlement
  footprints, stage decals, contours, infrastructure marks, and night lighting.
- Projection phase labels must map to real authored terraforming phase IDs. Do not hardcode a generic
  Current/Water/Life/Green sequence if current data uses different phases.
- Full Mars content needs split JSON under a colonization data folder and startup validation. Avoid one
  monolithic cross-planet file.
- Venus cloud settlements overlap the live `Venus cloud settlements` TODO. That TODO currently depends on an
  infrastructure health/power decision. Milestone 7 must resolve or explicitly stop on that dependency;
  it must not hide a made-up power model inside colonization.
- Notifications should be one-shot typed events. Persistent colony state belongs in signals, not the
  event bus. Expand the existing notification system instead of building a parallel toast framework.

Recommended provisional product assumptions until a later GDD revision says otherwise:

- No hard population caps. Any displayed “capacity” is a comfort/economic threshold, not a blocker.
- Founding and development commitments reserve settlers immediately and deduct Mercury resources once,
  atomically, when committed.
- Cancel/refund behavior is out of scope until explicitly designed.
- The first founded settlement becomes capital. Later capital relocation is a narrative choice, not an
  automatic result of population rank.
- Conservation becomes actionable only when a region has a real authored biome worth preserving.
- Full Mars content should stay solo-developer sized: roughly 12–16 strategically distinct regions,
  unless repository data or a newer design document supplies a canonical roster.

## Milestone 1 prompt — data, state, persistence, and deterministic foundation

```text
Implement Helioscape Colonization Milestone 1: data, state, persistence, unlock rules, and a deterministic
simulation foundation.

Repository: C:\Users\jvanpanhuis\Projects\helioscape
Design sources:
- C:\Users\jvanpanhuis\Downloads\Helioscape_Colonization_GDD.docx
- C:\Users\jvanpanhuis\Downloads\Helioscape_Colonization_Codex_Implementation_Plan.docx

Before editing, read AGENTS.md, docs/CODE_MAP.md, docs/agents/TODO.md, and the smallest relevant maps in
docs/code-map/. Inspect current code and git status. Preserve unrelated user changes. Treat AGENTS.md and
current repository architecture as authoritative when the implementation plan conflicts with them.

Goal: build a production foundation that later UI milestones can consume. Do not build the full
Colonization UI or surface art in this milestone.

Required work:

1. Add strict colonization models. Cover planet colonization state, authored region definitions,
   per-terraforming-phase projections, settlement state, settlement type, development stage, investment
   preset, and persisted in-progress founding/development commitments. Use stable IDs and exact types.
2. Add split external data under public/data/colonization/. Keep shared tuning separate from Mars and
   Venus data. Include only enough Mars sample data to validate the schema; Milestone 2 may expand it to
   4–6 regions. Do not hardcode gameplay content in TypeScript.
3. Extend DataService through its existing loader/catalog pattern. Add startup validation for unique IDs,
   valid neighbor references, symmetric adjacency, valid projection phase IDs, valid star ranges, valid
   stage thresholds, valid typed Mercury costs, and valid settlement/region references.
4. Add colonization state to the root signal store. Use a focused reducer/helper module instead of adding
   another large block of logic to game-state.service.ts. Expose readonly signals and typed mutation
   methods through the existing state facade pattern.
5. Update current exact-schema reset, serialization, and hydration. Do not add save versions, migrations,
   optional legacy fields, aliases, or old-save defaults.
6. Add a focused root system service that reacts to gameYear through effect() and runs its body in
   untracked(). All growth and commitment progress must be deterministic from persisted state plus
   gameYear. No setTimeout, setInterval, frame-time simulation, or mutable animation progress.
7. Implement config-driven colonization unlock evaluation against real current terraforming state and
   authored IDs. Mars must remain blocked while the orbital-laser path is active and unlock after its
   destructive phase is complete; gentler paths may unlock sealed pioneers earlier if current state can
   represent that safely. Europa-impact Venus must wait until impact stabilization; Wild Venus may unlock
   cloud settlements during early controlled cooling. Put policy IDs and requirements in data.
8. Implement a small, well-tested baseline population-growth kernel and persisted commitment timing, not
   the final balance model. Keep pure calculation functions separate from orchestration. Synchronize each
   planet's aggregate PlanetState.population to its settlement population total through an authoritative
   state mutation path.
9. Provide safe dev-only ways to seed settlers, set settlement population, and inspect unlock/adjacency
   state. Follow the existing debug architecture and do not expose production cheats.
10. Update the smallest relevant code maps for new public models, signals, services, and data catalogs.

Tests and completion checks:

- Unit tests cover validation, unlock gates for both Venus paths and Mars destructive/gentle paths,
  deterministic growth across skipped years, stable in-progress commitment progress, aggregate planet
  population sync, reset, and exact save/load round-trip.
- Same starting state plus same target gameYear produces identical results regardless of tick grouping.
- Projection lookup is read-only and cannot mutate current state.
- No new logic/code file exceeds 200 lines. Do not worsen existing oversized files; split new work.
- Run focused tests, then npm test and npm run build. Fix failures caused by this work.

Non-goals: full allocation UI, full diminishing-return balance, notifications, final Mars roster, visual
footprints, Venus transition choices, culture events, save migration.

Finish with a concise summary of files/architecture changed, tests run, any provisional balance values,
and remaining risks. Do not create a git commit unless asked.
```

## Milestone 2 prompt — Mars playable vertical slice

```text
Implement Helioscape Colonization Milestone 2: a playable Mars vertical slice.

Repository: C:\Users\jvanpanhuis\Projects\helioscape
Design sources:
- C:\Users\jvanpanhuis\Downloads\Helioscape_Colonization_GDD.docx
- C:\Users\jvanpanhuis\Downloads\Helioscape_Colonization_Codex_Implementation_Plan.docx

Before editing, read AGENTS.md, docs/CODE_MAP.md, docs/agents/TODO.md, relevant code maps, and current
Milestone 1 colonization code/data/tests. Inspect git status. Preserve unrelated changes. If Milestone 1
is incomplete, repair only the foundation needed for this slice and report that scope.

Goal: prove the Mars loop with 4–6 authored regions:
select region, compare current value, allocate settlers and Mercury resources, commit, grow, consolidate,
and see an adjacency discount. Keep the focused planet visible throughout.

Required work:

1. Author or finish 4–6 Mars regions in split colonization JSON. Include Elysium, Arcadia, and Borealis
   plus enough neighbors to demonstrate cheap connected expansion, an expensive strategic leap, immediate
   Minerals, and strong future Fertility. Data owns stats, coordinates, adjacency, costs, and labels.
2. Add Colonization as a Mars/Venus-capable planet-panel mode/tab using a focused standalone component.
   Show the tab only for supported worlds and represent locked prerequisites clearly.
3. Add small interactive candidate and settlement markers anchored to stable latitude/longitude on the
   focused Three.js planet. Reuse the existing orrery interaction/render architecture. Markers must remain
   attached during rotation/zoom, work on day and night sides, and not create a second globe renderer.
4. Keep cross-component selection in a small typed UI-state owner. Persistent gameplay state stays in
   GameStateService; one-shot actions may use EventBusService. Do not put economic logic in components.
5. Build a thin right-side colonization panel for selected candidates and settlements. Candidate view:
   name, current Minerals/Fertility/Livability, adjacency, founding cost, establishment years, and locked
   reason. Settlement view: name, population, stage, next threshold, growth state, and consolidate action.
6. Add a stepped settlers control with available total and live effect preview. Add exactly three authored
   Mercury investment presets such as Basic, Standard, and Accelerated. Each preset uses existing typed
   ResourceStore keys and states opportunity cost.
7. Make commit actions atomic. Validate unlock, region, adjacency/leap rules, settlers, resources, and no
   duplicate active commitment before deducting anything. Deduct Mercury resources once; reserve settlers
   once; persist the commitment; disable invalid actions with a specific reason.
8. Implement one development threshold end to end and the authored adjacency discount. Existing settlement
   consolidation must be possible. Do not add hard population caps.
9. Add accessible keyboard selection, focus states, ARIA labels/status, and token-only SCSS. Use BEM names.
10. Update relevant code maps.

Tests and completion checks:

- Unit tests cover affordability, atomic failure, exact deductions, settler reservation, duplicate commit
  prevention, threshold crossing, adjacency discount, and strategic-leap cost.
- Interaction tests cover entering Colonization mode, selecting a globe marker, changing allocation and
  preset, committing a colony, selecting it again, and consolidating it.
- Manual/debug verification confirms markers stay registered while the globe rotates and selection clears
  safely when switching planets/modes.
- Save/load preserves the new colony and any in-progress commitment.
- Run focused tests, npm test, and npm run build.

Non-goals: full projection timeline, final growth curves, full Self-Sufficiency, notification cadence,
persistent surface footprints, full Mars map, Venus cloud gameplay.

Finish with a concise summary, tests, manual checks, provisional data values, and remaining risks. Do not
commit unless asked.
```

## Milestone 3 prompt — current/future projections

```text
Continue with Colonization Milestone 3 from the previously supplied milestone plan.

Treat the completed Milestone 2 implementation, prior document analysis, and earlier architectural decisions in this chat as context. Do not reread the DOCX files unless a design ambiguity requires it. Reinspect only files directly relevant to this milestone and any files changed during Milestone 2.


Goal: let the player compare current Mars conditions with authored future phases without changing time or
simulation state.

Required work:

1. Add a pure projection lookup API that maps colonization projection entries to real authored
   terraforming phase IDs and path variants. Reuse TerraformingLookupService or a focused collaborator;
   do not create a second source of truth for phase progression.
2. Add a compact phase selector/timeline to Colonization mode. Labels and order come from data and include
   only phases relevant to that planet/path. Current is explicit. Selecting a future phase is local UI
   state and never advances time.
3. Update the region panel to show paired current/projected Minerals where relevant, Fertility,
   Livability, biome, coast/submergence flags, and the selected future phase label. Always mark projected
   values as projections.
4. Add subtle temporary globe projection overlays for selected/candidate regions. Prove future coastline
   or submergence can be represented. Keep the base planet readable and avoid a permanent grid.
5. Keep projection calculations read-only. Never copy projected values into current settlement or region
   runtime state. Handle missing projections with a typed unavailable state, not silent fallback to a
   wrong phase.
6. Reset projection selection safely when planet, terraforming path, or Colonization mode changes.
7. Update startup data validation for valid phase IDs, path variants, projection order, and coastline/
   submergence consistency. Update code maps.

Tests and completion checks:

- Unit tests cover current lookup, future lookup, path-specific Venus-ready schema behavior, missing phase,
  future coast/submergence, and proof that lookup does not mutate source state.
- Interaction tests cover changing the phase selector, paired value updates, overlay updates, and reset on
  selection/planet change.
- Projection selection followed by save must not alter serialized gameplay state.
- Run focused tests, npm test, and npm run build.

Non-goals: full Mars data, growth rebalance, persistent settlement decals, Venus settlement transitions.

Finish with summary, tests, phase-mapping decisions, and remaining risks. Do not commit unless asked.
```

## Milestone 4 prompt — full growth, outputs, Self-Sufficiency, and cadence events

```text
Implement Helioscape Colonization Milestone 4: full deterministic growth and economy loop.

Repository: C:\Users\jvanpanhuis\Projects\helioscape
Design sources:
- C:\Users\jvanpanhuis\Downloads\Helioscape_Colonization_GDD.docx
- C:\Users\jvanpanhuis\Downloads\Helioscape_Colonization_Codex_Implementation_Plan.docx

Read AGENTS.md, docs/CODE_MAP.md, docs/agents/TODO.md, relevant maps, and Milestones 1–3 code/tests. Inspect
git status and preserve unrelated changes. Reconcile any provisional Milestone 1 kernel rather than
layering a second growth engine on top.

Goal: complete the strategic math: no hard cap, outward pressure from diminishing returns, inward pull
from thresholds, readable regional output, Self-Sufficiency, and meaningful one-shot notifications.

Required work:

1. Replace the provisional kernel with pure, config-driven calculations for growth ease, diminishing
   returns, development thresholds, establishment/development duration, adjacency/leap modifiers, and
   regional output multipliers. Keep formulas small, named, typed, documented, and unit tested.
2. Support Pioneer, Established, Developed, and Highly Developed stages. Stage derives from population and
   completed investment rules. Threshold crossing must be idempotent.
3. Calculate local industry contribution from Minerals and unlocked development potential. Calculate
   Self-Sufficiency from Fertility, Livability/engineered support, settlement development, and authored
   modifiers. Do not add food, water, cargo, or a regional Science stat.
4. Prefer derived planet output selectors over persisted duplicate totals. If a historical maximum or
   milestone needs persistence, store only that fact. Display clear contributions in the settlement and
   planet Colonization panels.
5. Make local industry materially reduce later colony dependence on Mercury through an authored, bounded
   cost modifier. Keep Mercury's role dominant and make the discount transparent in previews.
6. Generate settlers on a deterministic, low-chore cadence using authored rules. Directed allocations and
   natural settlement growth must remain distinct. Never require yearly rebalancing.
7. Expand typed EventBusService events and the existing NotificationService for: settlers available,
   development threshold reached, adjacent region newly available, material regional projection change,
   and Self-Sufficiency milestone. Emit each event once from persisted transition facts.
8. Synchronize aggregate PlanetState.population from settlement totals and verify current Research Power
   and Kardashev logic consume it. Review the self-sustaining-colony TODO. Remove it from TODO.md only if
   normal gameplay, persistence, and tests now satisfy its acceptance checks.
9. Add debug inspection for formulas, next thresholds, calculated discounts, outputs, and notification
   transition state. Update code maps.

Tests and completion checks:

- Unit tests cover curve monotonicity and bounds, Livability effects, all stage thresholds, output
  multipliers, adjacency and industry discounts, deterministic settler cadence, Self-Sufficiency, skipped
  years, idempotent events, and exact save/load continuity.
- Scenario tests prove three viable choices: nearby cheap expansion, consolidation across a threshold, and
  an expensive future-value leap.
- UI tests prove previews match committed costs/results and output changes remain readable.
- No catastrophic failure or hard regional population cap exists.
- Run focused tests, npm test, and npm run build.

Non-goals: final art, full Mars roster, Venus cloud/transition engines, culture-event prose.

Finish with formulas and config values used, summary, tests, closed/deferred TODOs, and balance risks. Do
not commit unless asked.
```

## Milestone 5 prompt — persistent Mars surface visuals

```text
Implement Helioscape Colonization Milestone 5: persistent surface visuals on the focused 3D globe.

Continue with Colonization Milestone 5 from the previously supplied milestone plan.

Treat the completed Milestone 2 implementation, prior document analysis, and earlier architectural decisions in this chat as context. Do not reread the DOCX files unless a design ambiguity requires it. Reinspect only files directly relevant to this milestone and any files changed during Milestone 4.

Inspect git status. Preserve unrelated changes.

Goal: make colony growth visibly alter Mars while keeping interactive markers separate and legible.

Required work:

1. Add reusable Pioneer, Established, Developed, and Highly Developed surface visual stages attached to
   authored region coordinates/bounds. Use compact decals/overlays, not simulated buildings or thousands
   of DOM nodes.
2. Add optional authored overlays for industrial, agricultural, dense, transport, and protected-edge
   character. Visual selection comes from real region properties, stage, and conservation state.
3. Add persistent urban footprint, fields, road/rail hints, infrastructure marks, and night lighting at an
   appropriate abstraction. Keep the interactive marker layer distinct from footprint art.
4. Add temporary selection/candidate contours that appear only in Colonization mode. Handle back-side
   visibility and depth cleanly. Do not obscure the base planet or leave a permanent board/grid.
5. Derive every time-varying visual from gameYear and persisted gameplay state through pure functions.
   Read signals once into locals at the top of each RAF callback. Do not persist animation state.
6. Keep Three.js work outside economic services. Split focused builders/controllers/disposal helpers so no
   logic file exceeds 200 lines.
7. Dispose all geometries, materials, textures, sprites, observers, and listeners on rebuild/destroy. Avoid
   per-frame allocations where practical.
8. If art is missing, follow .github/skills/create-placeholder-svg and create obvious placeholder SVGs at
   exact consuming paths/sizes. Reuse tokens/style configuration and call placeholders out in the handoff.
9. Update code maps.

Tests and completion checks:

- Pure tests cover state-to-visual-stage/type selection and deterministic year-derived values.
- Component/controller tests cover add/update/remove, selection contour state, planet switch, and cleanup.
- Manual debug checks cover day/night legibility, rotation, zoom, back-side occlusion, save/load, phase
  change, and repeated enter/leave without duplicate resources.
- Compare renderer/resource counts before and after repeated mode/planet cycles where current test hooks
  allow it.
- Run focused tests, npm test, and npm run build.

Non-goals: final production art, full Mars roster, Venus visual families, procedural cities.

Finish with summary, tests, manual visual checks, performance/cleanup evidence, and placeholder asset list.
Do not commit unless asked.
```

## Milestone 6 prompt — full Mars authored content and initial balance

```text
Implement Helioscape Colonization Milestone 6: full Mars authored content, adjacency, projections, and an
initial balance pass.

Repository: C:\Users\jvanpanhuis\Projects\helioscape
Design sources:
- C:\Users\jvanpanhuis\Downloads\Helioscape_Colonization_GDD.docx
- C:\Users\jvanpanhuis\Downloads\Helioscape_Colonization_Codex_Implementation_Plan.docx

Read AGENTS.md, docs/CODE_MAP.md, docs/agents/TODO.md, current colonization data/validators/tests, and
relevant terraforming data. Inspect git status. Preserve unrelated changes. Verify current schema before
authoring; do not reshape working APIs merely to make data entry easier.

Goal: turn the 4–6-region slice into a solo-developer-sized Mars campaign with distinct viable expansion
stories. Default to roughly 12–16 regions unless a newer repository document gives a canonical roster.

Required work:

1. Author a coherent Mars region roster in focused JSON files. Use recognizable Martian geography and
   preserve Elysium, Arcadia, and Borealis examples. Each region needs stable ID, display name, coordinates,
   optional contour bounds, neighbors, current values, per-phase projections, biome/coast/submergence
   flags, and visual variants.
2. Build a connected adjacency graph with no accidental orphans. Include a few explicit costly strategic
   leaps rather than connecting every valuable location cheaply.
3. Create deliberate strategic archetypes: immediate mineral/industry route, future fertile/self-sufficient
   route, high-livability growth route, hostile prestige/engineering route, and at least one conservation
   tension after biology establishes real ecosystems.
4. Align projections with actual Mars terraforming phases and path consequences. Do not claim ocean,
   coastline, fertility, or biome outcomes that contradict current terraforming data.
5. Tune provisional stats, thresholds, costs, durations, and adjacency modifiers so no single opening route
   dominates every objective. Keep values in data. Add short data comments/descriptions where supported,
   not TypeScript balance constants.
6. Add/extend data-integrity and scenario tests. Validate all references, symmetric edges, connectedness,
   complete required projections, star bounds, visual variants, and reachable expansion opportunities.
7. Exercise current UI/renderer with the full roster. Ensure marker density remains readable and candidate
   filtering shows only currently relevant choices.
8. Update relevant code maps only if public routing/responsibilities changed.

Tests and completion checks:

- Automated data-integrity tests pass for the full roster.
- Scenario tests compare at least three opening strategies over a fixed game-year window and show distinct
  strengths without a universal winner.
- Manual debug review confirms no marker pileup, unusable back-side selection, missing panels, broken
  contours, or projection mismatches.
- Run focused tests, npm test, and npm run build.

Non-goals: Venus, new simulation subsystems, final art, detailed ecology score, city-builder mechanics.

Finish with the roster, strategy archetypes, notable balance values, tests, and open balance risks. Do not
commit unless asked.

Put all risks in colonization-milestone-risks.md
```

## Milestone 7 prompt — Venus cloud-settlement era

```text
Implement Helioscape Colonization Milestone 7: Venus cloud-settlement colonization.

Repository: C:\Users\jvanpanhuis\Projects\helioscape
Design sources:
- C:\Users\jvanpanhuis\Downloads\Helioscape_Colonization_GDD.docx
- C:\Users\jvanpanhuis\Downloads\Helioscape_Colonization_Codex_Implementation_Plan.docx

Read AGENTS.md, docs/CODE_MAP.md, docs/agents/TODO.md, relevant colonization, terraforming, Mercury,
planet-panel, and core-state maps, plus current `venus_aa_cloud_settlement` data and buoyancy event flow. Inspect
git status. Preserve unrelated changes.

Dependency checkpoint: the TODO currently says Venus cloud-settlement runtime/build flow depends on the unresolved
infrastructure health/power decision for active-lift semantics. Inspect current repository state. If that
decision is still absent and completing this milestone would require inventing a canonical global power or
health model, stop before implementation and give the user 2–3 concrete rule options with code impact.
Do not bury an ad hoc power model inside colonization. If the dependency is resolved, continue.

Goal: make Venus begin as a distinct concentrated cloud-settlement civilization, not Mars with different art.

Required work when unblocked:

1. Add authored Venus cloud-era colonization data and capability rules. Cloud settlements use shared
   population, development, investment, identity, save, and growth systems but do not pretend floating
   cities have surface Minerals/Fertility regions.
2. Implement the existing `venus_aa_cloud_settlement` effect end to end. Integrate its three-component Mercury
   build path, destination logistics, limits, completion, and colonization settlement creation. Avoid a
   parallel build queue or duplicate city count.
3. Enforce correct start timing for Wild Venus and Europa-impact Venus using existing opening-decision,
   impact, stabilization, and cooling state. Use authored requirements and real IDs.
4. Allow a small number of major named cloud settlements. Support settlers plus typed Mercury investment,
   development thresholds, growth, aggregate planet population, and engineered Self-Sufficiency.
5. Add cloud-settlement panel content: name, population, stage, investment, atmospheric-era/altitude status,
   growth, Self-Sufficiency contribution, and identity/history hooks. Surface regional stats stay secondary
   until a descent region is planned.
6. Model long-term altitude descent as a pure visual value derived from gameYear and terraforming state.
   Do not use timers or physical fluid simulation.
7. Connect Phase 2 buoyancy outcomes to real city operation and the resolved power rules. Preserve every
   outcome through save/load and prevent contradictory status combinations.
8. Add a distinct reusable cloud-settlement marker/vignette family. Follow Three.js cleanup and placeholder asset
   rules.
9. Update TODO.md only when the existing Venus cloud-settlements acceptance checks truly pass. Update code maps.

Tests and completion checks:

- Tests cover both Venus opening paths, Mercury three-component completion, city limit, duplicate prevention,
  population/growth, engineered Self-Sufficiency, buoyancy outcomes, deterministic altitude, aggregate
  population, and exact save/load.
- Interaction tests cover selecting, inspecting, naming, and investing in a cloud settlement.
- Manual checks confirm cloud-settlement play does not expose irrelevant surface Minerals/Fertility as if already
  settled.
- Run focused tests, npm test, and npm run build.

Non-goals: terrestrial/marine/terminator transition execution, full culture-event polish, final art.

Finish with dependency decision used, TODO status, summary, tests, placeholders, and remaining risks. Do not
commit unless asked.

Put all risks in colonization-milestone-risks.md
```

## Milestone 8 prompt — Venus descent and hybrid settlement transitions

```text
Implement Helioscape Colonization Milestone 8: Venus transition choices and hybrid civilization.

Continue with Colonization Milestone 7 from the previously supplied milestone plan.
Treat the completed Milestone 7 implementation, prior document analysis, and earlier architectural decisions in this chat as context. Do not reread the DOCX files unless a design ambiguity requires it. Reinspect only files directly relevant to this milestone and any files changed during Milestone 7.

Read  current Venus cloud-settlement implementation, current
terraforming path/phase data, and relevant core/UI/render maps. Inspect git status. Preserve unrelated
changes. Verify Milestone 7 is complete and its power decision is authoritative.

Goal: let mature cloud settlements retain their name, population, development, and history while choosing a
terrestrial/coastal, marine/submersible, remain-aloft, or valid terminator future.

Required work:

1. Add authored path capability and prerequisite data. Terrestrial requires a viable planned surface
   region; marine requires appropriate ocean state/technology; remain aloft stays valid; terminator is
   available only for the slow-rotation/path conditions supported by current Venus design.
2. Add plannedRegionId and typed transition state only where needed. Persist commitment facts and derive
   progress from gameYear. Do not duplicate the settlement or erase its identity during transition.
3. Add projection-first planning. A cloud settlement can inspect/select a future terrestrial or coastal region
   before surface viability, but cannot execute descent until authored gates pass.
4. Execute each transition atomically. Preserve ID, name, founded year, capital flag, population,
   development, and historical facts. Change type/location/status only according to the chosen path.
5. Reuse the Mars surface-region engine for terrestrial/coastal settlements. Marine and terminator paths
   use capabilities/modifiers over shared settlement logic, not separate simulation engines.
6. Implement marine depth/environment protection and terminator mobility as abstract, deterministic
   state/visual rules. Do not build fluid, rail, traffic, or local day/night simulations.
7. Add a clear transition UI with current/projected result, costs, requirements, permanence, and final
   confirmation for irreversible choices. Normal browsing remains in the side panel.
8. Add distinct terrestrial/coastal, marine/submersible, remain-aloft, and terminator visual families using
   reusable overlays/placeholders. Follow pure year-derived visual and cleanup rules.
9. Support hybrid Venus with multiple settlement types at once. Ensure capital and largest-city logic works
   across types. Update validation, save/load, debug tools, and code maps.

Tests and completion checks:

- Unit tests cover all path gates, invalid path rejection, planned versus executable descent, atomic costs,
  identity/population continuity, terrestrial engine reuse, hybrid settlements, and exact save/load.
- Tests prove terminator cannot appear on invalid spin/path state and marine remains valid on spun-up Venus
  when technology/prerequisites permit it.
- Interaction tests cover planning a region, viewing projection, confirming a transition, and selecting the
  transformed settlement.
- Manual visual checks cover all type families and repeated transition-view lifecycle cleanup.
- Run focused tests, npm test, and npm run build.

Non-goals: nation-state politics, detailed marine resource loops, transport simulation, final culture prose.

Finish with capability rules, summary, tests, placeholders, and remaining design risks. Do not commit unless
asked.

Put all risks in colonization-milestone-risks.md
```

## Milestone 9 prompt — identity, capital, history, and lightweight culture

```text
Implement Helioscape Colonization Milestone 9: settlement identity, capital/history, and lightweight
culture polish.

Repository: C:\Users\jvanpanhuis\Projects\helioscape
Design sources:
- C:\Users\jvanpanhuis\Downloads\Helioscape_Colonization_GDD.docx
- C:\Users\jvanpanhuis\Downloads\Helioscape_Colonization_Codex_Implementation_Plan.docx

Read AGENTS.md, docs/CODE_MAP.md, docs/agents/TODO.md, research/culture and colonization maps, existing
culture-event data/services, and current Mars/Venus settlement state. Inspect git status. Preserve unrelated
changes.

Goal: make settlements feel historical and culturally distinct using facts the simulation already knows.
Do not create a separate culture, politics, or government simulation.

Required work:

1. Support player-entered settlement names with validation, sensible authored suggestions, persistence,
   accessibility, and safe display. Keep stable settlement IDs independent from mutable names.
2. Make the first founded settlement the default planetary capital. Capital does not move automatically
   when another city becomes larger. Support relocation only through an explicit authored narrative choice
   if current data includes one; otherwise keep the hook typed and omit the choice.
3. Derive display tags from authoritative facts whenever possible: First Settlement, Pioneer City, Garden
   City, Industrial Heartland, Frontier City, Coastal Metropolis, Atmospheric Pioneer, Marine City,
   Largest City, Historic Capital, and similar data-backed tags. Define deterministic precedence/order.
4. Persist only historical facts that cannot be reconstructed safely, such as first-million year,
   centennial fired state, first surface descent, former-capital fact, and overtaking event. Do not persist
   duplicate derived tags.
5. Add a lightweight per-planet colonization timeline/history view in the existing panel architecture.
   Entries need stable IDs, year, settlement/planet context, and authored display text/template IDs.
6. Integrate one-shot milestones with EventBusService, NotificationService, and existing culture-event
   request patterns. Events must be idempotent across skipped years and save/load.
7. Add authored data for a small representative set of Mars and Venus history/culture moments. Keep content
   split and data-driven. Do not add empty effect plumbing or unrelated culture features.
8. Ensure identity remains intact through Venus transitions, capital/size changes, and settlement type
   changes. Update validation, debug inspection, and code maps.

Tests and completion checks:

- Tests cover naming validation, first capital, capital persistence after being overtaken, deterministic
  derived tags, first-million and centennial idempotency, first descent, cross-type largest city, timeline
  order, and save/load.
- Interaction tests cover naming and inspecting tags/timeline.
- Content validation proves all event/template IDs resolve and no milestone can fire twice.
- Run focused tests, npm test, and npm run build.

Non-goals: elections, laws, factions, detailed government, a generic culture-score system, final narrative
campaign breadth.

Finish with summary, authored event list, tests, and any deferred narrative hooks. Do not commit unless asked.

Put all risks in colonization-milestone-risks.md
```

## Milestone 10 prompt — balance, UX, accessibility, and release-quality integration

```text
Implement Helioscape Colonization Milestone 10: balance and UX integration for the complete Mars/Venus
colonization system.

Continue with Colonization Milestone 9 from the previously supplied milestone plan.
Treat the completed Milestone 9 implementation, prior document analysis, and earlier architectural decisions in this chat as context. Do not reread the DOCX files unless a design ambiguity requires it. Reinspect only files directly relevant to this milestone and any files changed during Milestone 9.

Read all current colonization code/data/tests, and the
relevant core, app-shell, Mercury, terraforming, culture, orrery, and planet-panel maps. Inspect git status.
Preserve unrelated changes. This is a tuning/integration milestone, not permission for a redesign.

Goal: make colonization produce meaningful decisions during long terraforming waits without demanding
constant attention, while meeting the GDD scope guardrails and first-playable acceptance criteria.

Required work:

1. Audit the full loop for Mars and both Venus opening paths. Identify dead time, action spam, dominant
   strategies, unclear costs, notification floods, and states that can strand progress.
2. Tune only data/config where possible: settler cadence, growth rates, diminishing-return pressure,
   threshold spacing, investment presets, adjacency/leap costs, local-industry discount bounds,
   Self-Sufficiency contributions, cloud-settlement pacing, and transition durations.
3. Target commitments that run for meaningful years/decades and return with an actionable decision. Avoid
   annual reallocation chores. Poor prioritization may slow progress but must not cause opaque catastrophic
   failure.
4. Audit every panel and action for clear current versus projected values, opportunity cost, prerequisites,
   disabled reasons, next threshold, expected completion year, and result preview. Keep the globe visible.
5. Audit marker/contour density, day/night contrast, color independence, keyboard navigation, focus order,
   ARIA labels/live regions, reduced motion, zoom/resolution behavior, and token-only styling.
6. Consolidate duplicate UI/math helpers discovered during the audit without broad unrelated refactors.
   Keep components thin and every new/split logic file under 200 lines.
7. Add or refine debug scenario controls for fast playtesting: force year/phase, grant settlers/resources,
   cross thresholds, toggle projection, inspect adjacency, set settlement type/population, and test Venus
   transitions. Gate all controls to development mode.
8. Add end-to-end-style interaction coverage using the repository's current Angular/Vitest approach. Cover
   the first Mars loop and representative Wild/Europa Venus paths. Add regression tests for every balance
   bug found.
9. Review TODO.md. Remove only colonization entries whose acceptance checks now pass. Add newly deferred
   work only when genuinely blocked by a missing dependency, using TODO.md as the sole source.
10. Update code maps for final public responsibilities. Remove stale map entries encountered in touched
    domains.

Release checks:

- Mars: enter Colonization, rotate, select at least four candidates, compare current/future, allocate
  settlers/resources, establish, grow, cross a stage, get an adjacency benefit, consolidate, update local
  industry/Self-Sufficiency, and round-trip save/load.
- Venus: cloud-era play is distinct; both opening paths gate correctly; at least one valid transition works;
  hybrid settlement state remains coherent.
- Determinism: speed changes, pause, skipped-year processing, and save/load cannot change outcomes for the
  same state and target year.
- Scope: no citizens, building placement, traffic, food/water inventories, cargo schedules, local politics,
  generic Science stat, or abstract Ecology stat slipped in.
- Performance: repeated planet/mode switching creates no duplicate listeners, RAFs, DOM markers, Three.js
  resources, or notifications.
- Run all focused tests, npm test, and npm run build. Fix relevant failures.

Finish with a short lead-developer report: balance changes and rationale, acceptance checklist, tests/manual
scenarios run, TODO changes, placeholders still needing final art, and remaining release risks. Do not commit
unless asked.

Put all risks in colonization-milestone-risks.md
```

