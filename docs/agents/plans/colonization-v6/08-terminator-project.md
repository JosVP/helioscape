# 08 — unique tierless Terminator megaproject

**Owner:** developer; reviewer/tester required. **Depends on:** [05](05-mercury-allocation.md), [07](07-venus-environments.md). **Hard gate:** D6 approvals. Other colonization delivery does not wait for this branch.

## Current status — 2026-12-17

Plan08 is blind-approved for POC plan closure. This includes the Terminator summary/relocation UI
and the current provisional route and safety mapping; they were not visually inspected or approved
as final production content. The user plans one full colonization playthrough and will provide
feedback; that feedback may reopen any item. Human-authored route and safety data remain release
work. The manual checks are in the [playtest checklist](playtest-items.md). Later approved propulsion
repairs are owned by [Plan 13](13-venus-moons-water-life.md), not the original Plan08 closure.

## Goal

One Mercury-commissioned moving city and its railway/causeway route. Finite resident capacity and
limited discrete expansion modules. Propulsion repair and upgrade work is owned by
[Plan 13](13-venus-moons-water-life.md). It is not a descended
cloud settlement or repeatable ordinary settlement.

## Before implementation

Read [user decisions](08-decisions.md), including the 2026-12-16 supersession. Onboard self-sufficiency,
construction tuning, capacity and a clearly labelled playable provisional route are approved.
The current provisional route and safety mapping are blind-approved for POC plan closure; final
human-authored route and safety remain release replacements. No recurring upkeep. Meaningful
development requires 600,000 actual residents.

## Slice 1 — data and project state

- Prepared the dependency-independent base-package contract: exactly three distinct package roles
  (`route_propulsion`, `habitat_support`, `power_controls`), each with whole Mercury costs and
  fabrication years; aggregate cost/work totals must remain safe integers. Presence of prepared
  project data does not infer component bindings, commissioning permission or route approval.
- **POC data follow-up:** the required contract loader now reads the purpose-tagged project definition
  from `public/data/ai/colonization/terminator-project.json`. It records the approved 600,000 base /
  150,000 module capacities, two-module limit, 800/300/100 three-package cost and 24 fabrication
  years, plus 150/60/20 and six years per module. A complete equatorial route now has contiguous
  segment geometry, POC region assignments, three short bridge sections and per-segment future
  wild-path safety claims. The pure safety kernel cross-checks the route against the displayed path
  and POC region polygons, Venus opening, completed cooling, mirror state and every remaining phase.
  This is provisional gameplay data, not human-authored release authority; final route review remains
  a release gate. Data availability alone does not enable commissioning; the root command now consumes
  the current provisional route-safety result before it can fund or queue the base.
- **Mercury bindings / dispatch:** each package now binds a unique component ID, display name,
  description, cost and duration in that POC contract. `DataService` resolves these as project-only
  Mercury components but omits them from the standalone component catalog; ordinary queue commands
  reject them before payment. Queue/delivery saves now preserve an explicit project kind, and cloud
  completion accepts only cloud-tagged deliveries. Terminator-tagged deliveries route to the exact
  Terminator completion owner; they cannot create or mutate a cloud settlement.
- **Construction completion state:** exact Terminator construction records now persist beside city
  state and validate package IDs against the prepared contract. Typed Mercury delivery updates one
  matching project component once; final base delivery creates a zero-population city, and final
  module delivery increments capacity. Missing/duplicate/unowned project deliveries fail closed.
  Root delivery still only changes construction/city records; paid bed reservations and resident
  dispatch now use the shared Plan06 transport owner for already commissioned city records.
- The pure base-project requirement helper aggregates the three package costs and fabrication years
  only after strict contract validation; it does not reserve funds or enqueue commissioning work.
