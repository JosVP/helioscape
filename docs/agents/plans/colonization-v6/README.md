# Colonization v6 — architecture review and implementation programme

Reviewed against active Angular source on **2026-11-23**. Additive preparation recorded in handoffs below;
the coordinated v6 colonization runtime/schema cutover is not activated. Plan09's LIVE culture occurrence/
context save contract and safety changes are active; prepared milestone history is not in active saves.

## 1. Authority and scope

- [GDD v6](../../../GDD/Helioscape%20-%20Colonization%20GDD%20-%20Version%206.md) owns gameplay.
- [Technical guide](../../../GDD/Helioscape%20-%20Colonization%20Technical%20Implementation%20Guide.md) guides implementation, except where repository rules override it.
- [AGENTS.md](../../../../AGENTS.md) owns coding/persistence rules. Guide §§2, 14 and 17 request migrations/versioning; **do not implement them**. Change the exact current schema, reset and fixtures together; discard incompatible development saves.
- [Architecture](../../ARCHITECTURE.md) is useful but has stale data-path/clock examples. Active content is under [public/data/colonization/shared.json](../../../../public/data/colonization/shared.json), not the nested prototype source tree. Use the actual Angular 22 application under [src/main.ts](../../../../src/main.ts).
- This programme supersedes conflicting gameplay in [old colonization milestones](../../colonization-milestone-prompts.md): strategic leaps, adjacency discounts, opaque Industry/Self-Sufficiency, capital relocation, and cloud-to-Terminator conversion are not v6 rules.
- The older Block 0–17 sequence does not describe this redesign. Preserve its working dependencies; use the work-package sequence below for new colonization work.
- Deferred feature tracking remains solely in [TODO.md](../../TODO.md). These documents are implementation specifications, not a second backlog.
- Cross-domain approval routing: [decision index](../../DECISIONS.md). Read only the relevant category;
  the gates below and linked dated records retain the exact colonization decisions.

## 2. Verified current implementation

### Keep the foundations

- [Colonization state facade](../../../../src/app/core/services/game-state/colonization-state.facade.ts): readonly root state access, focused mutations, aggregate population synchronization.
- [State reducer](../../../../src/app/core/services/game-state/colonization-state.reducer.ts): atomic settler/resource commitment and duplicate-target guards.
- [Colonization service](../../../../src/app/core/systems/colonization.service.ts): action evaluation and domain orchestration; split responsibilities rather than expanding it.
- [Simulation](../../../../src/app/core/systems/colonization/colonization-simulation.ts): chronological commitment/transit processing, growth anchors and transition IDs.
- [Projection resolver](../../../../src/app/core/systems/colonization/colonization-projection.ts): real terraforming phase IDs, choices and path variants; keep forecasts read-only.
- [Data validation](../../../../src/app/core/models/colonization.validation.ts): ID/reference, symmetric adjacency and projection validation. Already at the file-size boundary; split validators before adding checks.
- [Earth transit](../../../../src/app/core/systems/colonization/earth-settler-transit.ts): persisted departures/arrivals, chemical schedules and fusion modes.
- [Cloud projects](../../../../src/app/core/systems/colonization/venus-cloud-city.service.ts): existing Mercury fabrication plus delivery timing. Construction completion must remain arrival-based.
- [Shared panel](../../../../src/app/features/planet-panel/colonization/colonization-panel.component.ts): one Mars/Venus shell, host-scoped drafts, stable selection, explicit New flow and disclosure state.
- [Orrery adapter](../../../../src/app/features/orrery/orrery-colonization-markers.ts): globe selection/markers and renderer ownership; do not build another globe.

### Replace the older rules

