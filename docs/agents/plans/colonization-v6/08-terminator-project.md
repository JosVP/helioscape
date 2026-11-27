# 08 — unique tierless Terminator megaproject

**Owner:** developer; reviewer/tester required. **Depends on:** [05](05-mercury-allocation.md), [07](07-venus-environments.md). **Hard gate:** D6 approvals. Other colonization delivery does not wait for this branch.

## Goal

One Mercury-commissioned moving city and its entire authored railway/causeway route. Finite resident capacity, limited discrete expansion modules and occasional authored maintenance events. It is not a descended cloud settlement or repeatable ordinary settlement.

## Before implementation

Read [user decisions — 2026-11-22](08-decisions.md) before implementing. Availability, onboard self-sufficiency, construction tuning, 600k base plus two 150k modules and capacity reservation/retention are now explicitly approved. Final route/safety approval and funded05/06/07 activation remain blocked. Paid maintenance and meaningful-development qualification stay disabled; no natural-growth rate or blanket D1/D2 approval granted.

## Slice 1 — data and project state

- New focused Terminator model/system/reducer modules under existing core domain folders; separate nullable city/project records in Venus root state. Fields: stable project/city/route IDs, commissioned/start/completion facts, resident population, completed/pending modules and explicit operation/propulsion facts if approved event content requires them.
- No `developmentStage`, ordinary secondary focus or region ID. Global population and identity helpers include this resident-bearing record without treating it as ordinary reach anchor.
- New split Terminator JSON references approved Mercury components/project costs, construction durations, route rings/waypoints, capacity/module limits and culture IDs. Missing approvals mean capability unavailable, not zero/free defaults.
- Route is authored geographical fiction: twilight-compatible path, reclaimed shallow-ocean causeways and short unavoidable bridges. No runtime railway pathfinding, latitude optimiser or editable track segments.
- Generalize projectId dispatch in [Mercury build delivery handler](../../../../src/app/core/systems/mercury-build.service.ts); it currently treats every Venus project as cloud-settlement construction. Use typed project-kind lookup; avoid collisions/free completion between cloud/Terminator projects.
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
- Per [approved self-contained operation](08-decisions.md), no routine Food/Minerals/Components imports or exports, no productive-section allocation and no ordinary pool consumption debit. No separate internal economy simulation or fictitious local mineral/component production credit. Population/diversity remain independent; coverage denominator treatment still needs definition.
- Route construction/expansion/repair and tourism flavour through existing culture queue with one-shot persisted event facts. No tourism currency/visitor population.
- Thin project detail view consumes service quotes/progress/capacity; no construction rules in components.

## Tests / acceptance

- New focused Terminator model/service/reducer/route specs plus real Mercury project-delivery integration.
- Uniqueness includes pending commission, wrong profile, unavailable approvals, unaffordable/exact cost and double commit.
- Queue fabrication + delivery completion, pause/skipped years/load, duplicate component delivery and project-kind routing cannot create cloud settlement by mistake.
- Base/module capacity exactly approved; pending modules count toward limits; excess allocations preserved/rejected safely; no ordinary tier/growth escape hatch.
- One propulsion failure never stops permanently or reduces population; repairs charged once, not yearly.
- No routine pool imports/exports/debits; Terminator population/diversity and disabled qualification remain distinct. Self-containment must not silently award civilization or fabricate local mineral production.
- Routes stable across longitude wrap/hydration and rendering resources disposed in 11. Full tests/build; update core/data/planet-panel maps.

## Assets / scope guard

Reuse renderer geometry first. If culture art absent, placeholder SVG at public/assets/ai/portraits/colonization/venus-terminator-repair.svg, 400×300, obvious PLACEHOLDER marker; produce via placeholder skill only when implementing approved content. No fixed maintenance cadence, unapproved balance defaults, broad orbital-health system or tourism management. Approved 600k/150k capacities are initial playtest tuning, not final release balance.