- New focused Terminator model/system/reducer modules under existing core domain folders; separate nullable city/project records in Venus root state. Fields: stable project/city/route IDs, commissioned/start/completion facts, resident population, completed/pending modules and explicit operation/propulsion facts if approved event content requires them.
- No `developmentStage`, ordinary secondary focus or region ID. Global population and identity helpers include this resident-bearing record without treating it as ordinary reach anchor.
- New split Terminator JSON references approved Mercury components/project costs, construction durations, route rings/waypoints, capacity/module limits and culture IDs. Missing approvals mean capability unavailable, not zero/free defaults.
- Route is authored geographical fiction: twilight-compatible path, reclaimed shallow-ocean causeways and short unavoidable bridges. No runtime railway pathfinding, latitude optimiser or editable track segments.
- Typed project-kind dispatch in the [Mercury build delivery handler](../../../../src/app/core/systems/mercury-build.service.ts) routes cloud and Terminator completions to distinct root owners; generic project-only queue commands stay blocked.
- Preserve existing catalog/queue/delivery ownership; do not add a Terminator-specific timer or manual cargo route. Exact current-save validation/reset already include the construction discriminant.

## Slice 2 — commissioning, operation and modules

- Base commissioning now revalidates the current provisional route-safety evaluation, unique project/city
  identity, strict three-package bindings and whole-project affordability in one root mutation. It
  debits the complete approved cost once, persists the exact construction project, and appends all
  three paid, Terminator-tagged Mercury queue entries together. Route data remains provisional POC
  authority, not human-authored release approval.
- **Paid Earth resident transport:** the existing `existing_settlement` target identifies a
  commissioned Terminator city without changing the saved transport shape. Quotes require its exact
  completed base-project owner and current contract capacity; allocations and flights reserve only
  completed beds alongside actual residents. Launch re-quotes and debits once through Plan06. Because
  Terminator has no operational tier or routine-support receipt, the transport charge reuses the
  existing base first-year invoice with its base multiplier as a one-time Earth-arrival price. The
  user approved this interpretation; it does not create a city tier or routine-support receipt. No routine
  demand or support receipt is created. Annual growth sees pending allocations/flights. A capacity conflict retains the
  paid flight and settlers; successful arrivals update the city once with a durable transition receipt.
- **Atomic capacity-module expansion:** `TerminatorExpansionService` synchronizes the player command;
  the root transaction requires the sole commissioned city and exact completed base-project owner,
  validates project-only component binding and available whole-unit funds, and atomically records one
  paid six-year Mercury queue entry plus its expansion project. Completed and pending modules both
  reserve the two-module limit, including work already in delivery; duplicate IDs/replays and queue
  inconsistencies fail without partial mutation. Current-save shape is unchanged. Delivery completion
  alone increments completed module capacity; pending modules never provide beds.
- Ordinary Venus landing/founding/descent reserves provisional route regions while Venus is physically unspun and mirrors are not operational, or while a city/unfinished project exists. A physical moon impact or mirror operation releases regions only when no city or unfinished project remains. The playable route mapping does not validate final route geometry or safety; local water and available environments follow Plan 13 ocean geography.
- Construction takes approved in-game years and required deliveries; complete once, then accept explicitly allocated settlers. No population before commissioned operation.
- `evaluateTerminatorExpansion()` validates approved module maximum including queued modules, exact one-shot cost and construction state. Completed module adds capacity; no pseudo-tier or unlimited growth.
- At capacity, clamp natural growth to completed beds minus actual residents and all incoming claims.
  Reject/retain over-capacity allocations before dispatch; retain paid flights on unexpected arrival
  conflicts, without population loss, overfill, duplicate charge or return.
- Annual natural growth now uses the shared 0.5%-base curve with fixed three-star ease and completed bed capacity as pressure. Funded/in-flight residents are counted as reserved beds; growth stops at unreserved capacity and carries fractional progress. The city remains excluded from routine planetary production and consumption.
- Route position is a pure function of authoritative year/start/route and canonical Venus orientation. No identity-hashed latitude band or hidden physical travel-speed simulation. Rendering interpolation may use the shared pause-aware visual clock but never mutate game state.
- Three propulsion units are redundant. A single-unit failure keeps movement and population intact.
  Plan 13 owns the later approved failure, paid repair and optional upgrade; no recurring upkeep or
  random catastrophic death.

## Slice 3 — milestone/event adapters

- Includes Terminator environment and residents in Venus diversity/population. At 600,000 actual
  residents, the city qualifies as meaningful development; Underwater Developed independently qualifies.