1. [Settlement model](../../../../src/app/core/models/colonization.model.ts) conflates environment with settlement type (`surface`, `cloud`, `marine`, `terminator`). **No primary/secondary focus exists.** All four currently use the ordinary tier fields.
2. [Output](../../../../src/app/core/systems/colonization/colonization-output.ts) sums star/tier support into one clamped 0–100 score and an Industry discount. It has no annual Food/Minerals/Components balances or reserve stock; output is not population-based.
3. [Reach filter](../../../../src/app/core/systems/colonization/colonization-region-availability.ts) uses direct neighbours of non-Pioneer settlements and strategic-leap flags. It hides some regions; v6 needs all regions inspectable, two steps, and Pioneer settlements as valid existing anchors.
4. [Action economy](../../../../src/app/core/systems/colonization/colonization-economy.ts) applies ×0.72 adjacency and ×1.65 leap costs, plus up to 30% Industry discount. These must be replaced by real local resource supply/import accounting, not renamed.
5. [Growth](../../../../src/app/core/systems/colonization/colonization-growth.ts) uses 2.5% base natural growth and density relief based on 600k; stages require absolute populations **and completed investments**. It does not implement 0.75m/Habitability-star soft capacity or 15/40/75% thresholds.
6. [Shared tuning](../../../../public/data/colonization/shared.json) grants 60,000 settlers each 30 years. Chemical routes use fixed 80-year Mars / 60-year Venus schedules. Fusion auto-ships the Earth reserve, rather than requiring explicit player commitment. These are not the intended yearly/target-allocation loop.
7. [Mars configuration](../../../../public/data/colonization/mars.json) already uses 15% Warming with Statite/Polar Nuclear, or Warming complete. [Venus configuration](../../../../public/data/colonization/venus.json) already uses stratification, 50% Wild Cooling, or impacted Europa plus 100% Cooling. Preserve these unlock rules and starting grants (420k Mars, 200k Venus) until tuning changes are approved.
8. Mars has **14 regions** across four manifest-loaded files; Plan02 extracted Venus's **two** regions into its own required manifest. Neither is the approved production geographical map. Aphrodite now retains land Minerals3 and submerged Minerals0; both worlds use Habitability names.
9. Cloud locations are generated from runtime identity rather than authored site IDs; regionless output defaults Fertility to zero, not the required fixed three stars.
10. [Venus transition reducer](../../../../src/app/core/services/game-state/venus-transition-state.reducer.ts) converts a cloud city into a Terminator settlement and preserves old tiers; descent does not explicitly start at Established.
11. [Mars inundation](../../../../src/app/core/systems/colonization/colonization-inundation.ts) actively changes submerged settlements to `marine`. Remove this v1 violation; do not lose residents or automatically move settlements as a replacement.
12. [Kardashev](../../../../src/app/core/systems/kardashev.service.ts) still treats any planet population ≥100k as a self-sustaining colony; Earth can satisfy this. Plan09 prepares independent civilization history/three-resource eligibility and canonical final-path terraforming completion, but neither activates Kardashev. [2026-11-24 decisions](09-decisions.md) approve exactly Mars/Venus historical civilization, Mars/Venus canonical terraforming completion (different planets allowed), and ≥50% Dyson coverage; replace `two_habitable_worlds`, without an Earth habitability gate. Runtime integration remains pending.
13. [Contour builder](../../../../src/app/features/orrery/orrery-colonization-contour-builder.ts) uses circular `RingGeometry`, not geographical borders. [Surface selection](../../../../src/app/features/orrery/orrery-colonization-surface-selection.ts) derives lights from age/tier pulses, not logarithmic population.
14. Ordinary founding currently submits directly; only Venus transition has a confirmation flow. The v6 focus picker, secondary explanation, economic meters and civilization checklist are missing.

### Plan09 preparation and live culture boundary

- [09 handoff](09-handoff.md): prepared model/query/evaluator/read facade, atomic structural history/queue
  proposals, canonical path/bio terraforming completion and per-ordinary-settlement Highly Developed facts.
  Actual spin chooses the profile. Outposts count residents, not environments or ordinary local coverage.
