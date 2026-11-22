# 08 — unique tierless Terminator megaproject

**Owner:** developer; reviewer/tester required. **Depends on:** [05](05-mercury-allocation.md), [07](07-venus-environments.md). **Hard gate:** D6 approvals. Other colonization delivery does not wait for this branch.

## Goal

One Mercury-commissioned moving city and its entire authored railway/causeway route. Finite resident capacity, limited discrete expansion modules and occasional authored maintenance events. It is not a descended cloud city or repeatable ordinary settlement.

## Before implementation

Approve actual availability on unspun Venus, complete-project cost/duration, base capacity, module capacity/max count, residents assigned to agricultural/component sections, authored route and maintenance effects. The 600k+150k+150k example is **not a default**. Non-cloud milestone qualification may remain independently unresolved; never treat commission/module count as Developed.

## Slice 1 — data and project state

- New focused Terminator model/system/reducer modules under existing core domain folders; separate nullable city/project records in Venus root state. Fields: stable project/city/route IDs, commissioned/start/completion facts, resident population, completed/pending modules and explicit operation/propulsion facts if approved event content requires them.
- No `developmentStage`, ordinary secondary focus or region ID. Global population and identity helpers include this resident-bearing record without treating it as ordinary reach anchor.
- New split Terminator JSON references approved Mercury components/project costs, construction durations, route rings/waypoints, capacity/module limits and culture IDs. Missing approvals mean capability unavailable, not zero/free defaults.
- Route is authored geographical fiction: twilight-compatible path, reclaimed shallow-ocean causeways and short unavoidable bridges. No runtime railway pathfinding, latitude optimiser or editable track segments.
- Generalize projectId dispatch in [Mercury build delivery handler](../../../../src/app/core/systems/mercury-build.service.ts); it currently treats every Venus project as cloud-city construction. Use typed project-kind lookup; avoid collisions/free completion between cloud/Terminator projects.
- Preserve existing catalog/queue/delivery ownership; do not add a Terminator-specific timer or manual cargo route. Update exact save validation/reset with the new project discriminant.

## Slice 2 — commissioning, operation and modules

- `evaluateTerminatorCommission()` and commit validate unspun capability, unique project/city, approved budget/required infrastructure and whole route. Fund complete project through 05 atomically.
- Construction takes approved in-game years and required deliveries; complete once, then accept explicitly allocated settlers. No population before commissioned operation.
- `evaluateTerminatorExpansion()` validates approved module maximum including queued modules, exact one-shot cost and construction state. Completed module adds capacity; no pseudo-tier or unlimited growth.
- At capacity, clamp accepted incoming/natural increments under the approved population policy without losing existing residents or discarding in-flight settlers. Reject/retain over-capacity allocations before dispatch; arrival conflicts require approved D2 handling.
- Route position is a pure function of authoritative year/start/route and canonical Venus orientation. No identity-hashed latitude band or hidden physical travel-speed simulation. Rendering interpolation may use the shared pause-aware visual clock but never mutate game state.
- Three propulsion units are redundant. An authored single-unit failure keeps movement and population intact; only approved occasional one-time repair costs apply. No recurring upkeep charge or random catastrophic death.

## Slice 3 — milestone/event adapters

- Includes Terminator environment and residents in Venus diversity/population. Meaningful-development qualification stays explicitly unresolved/disabled until approved; Underwater Developed can independently qualify.
- Feed approved agricultural/component output into shared Venus pool using D6 population/section rules. Minerals zero; no separate Terminator economy.
- Route construction/expansion/repair and tourism flavour through existing culture queue with one-shot persisted event facts. No tourism currency/visitor population.
- Thin project detail view consumes service quotes/progress/capacity; no construction rules in components.

## Tests / acceptance

- New focused Terminator model/service/reducer/route specs plus real Mercury project-delivery integration.
- Uniqueness includes pending commission, wrong profile, unavailable approvals, unaffordable/exact cost and double commit.
- Queue fabrication + delivery completion, pause/skipped years/load, duplicate component delivery and project-kind routing cannot create cloud city by mistake.
- Base/module capacity exactly approved; pending modules count toward limits; excess allocations preserved/rejected safely; no ordinary tier/growth escape hatch.
- One propulsion failure never stops permanently or reduces population; repairs charged once, not yearly.
- Shared Venus production, Terminator diversity and disabled qualification remain distinct; commission does not silently award civilization.
- Routes stable across longitude wrap/hydration and rendering resources disposed in 11. Full tests/build; update core/data/planet-panel maps.

## Assets / scope guard

Reuse renderer geometry first. If culture art absent, placeholder SVG at public/assets/ai/portraits/colonization/venus-terminator-repair.svg, 400×300, obvious PLACEHOLDER marker; produce via placeholder skill only when implementing approved content. No fixed maintenance cadence, capacity examples promoted to final values, broad orbital-health system or tourism management.