- Per [approved self-contained operation](08-decisions.md), no routine Food/Minerals/Components imports or exports, no productive-section allocation and no ordinary pool consumption debit. No separate internal economy simulation or fictitious local mineral/component production credit. Exclude its self-contained demand from ordinary coverage.
- Route construction/expansion/repair and tourism flavour through existing culture queue with one-shot persisted event facts. No tourism currency/visitor population.
- A read-only live Terminator summary now shows commissioned residents/capacity and typed project delivery progress from root state. Funding quotes and construction commands remain in their owning services; no construction rules live in the component.
- Existing commissioned cities now expose a local relocation draft in the Venus panel. It allocates all residents among existing or normally validated new Venus settlements, shows the remainder, and offers an all-or-nothing Abort/Confirm summary. Confirmation re-quotes and charges half the combined normal colonization cost once; the root records it as a one-time purchase, not routine support. Annual arrivals move residents progressively over three years, preserve the population total, and permanently lock cancellation after payment.
- Provisional support-accounting interpretation: the half-cost relocation payment does not create a fully funded support cohort or annual import offset. Moved residents remain subject to normal annual support accounting; do not credit a full support receipt against a partial payment.

## Tests / acceptance

- New focused Terminator model/service/reducer/route specs plus real Mercury project-delivery integration.
- Commissioning covers valid paid start, insufficient funding, route-gate denial, duplicate/replay and
  no-partial-mutation. Full base/module delivery, catch-up/reset equivalence and pause/resume are covered.
  The user approved the one-time base first-year support invoice at launch, without a support receipt
  or annual import offset. Current POC route/safety acceptance is blind-approved for plan closure;
  final human-authored route safety remains release work. Later propulsion repair verification is
  tracked in Plan 13; no routine upkeep.
- Paid Terminator transport covers completed-city ownership, whole-capacity reservation, annual-growth
  exclusion, one-time debit, successful arrival, capacity-conflict retention, duplicate replay and
  exact current-save hydration without changing the transport record shape.
- Decommissioning relocation covers aggregate half-cost rounding, stale and unaffordable quote rejection,
  no-partial-mutation including annual-ledger overflow, destination-capacity reservations, exact
  current-save hydration, source-city lock, progressive arrivals, catch-up equivalence and final city
  removal. The panel test covers the remaining-residents counter and final Abort/Confirm flow;
  cancellation is absent after confirmation. The partial payment creates no funded-support cohort.
- Queue fabrication + delivery completion, pause/resume, skipped years/load, duplicate component delivery and project-kind routing cannot create cloud settlement by mistake. A real `GameLoopService` integration confirms paid Terminator fabrication remains unchanged while paused and completes the three packages once through the normal owner after resume.
- Base-package duplicate delivery after save/hydration is rejected without creating a cloud settlement or mutating state; Terminator module replay is likewise covered.
- Real Mercury integration now drives all three base packages and one expansion through fabrication and delivery, comparing per-year reset/hydration with coalesced catch-up; the commissioned city and module arrive without cloud state.
- Module funding tests cover exact cost/work, insufficient stock, duplicate/replay, two pending slots,
  no partial mutation, exact save/hydration, and capacity only after typed delivery. Base/module
  capacity exactly approved; excess allocations preserved/rejected safely; no ordinary tier/growth escape hatch.
- A single propulsion-unit failure must not stop movement permanently or reduce population. The
  later paid repair event and its verification belong to Plan 13.
- No routine pool imports/exports/debits; Terminator population/diversity and actual-resident qualification remain distinct. Self-containment must not silently award civilization or fabricate local mineral production.
- Routes stable across longitude wrap/hydration and rendering resources disposed in 11. Full tests/build; update core/data/planet-panel maps.

## Assets / scope guard

Reuse renderer geometry first. If culture art absent, placeholder SVG at public/assets/ai/portraits/colonization/venus-terminator-repair.svg, 400×300, obvious PLACEHOLDER marker; produce via placeholder skill only when implementing approved content. No recurring maintenance, broad orbital-health system or tourism management. Approved 600k/150k capacities are initial playtest tuning, not final release balance.