- LIVE occurrence/context request/queue/history contracts and exact saves, mandatory currentAction identity,
  root prototype history-plus-queue commit before feedback, immutable rendered templates and GameLoop task/
  timeline/unread cleanup are implemented. Capital relocation removed; full focus/terrain/biome identity
  remains unintegrated because the old runtime still owns settlement types/stages.
- [2026-11-24 decisions](09-decisions.md): D5 explicitly deferred, no land Mining approval; D9 progression
  approved, outpost unlock/funding/sites unresolved. Terminator internal demand excluded from ordinary
  coverage denominators, with zero pool consumption/planetary production credit; residents count for
  population/diversity. Meaningful-development qualification remains disabled, not granted by commissioning
  or modules. These are recorded approvals, not paid annual activation or prepared-source integration.
  Main final tests **364 suites / 3,043 tests**, build passed, diagnostics none; browser verification unavailable.

## 3. Document gaps and decision gates

**Proposals below are not approved gameplay.** Implement independent work first; do not silently ship a default for a blocked branch. Record approvals in this section before implementing dependent code. No new currency, debt simulation, population loss or manual logistics.

### D1 — import resource mapping and output opportunity cost

The existing `ResourceStore` contains `commonOre`, `rareMetals`, `polarVolatiles`. “Ore” in the GDD does not define which stream pays each import. Approve explicit conversion vectors to existing streams, including Earth food's accounting charge. Do not infer a mapping from names alone.

Important: [Mercury build](../../../../src/app/core/systems/mercury-build.service.ts) credits mined resources and advances a prepaid fabrication queue; [Dyson](../../../../src/app/core/systems/dyson.service.ts) produces panels from factory effects without a per-panel Ore debit. Deducting colony imports from stored Ore **does not by itself reduce Dyson throughput**. Approve how imports claim existing output/fabrication/launch capacity and what remains for other priorities. Recommend a narrow annual allocation snapshot consumed by these owners, not a second queue or manual shipment system.

### D2 — insufficient supply, growth funding and reservation priority

Specify what happens when mandatory imports exceed available Mercury output/stock, and which existing reservations take precedence. Recommendation for approval: preserve population; expose unmet demand, throttle funded expansion/natural growth and other output according to existing priorities, never negative balances or invented debt. GDD does not yet define this complete rule.

Also approve when founding/growth costs are settled, how editable prelaunch allocations reserve/release funding, and how launch-time shortfalls retain allocations without destroying them. “Local supply” must not spend one year's production twice through both running consumption and expansion quotes.

Secondary activation adds facilities without residents: approve a separate authored facility cost, with an explicit benchmark making it cheaper than equivalent founding. Per-resident growth costs alone cannot price a zero-population activation.

### D3 — secondary regional potential

The cap is **50% of regional potential**, not a universal 0.5 multiplier. GDD gives per-resident rates but no finite regional-output-potential formula. Proposed dimensional definition: full role potential uses regional soft capacity × base role rate × star modifier × tier modifier; secondary output is `min(output from assigned secondary residents, half full regional role potential)`. Needs approval: soft capacity is a growth concept and this introduces an explicit role-output capacity. Keep cap calculation isolated until approved.

### D4 — reserves when capacity shrinks

Proposed safe rule: retain stock above newly reduced capacity, accept no surplus while over capacity, consume it normally until below capacity. No arbitrary destruction. Approve before runtime reserve reconciliation. Capacity expansion creates empty storage, not free goods.

### D5 — unspun Venus mineral-production feasibility

**Explicitly deferred 2026-11-24:** [decision record](09-decisions.md). Land Mining is not approved. Cloud, Underwater and Terminator all have Minerals zero; yet the milestone requires 100% **local mineral production**. Current Wild Venus unlock only exposes cloud founding and transitions. Future resolution must explicitly approve a viable mineral-bearing access rule or revise the design. Imports must not masquerade as production. Cloud+Underwater diversity alone cannot supply minerals without another allowed environment/site. A valid profile must have a reachable, permitted producer for every required resource.

### D6 — Terminator megaproject

**Partial approvals recorded 2026-11-22:** [Plan08 user decisions](08-decisions.md). Unspun/Cooling-complete/safe-route availability, onboard power, 600k base plus two 150k modules, base 800/300/100 with 24 fabrication years and module 150/60/20 with 6 fabrication years, and completed-bed reservation/retention are approved as initial tuning. User explicitly chose self-contained operation: no routine imports/exports or productive-section allocation. This supersedes the earlier shared-pool proposal for Terminator only; no fictitious planetary local-production credit.

**Coverage approved 2026-11-24:** [Plan09 decisions](09-decisions.md). Exclude self-contained internal demand from ordinary planetary Food/Minerals/Components coverage denominators, with zero ordinary pool consumption and zero planetary local-production credit. Residents count toward total population and Terminator environment diversity. This does not grant meaningful development: qualification remains unresolved/disabled; neither commissioning nor modules qualify.

Final route/safety authoring and growth rate remain unresolved; paid maintenance stays disabled. Full05A and funded05/06/07 dependencies remain incomplete; no broad D1/D2 approval or live activation. No fixed repair cadence, ordinary tiers or cloud conversion. Underwater Developed remains an independent qualification path.

### D7 — changing geography and landing tiers

Mars settlements must remain surface-only without population loss as authored coastlines change. Choose resilient land anchors/coastal identity or an explicit approved adaptation rule; no automatic marine conversion/relocation. Decide how a large cloud city “starts at Established” interacts with population-derived tiers after landing. Surface/coastal/underwater founding/descent eligibility must be authored; do not carry over current two-star underwater minimum as an approved v6 requirement.

### D8 — visible topology and presentation

Propose one stable connection on founding: lowest graph-hop count to an existing ordinary settlement, then founding year, then ID. This is presentation, not resource routing. Approve before storing/rendering topology; pending projects/outposts/cloud/Terminator do not serve as ordinary reach anchors. Decide cloud network visual links separately; avoid all-to-all.

Venus projection colour and final meter presentation need visual approval. Mars uses teal; preserve working motion/scaling settings. Approx. 50 regions is an authoring target, not an exact validator count.

### D9 — progression and outposts

**Progression approved 2026-11-24:** [exact decision record](09-decisions.md). First Era Complete requires exactly: (1) ≥1 Mars or Venus has earned permanent historical civilization/self-sufficiency under existing authored profile requirements, including population and local three-resource production coverage; (2) ≥1 Mars or Venus has earned separate canonical terraforming-complete achievement, including actual final-path/bio completion where required; (3) ≥50% Dyson coverage. Different planets may satisfy the two achievements. Both achievements are independent/permanent; civilization needs no terraforming and survives later deficits.

Replace `two_habitable_worlds`; do not add a fourth Earth/world habitability gate. Earth does not count merely existing, and canonical Earth habitability is no longer a decision dependency for this milestone. Integration awaits authoritative annual ownership/exact v6 cutover and D5 where applicable; no runtime activation approved here.

**Outposts remain unresolved:** identify the actual late-universe arc unlock and delayed discoveries; approve funding limits and per-world sites (around five or fewer). Progression approval does not authorize these. Keep population-based Research Power intact; never add an outpost-specific generic RP bonus.

### D10 — zero-Habitability tiers and cloud development

Current Mars data contains early zero-Habitability regions. Literal `stars × 750k` yields zero capacity and zero tier thresholds, accidentally granting Highly Developed immediately. Approve an explicit sealed-pioneer capacity/tier rule for those eligible regions; no divide-by-zero workaround may silently unlock all tiers or forbid valid early founding.

Early projections also have zero Fertility with positive Habitability, while the GDD's output table defines only one through five stars. Approve the zero-star role-output rule (recommended: zero matching-role output); never apply the one-star factor or return undefined/NaN. This production case is separate from zero-Habitability tiers and must not add an invented focus-eligibility gate.

GDD §5 grants ordinary **regional** settlements tiers/secondary focus; cloud sites are not regions. Confirm cloud development/tier/secondary permissions before reusing ordinary rules. Agriculture/City primary permissions alone do not authorize cloud secondary focus. These questions gate affected cases, not the ordinary positive-star kernel.

## 4. Target architecture

### Separate concepts, keep one game-state owner

- `SettlementFocus`: Agriculture / Mining / City, permanent primary role.
- Ordinary regional settlement: region ID, surface/coastal/underwater environment, aggregate population, optional secondary allocation facts, identity and derived tier.
- Cloud city: authored site ID, engineered traits, permitted Agriculture/City focus, ordinary-style population development only where explicitly configured. Do not bind it to surface stats or reach.
- Terminator: one separate planet-level project/city record with finite capacity, modules, route and operational facts; no tier or ordinary secondary-focus fields by accident.
- Research outpost: authored POI record with fixed small population, isolated imported needs and pending discovery; no ordinary focus/tier/network behaviour.
- Use small discriminated unions and exhaustive helpers for population/identity/production; avoid a single interface with many nullable special-system fields.
- Keep aggregate `PlanetState.population` synchronized through the root mutation boundary, summing every resident-bearing record. It is a compatibility projection for research, not another authoritative population store.
- Persist reserves, paid commitments/allocations, secondary activation facts, historical achievements and one-shot event facts. Derive annual production/consumption/coverage, potential, tier, route position and display values.
- Immutable static IDs/geometry/targets live in JSON. Do not serialize adjacency versions or copied region definitions; no runtime data-version/migration system.

### Region rendering and interaction contract

- **Selected implementation approach:** authored GeoJSON-style longitude/latitude polygons remain canonical; generate a region-ID mask and boundary mask for the existing Three.js planet material. Angular owns panel/tooltips/transient selection, not CSS polygon shapes or another globe.
- Plan [02](02-geography-reach.md) owns geography/properties/optional recommendation metadata and validation. Plan [11](11-globe-rendering.md) owns deterministic rasterization, GPU masks, shader highlighting and raycast-UV picking. Rendered identity and CPU picking use the same generated ID buffer; no independent point-in-polygon click path or per-region transparent fill meshes.
- Texture masks are derived presentation resources, never gameplay adjacency, saved state or a second hand-painted authoritative map. Keep texture coordinates aligned with the globe's real surface UV/orientation, independent of cloud animation/forecast overlays.
- Replace empty candidate-location circles with selectable regions. Keep amber population/tier/focus markers for actual settlements; authored cloud sites, outposts and Terminator retain distinct special markers. Optional suggested-start badges annotate a region, not a mandatory settlement coordinate.
- First-foundation guidance presents authored suggestions with a badge, modest outline emphasis and a short reason, plus the full inspectable region map/list. No automatic region/focus selection or dynamic “best region” ranking. Exact wording/palette remains a UI review concern; this does not approve missing geography or alter reach.

```mermaid
flowchart TD
  DATA[Split authored JSON] --> CATALOG[Validated frozen catalogs]
  CATALOG --> RULES[Pure reach growth production reserve rules]
  STATE[GameStateService authoritative signals] --> RULES
  RULES --> YEAR[Ordered annual allocation pipeline]
  YEAR --> REDUCER[Atomic root reducers]
  REDUCER --> STATE
  REDUCER --> EVENTS[Persisted one-shot facts then event bus]
  STATE --> VIEW[Computed view models]
  VIEW --> UI[Existing panel and orrery]
  UI --> COMMANDS[Authoritative revalidated commands]
  COMMANDS --> REDUCER
```

### Annual integration contract

Use `timelineYearEffect()` for forward elapsed work; same-year hydration is not a simulation tick. Do not let Angular effect creation order decide shared resource spending. Introduce one narrow ordered owner for **Mercury/colonization/Dyson annual allocation**, not a whole-game rewrite:

1. Resolve due environmental/project facts for year Y using canonical phase/choice state; distinguish reconciliation from elapsed work.
2. Snapshot pre-growth population, production and resource needs for the interval ending Y. Credit Mercury output once and settle existing overdrive penalties at the approved priority point; expose approved budget/capacity.
3. Settle ordinary running consumption against production, then reserves, then imports; settle isolated outpost needs separately.
4. Complete due projects/arrivals in stable year/ID order, and fund accepted population increments/expansion under D2. Route every increment through the same secondary-allocation function.
5. Apply annual settler grants, retained editable launch allocations and dispatch rules; retain already launched contracts.
6. Reconcile derived tiers, current coverage/capacity and aggregate population; evaluate independent milestones at that year's stable final state.
7. Let Mercury queue/Dyson work consume the approved remaining budget/capacity exactly once. Preserve arrival-only reconcile on load without replaying paid output.
8. Commit state/facts before emitting notifications/culture requests. No command/effect recursively processes the same interval.

Exact reservation and funding sub-order depends on D1/D2; lock it with real-service integration tests before activation. Plan05A's Mercury prerequisite now stamps work/deliveries/cloud foundation with supplied Y and reconciles arrivals at the timeline origin. This is not the full coordinator: colonization phase history still needs sufficient canonical producer boundaries; do not project the final phase backward across missed years.

[MercuryUpgradeService](../../../../src/app/core/systems/mercury-upgrade.service.ts) is another annual spender: include its overdrive penalty/multiplier changes in the same owner. [TerraformingService](../../../../src/app/core/systems/terraforming.service.ts) currently observes only the final year independently. Plan 05A owns a timestamped environment/transport boundary adapter and synchronization with its canonical progression collaborators; stepping colony years alone is insufficient. Preserve a minimal last-processed input baseline and unconsumed change facts where needed, not a general event-sourcing history. Same-year command handlers must catch the allocation pipeline up before changing an input used by earlier intervals.

At ~50 regions/world, bounded graph search and yearly pure loops are enough. Avoid workers, generic entity frameworks, custom schedulers or new packages. Do not repeatedly replay growth from foundation year for every resource interval; advance from the last processed snapshot in O(years × settlements).

## 5. Small implementation plans and dependencies

Each linked plan is a fresh-chat agent handoff with file-level scope, invariants, tests and stop conditions. Implement its slices in order; each mergeable slice must compile and retain a usable panel. No dual old/new save schemas or legacy aliases.

**Cutover rule:** 01's early contract scaffolding is additive and unused by the live old runtime. Do not replace the active `SettlementState`/save shape while its simulation, cloud, transition, debug and UI factories still produce the old shape. Build new pure kernels first; activate one exact runtime/schema shape atomically across every active producer/consumer. Temporary old gameplay stays labelled as prototype behaviour, not v6 coverage. No half-active unpaid economy or guessed focus conversion of old saves.

1. [01 — contracts, state and persistence](01-contracts-state.md)
2. [02 — authored geography, projections and reach](02-geography-reach.md), after 01
3. [03 — population, tiers and secondary focus](03-population-focus.md), after 01; D3 for output cap, D7 for landing
4. [04 — production and reserve kernel](04-economy-reserves.md), after 01/03; D3/D4
5. [05 — Mercury allocation and atomic funding](05-mercury-allocation.md), after 04; D1/D2
6. [06 — yearly settlers and launch allocation](06-settlers-transport.md), after 02/03/05; D2
7. [07 — Venus cloud, descent and underwater](07-venus-environments.md), after 02–06; D5/D7
8. [08 — unique Terminator project](08-terminator-project.md), after 05/07; D6
9. [09 — milestones, identity and culture](09-milestones-culture.md), after 04–07; D5 and annual/cutover gates; D9 progression approved, Terminator qualification remains blocked independently
10. [10 — colonization UI](10-colonization-ui.md), progressive slices after each relevant API; complete after 06/07/09
11. [11 — globe regions, markers and links](11-globe-rendering.md), after 02/07/10; D8 for links
12. [12 — research outposts and release checks](12-outposts-validation.md), after 05/09–11; D9 for outposts

Terminator and late outposts are independent gated branches, not prerequisites for a playable Mars slice or Underwater-qualified Venus civilization. UI/renderer scaffolding can proceed against frozen typed read models; do not run agents concurrently on shared state/model/facade files.

### Recommended delivery slices

- **A: contract/kernel preparation** — additive 01 contracts plus isolated 02–04 kernels and UI preparation. Existing prototype runtime remains intact until cutover is ready.
- **A2: atomic runtime/schema cutover** — 01 activation plus all affected ordinary/cloud/transition factories, 02/03 rules and minimum focus/region UI from 10. D7/D10 cases stay gated; preserve old paid runtime semantics explicitly until B, without claiming a funded v6 economy. If a usable intermediate runtime requires B APIs, merge A2 with B rather than ship broken/unpaid behaviour.
- **B: playable Mars economy** — 04–06 plus economic/founding UI. Requires import/funding approvals.
- **C: viable Venus civilization** — 07/09 plus UI. Must prove a mineral-producing unspun path.
- **D: geographical polish** — 11 plus approved maps/preview palette.
- **E: gated special content** — 08 and outpost portion of 12 after approvals; complete regression sweep.

## 6. Agent execution and verification contract

Completed-session handoffs: [01 preparation](01-handoff.md), [02 kernels/data preparation](02-handoff.md),
[03 population/focus preparation](03-handoff.md), [04 economy/reserve preparation](04-handoff.md),
[05A Mercury chronology prerequisite](05-handoff.md), [06 settler/transport preparation](06-handoff.md),
[07 Venus site/project/descent preparation](07-handoff.md), [08 user decisions](08-decisions.md),
[09 independent milestone preparation and live culture safety](09-handoff.md),
[09 user approvals — 2026-11-24](09-decisions.md).
Read the latest relevant handoff **and source files**, not previous chat transcripts; handoffs record scope,
public contracts, schema changes, unresolved approvals, failures and exact next source entry points.

Read this index, the selected plan, relevant source, [code map](../../../CODE_MAP.md), [TODO.md](../../TODO.md) and git status. Confirm dependencies from code, not a previous chat summary. Implement only one plan/slice, retain unrelated edits, add focused Vitest coverage and update the smallest affected domain map. Use `developer`/`caveman-developer`; `tester` owns edge scenarios; `reviewer` checks invariants; `ui-ux-specialist` polishes completed read models. Do not commit without request.

Run focused tests with Angular's supported include option, then `npm test -- --watch=false` and `npm run build`, separately with visible output. Existing test task is watch-mode; use a one-shot command for a completion gate. Old behaviour specs must be revised to v6 intent, not deleted wholesale or made to pass by preserving forbidden rules. Plan09's implementation validation is recorded in its handoff; this documentation-only reconciliation does not rerun tests/build. Future source changes need their own validation.

Real-service cases: unit-year vs skipped-year equivalence, same/older-year hydrate and reset, immediate command before effects flush, competing commitments, Mercury reservations, phase boundaries, focus remainder conservation, outpost isolation and permanent milestone history. Whole-game determinism is not claimed: existing Dyson CME uses `Math.random()`; stub/control that unrelated randomness in integration tests.

Browser visual verification uses available built-in interaction/screenshots; if unavailable, report that limitation and request manual playtest. No external browser harness/E2E suite. Preserve native-game input suppression, existing editing semantics, reduced motion/scaling and low-cost accessibility basics; broad accessibility expansion stays deferred.

No new logic file >200 lines. Split existing near-limit modules rather than append. Never add timers, mutable gameplay copies in UI services, speculative import streams, manual stockpile/logistics controls, primary respec, third focus, population loss, Mars underwater settlements or tourism economy.