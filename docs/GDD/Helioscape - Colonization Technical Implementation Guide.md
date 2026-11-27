# Helioscape – Colonization Technical Implementation Guide

**Companion to:** *Helioscape – Colonization GDD (Mars & Venus), Version 6*  
**Version 1 · 22 November 2026**  
**Audience:** Copilot, implementation agents and the technical architect reviewing the work before implementation.

## 1. Purpose and authority

This document translates the approved design in GDD v6 into implementation-facing requirements and review guidance. It is intentionally not a code cookbook. It contains few/no code examples by design; the goal is to explain responsibilities, boundaries, data ownership, calculations, state transitions, validation and expected behaviour so the existing project architecture can be assessed before changes are made.

**Source of truth:** GDD v6 owns gameplay intent. This guide owns implementation guidance only. If wording here appears to change gameplay, follow the GDD and raise the discrepancy. Do not invent missing design rules.

The architect agent should review both documents against the existing repository and current prototype before implementation. The architect should identify existing systems to reuse, integration risks, data migration needs, sequencing and unresolved decisions. Do not begin broad implementation merely because this document exists.

## 2. Non-negotiable implementation principles

1. **Inspect before changing.** Review the current Angular application, domain models, state management, simulation/update loop, save/load format, UI components, styling conventions and existing terraforming/Mercury economy integrations. Do not assume a greenfield architecture or replace working systems without a documented reason.
2. **Reuse existing systems.** Prefer existing resource allocation, research progress, notification, culture-event, planet state, time progression and save/load mechanisms.
3. **Keep domain rules separate from presentation.** UI components display and request actions; they should not independently calculate economy, population allocation, reach or milestone eligibility.
4. **Keep authored content data-driven.** Region definitions, adjacency, special sites, cloud sites, Terminator route metadata, milestone targets and tuning values should be authored/configurable data, not scattered hard-coded UI conditions.
5. **No silent design decisions.** Anything marked Open in GDD v6 remains open. Expose a configurable placeholder only if it does not imply a gameplay decision; otherwise block the dependent feature or request a design decision.
6. **Preserve deterministic simulation.** The same saved state and sequence of player actions should produce the same population allocation, resource balances, milestone state and settlement reach.
7. **Avoid overengineering.** No individual resident agents, logistics simulation, route/pathfinding for physical transport, tourism economy or detailed engineering simulation for the Terminator city.
8. **Protect save compatibility.** Review the existing save schema and versioning strategy before adding persistent colonization state. Provide a migration plan for existing saves/prototype data.

## 3. Scope and system boundaries

The colonization feature interacts with, but should not own, the following systems:

| Existing system | Colonization integration |
|---|---|
| Game time / year progression | Advances natural growth, construction progress, launch windows and event timing |
| Terraforming | Supplies phase progress and current/projected regional characteristics |
| Mercury economy / mass drivers | Supplies construction materials and imported minerals/components; charges colonization priorities against existing output |
| Earth transport | Supplies settlers and food imports through existing transport rules |
| Research / technology | Unlocks relevant transport, food production and late research outposts |
| Dyson / terraforming priorities | Competes for Mercury resources with colonization |
| Culture events | Provides authored settlement identity, milestone, tourism, discovery and occasional Terminator maintenance events |
| Biocomposer | Supplies actual biomes used for conservation and regional visual changes |
| UI planet view | Displays region borders, settlements, network links and special Venus structures |

Colonization should not create a parallel resource economy, independent time system, new currency, manual transport layer or duplicate research progression.

## 4. Domain concepts and data responsibilities

The architect should map these concepts onto the repository's existing domain model. The names below describe responsibilities, not mandatory class/interface names.

### Planet colonization state

Owns the planet-level colonization status, population total, settlement collection, resource economy summary, reserve stocks, milestone history and applicable profile (Mars, spun-up Venus or unspun Venus). Keep profile-specific configuration separate; do not infer Venus targets from Mars or share one population target constant.

### Region definition

Authored data for an ordinary geographical region:
- Stable identifier and planet identifier.
- Display name/subtitle and authored geometry reference.
- Region category/biome metadata as required by the planet map.
- Minerals, Fertility and Habitability ratings (1–5, with the underwater Minerals exception fixed at zero).
- Explicit adjacency identifiers.
- Current and projected characteristics/biome/coastline for terraforming stages.
- Any authored anchor-site or visual metadata.

Do not infer adjacency from screen-space geometry, centre-point distance or kilometres. The authored adjacency graph is authoritative.

### Ordinary settlement

Owns its region association, settlement focus, total population, development tier, identity/history, growth state and optional secondary focus. Ordinary settlement types are Agricultural Hub, Mining Facility and City. Research Outpost is a special fourth type with separate rules.

### Special Venus settlement sites

Cloud settlements and the Terminator city must not be forced into the ordinary region-settlement model:
- Cloud settlements reference authored atmospheric sites and use fixed engineered characteristics.
- The Terminator city is a unique commissioned megastructure with a route, construction state, finite capacity and optional expansion modules. It has no ordinary development tier.
- Underwater cities are ordinary regional settlements located in authored underwater regions and use ordinary adjacency and development rules.

### Resource economy state

Keep annual consumption, annual production, annual surplus/deficit, reserve stock, reserve capacity and current coverage distinguishable. Do not conflate reserve stock with annual production or annual coverage.

### Milestone history

Track current eligibility separately from permanently achieved historical milestones. Once the civilization milestone is achieved, later deficits do not revoke it.

## 5. Region graph and settlement reach

### Authored graph

- Use approximately 50 regions per planet as the current authoring target; actual counts can differ.
- Every region's adjacency is authored explicitly.
- Validate that adjacency references exist, are not self-referential, and are symmetric unless the design explicitly authorizes otherwise. The current design assumes ordinary shared-border adjacency, so symmetry is expected.
- Flag disconnected graph components for design/art review. Do not automatically join them.
- Surface, coastal, shallow-ocean and deep-ocean Venus regions all participate in the same graph. Their physical transport links are visual fiction, not a second graph or logistics mechanic.
- Mars has surface settlements only in v1.

### Founding reach

- The first ordinary surface settlement can be founded in any eligible region.
- Each later ordinary regional settlement must be within two adjacency steps of at least one existing ordinary settlement.
- A target region two steps away is reachable even if the intermediate region is empty. A region three or more steps away is not reachable unless another existing settlement brings it within range.
- Cloud-settlement founding is separate: cloud sites automatically join one connected cloud network and do not use surface graph reach.
- The first cloud settlement that descends can establish the ordinary Venus surface network anywhere. Later descended cities must satisfy the two-step graph rule.
- Terminator city placement is authored and does not use ordinary region reach.
- Unreachable regions remain inspectable; only founding is disabled.

Do not implement distance-based discounts, physical-distance reach, manual links or proximity bonuses.

### Visible network connections

The design specifies a connected settlement network and direct links, but the exact parent-link selection rule is not fully specified in GDD v6. Before implementing link rendering, the architect should inspect the existing prototype and propose the simplest deterministic representation for approval if the choice affects visible topology. Do not generate a dense all-to-all set of links. The lines represent network membership, not resource-specific routes.

## 6. Settlement focus, tiers and secondary focus

### Primary focus

- Primary focus is permanent; no conversion/respec.
- Agriculture output is driven by Fertility.
- Mining output is driven by Minerals.
- City population growth and component output are driven by Habitability.
- Focus choice is player-selected; regional stats affect effectiveness, not eligibility unless a later authored rule explicitly says otherwise.

### Development tiers

Ordinary regional settlements use Pioneer, Established, Developed and Highly Developed. Initial tuning values are in section 11. Avoid hard population caps; use soft capacity and diminishing growth efficiency. Tier thresholds unlock increasing potential.

The GDD's illustrative starting values describe soft capacity and tier thresholds. The architect should verify that existing prototype behaviour and units match these definitions before adopting the numbers. Any discrepancy must be reported, not silently reconciled.

### Secondary focus rules

- Exactly one secondary focus, different from primary, becomes available at Developed.
- Existing population is not redistributed on activation. All residents already present remain assigned to primary.
- Track aggregate secondary population; primary contribution is derived from total minus secondary. Do not create individual residents, cohorts or a separate player allocation control.
- At activation, secondary population starts at zero. New population initially goes entirely to secondary until secondary reaches half of the primary population that existed at activation.
- After the initial target is reached, future population increments are allocated 2:1: two-thirds primary and one-third secondary. This applies to both incoming settlers and natural growth.
- The 50% secondary-focus rule is a separate cap on the secondary role's regional potential. It is not another generic 0.5 output multiplier on top of the regional-potential cap.
- The GDD's two-stage behaviour can be represented with a derived threshold and one aggregate secondary-population counter. Preserve fractional remainders or use deterministic integer allocation so repeated small increments do not drift. Do not reset/recalculate the initial primary population target after activation.
- The precise integer rounding convention should be chosen consistently and documented by the architect; it must preserve the intended long-run 2:1 split and avoid losing population.
- The explanation of secondary focus must remain accessible in the UI after unlock.

## 7. Population progression and founding

- Population is aggregate at settlement level.
- New settlers arrive from Earth according to the existing transport/launch-window system. The player allocates available settlers; if an allocation window closes without changes, the current allocation ships automatically.
- Natural growth is slower than allocated arrivals and follows the existing game-time progression.
- Founding/growth costs apply to settlers and are paid through local reserves/supply first, with uncovered costs imported through the existing Earth/Mercury accounting.
- Before implementing founding confirmation, use one lightweight confirm/back prompt that returns to the same founding form. No second summary screen.
- Ordinary settlement growth has soft capacity, diminishing returns and development tiers; no hard population cap.
- Research Outposts are approximately 100 population each and have no ordinary economic production.
- Cloud settlements have authored sites and fixed characteristics; their population counts toward Venus total. Their network is automatically connected.
- A descended cloud settlement retains population, primary role and history, and starts at Established according to the current design. Its landing region determines the effectiveness of its role.

## 8. Resource economy and reserves

### Required resource distinctions

For each resource (Food, Minerals, Components), keep separate:
1. Annual consumption.
2. Annual production.
3. Annual surplus/deficit (production minus consumption).
4. Actual reserve stock.
5. Reserve capacity.
6. Current annual production coverage (production relative to consumption).

The reserve is an actual abstracted stock, not merely an annual headroom percentage.

### Reserve behaviour

- Initial reserve capacity is 120% of current annual consumption. It is a stock-capacity ratio only.
- Annual production is never capped at 120%. Production can exceed consumption by any amount allowed by the economy.
- Net surplus fills reserves up to capacity. Excess output is wasted only when the reserve is already full and cannot accept more.
- If production is below consumption, reserve stock covers the shortfall automatically. If the reserve cannot cover it, import the remaining deficit.
- Reserve capacity scales with current annual consumption as population and settlements change. Confirm how reserve stock is reconciled if capacity shrinks or expands as consumption changes; the design states capacity follows consumption but does not fully specify stock reconciliation. Do not implement population-loss or arbitrary reserve destruction. Raise this edge case with the architect/design owner.
- No player-facing inventory, warehouse construction, shipment allocation or reserve management.

### Shared economy

- All ordinary settlements on a planet share one economy, including cloud, surface, underwater and Terminator city on Venus once established.
- Research Outposts are isolated exceptions and import their own needs.
- No per-settlement production coverage or resource routes for ordinary settlements.
- The Terminator city has no separate resource network.

### Imports and Mercury integration

- Food deficits are supplied from Earth; minerals and components deficits from Mercury.
- Imports consume Mercury's existing output and reduce what remains for Dyson, terraforming and other priorities.
- Food import Ore-equivalent is an accounting conversion, not a new currency.
- Exact resource-stream mapping must be taken from the main Mercury economy. Do not invent a new ore/resource stream or hard-code a speculative mapping.
- Founding/growth costs consume components, minerals and food. Use local supply/reserves first; import the uncovered amount.
- City residents contribute to component output. Without a City, components are imported.

## 9. Planetary milestones and profile conditions

### Independent milestone state

Represent three separate concepts:
- Colonization unlocked.
- Civilization milestone achieved.
- Terraforming complete.

Civilization and terraforming completion are independent. The civilization milestone may be achieved before all terraforming phases finish. Terraforming completion may happen before the civilization milestone.

### Civilization conditions

All conditions must be satisfied:
- Colonization has unlocked/begun.
- Annual production coverage is >=100% for Food, Minerals and Components.
- The relevant population target is reached.
- Planet/profile-specific requirements are satisfied.

Initial independent targets: Mars 10m, spun-up Venus 10m, unspun Venus 7m. These are tuning values and must be separately configurable.

Once achieved, the civilization milestone is permanently recorded. Later resource deficits do not revoke the historical achievement. Current coverage and historical achievement must be shown separately.

### Unspun Venus

- At least two distinct environments: Cloud, Terminator, Underwater.
- At least one non-cloud environment must meet the meaningful-development qualification.
- Underwater's qualifying condition is an ordinary settlement reaching Developed.
- Terminator city has no tiers. Its qualifying equivalent is an explicit open design question. Do not assume commissioned-only or expanded status qualifies; keep this condition unresolved and configurable/disabled pending approval.
- Cloud-only cannot qualify. A token new non-cloud site cannot qualify.
- Research Outposts do not count as environments or satisfy the non-cloud development condition.

### Terraforming completion

- Mars: Bare Rock, Atmosphere, Warming, Water, Life.
- Venus: Hellish, Cooling, Thinning, Temperate, Life.
- Completion is reached when the planet's final terraforming phase is complete, independent of civilization achievement.

## 10. Venus special systems

### Cloud settlements

- Authored atmospheric sites, not regions.
- Allowed focuses: Agricultural or City. Multiple cloud settlements may share a focus.
- Fixed characteristics: Fertility 3/5, Habitability 3/5, Minerals 0/5.
- All cloud settlements are automatically connected to one cloud network; no manual links or transport management.
- Population counts toward Venus total and civilization population target.
- Cloud settlements alone cannot satisfy unspun environment diversity.
- No mining; mineral and complex-component needs are supplied by the wider Venus economy or Mercury imports.
- Cloud settlements may remain aloft permanently or descend individually.

### Underwater regions/cities

- Multiple authored Venus underwater regions; same region graph and two-step reach as land/coastal regions.
- Minerals fixed at zero; no underwater mining.
- Fertility can represent marine agriculture; Habitability represents underwater habitation suitability.
- No separate depth/pressure simulation. Do not add special underwater production chains.
- Agriculture and City may be supported; minimum star thresholds remain an authoring/balance open point.
- Underwater domes regulate remaining internal temperature needs; the ocean's thermal buffering is world-building context, not a temperature minigame.
- Physical tunnel/submarine/docking connections are visual fiction, not gameplay logistics.

### Terminator city

- One unique megastructure for unspun Venus; not an ordinary regional settlement or tiered city.
- Mercury commissions and constructs the complete initial project, including the city and predetermined railway route. Construction takes several in-game years. Once complete, it moves and accepts settlers.
- Authored route stays within the terminator/twilight zone while accounting for geography. Minimize ocean crossings.
- Shallow ocean crossings use reclaimed land/causeways; short unavoidable gaps may use bridges. Avoid long bridges and floating railway platforms as the default solution.
- Fixed characteristics: Fertility 3/5, Habitability 3/5, Minerals 0/5.
- One connected mobile urban structure with residential, controlled agriculture, parks, public facilities, recreation, hospitality, industrial and maintenance modules.
- Finite capacity, no ordinary development tiers. Expansion is through a limited number of additional wagons/modules, intended base plus at most two wagons.
- 600k base + 150k per wagon (900k total) is illustrative only, not approved. Keep capacity and wagon counts as unresolved tuning/design decisions.
- Three propulsion units (front, middle, rear). One failure is non-catastrophic; the other two continue under greater load. Do not implement population loss or automatic catastrophic failure.
- Initial construction is the main Mercury investment. Later maintenance is occasional, one-time event cost through culture events, not constant upkeep.
- Counts toward Venus total population and Terminator environment diversity. Its exact unspun milestone qualification is open.

## 11. Tuning values and configuration

Treat these as initial tuning values from GDD v6, not immutable constants. Centralize them in the existing game's configuration/content system where possible. Avoid scattering values across UI components or simulation code.

| Parameter | Initial value |
|---|---:|
| Region planning target | ~50 per planet (not fixed) |
| Settlement reach | 2 adjacency steps |
| Reserve capacity | 120% of annual consumption |
| Mars civilization population target | 10,000,000 |
| Spun-up Venus target | 10,000,000 |
| Unspun Venus target | 7,000,000 |
| Research Outpost population | ~100 |
| Need per resident/year: Food | 0.4 t |
| Need per resident/year: Minerals | 1.0 t |
| Need per resident/year: Components | 0.1 t |
| Output per resident/year at 3 stars, Developed: Food | 1.2 t |
| Output per resident/year at 3 stars, Developed: Minerals | 3.0 t |
| Output per resident/year at 3 stars, Developed: Components | 0.3 t |
| Star modifiers | 1: 0.4; 2: 0.7; 3: 1.0; 4: 1.3; 5: 1.6 |
| Tier modifiers | Pioneer: 0.6; Established: 0.8; Developed: 1.0; Highly Developed: 1.2 |
| Soft capacity per Habitability star | 0.75m residents |
| Tier thresholds | Established 15%; Developed 40%; Highly Developed 75% of soft capacity |
| Growth cost multipliers | 1.0, 1.3, 1.7, 2.2 by tier |
| Founding/growth cost per settler | Components 0.3 t; Minerals 1.0 t; Food 0.4 t first-year |
| Mercury import conversion | 1 Ore -> 60 t components or 360 t minerals |
| Earth food import conversion | 1 Ore-equivalent per 1,000 t food |
| Cloud/Terminator fixed characteristics | Fertility 3/5; Habitability 3/5; Minerals 0/5 |
| Terminator capacity example | 600k base + 2 × 150k wagons; illustrative only |

Secondary focus: one stored aggregate secondary-population value is sufficient in principle; preserve initial primary residents, fill secondary to half the primary population at activation, then allocate new growth 2:1 primary:secondary. Secondary role effectiveness is separately limited to 50% of regional potential.

## 12. UI and interaction requirements

- Region panel: name/subtitle, three characteristics, current/projected values, focus selection, focus explanation, settler allocation, cost breakdown and launch-window status.
- Reachable regions are visually distinct. Unreachable regions remain inspectable and show why founding is disabled.
- Founding has one confirm/back prompt only.
- Secondary focus explanation remains accessible.
- Planet overview shows annual consumption, annual production, surplus/deficit, reserve stock/capacity and coverage for Food, Minerals and Components.
- Show population target and each unmet civilization condition separately.
- Do not imply 120% is a production cap.
- Settlement markers: amber circles; size population; shape ordinary tier; icon(s) focus. Cloud and Terminator structures require distinct visual representations.
- Direct settlement links are amber and visually distinct from region borders. No separate resource routes.
- City night lights scale logarithmically with population.
- Logistics tab remains an infrastructure list; no cargo section.

## 13. Culture events and authored content integration

Use the existing culture-event system for:
- Ordinary settlement reaching Highly Developed (one-time event).
- Civilization milestone achievement.
- Research Outpost discoveries after a long delay.
- Resource abundance and planetary identity flavour.
- Venus tourism identity and Terminator city visitor stories.
- Mars low-gravity sports/recreation and tourism identity.
- Occasional one-time Terminator city maintenance/repair costs.

Tourism is not a resource, economy, visitor simulation or management feature. Terminator maintenance events are occasional one-time costs, not continuous upkeep. Ensure events do not reduce population or kill colonists.

## 14. Save/load, determinism and migration considerations

The architect must inspect the existing persistence model and propose a safe migration plan before adding persistent state. At minimum, review how to persist:
- Planet colonization unlock and profile.
- Region definitions/IDs and authored adjacency version.
- Settlements, focus, total population, tier, secondary focus and secondary population accounting.
- Resource annual values and reserve stock/capacity (or enough authoritative state to reproduce them deterministically).
- Civilization milestone achieved history and terraforming-completion history.
- Cloud-settlement sites and descent state.
- Terminator city construction progress, route identity, module count/capacity, population and operational state.
- Research Outposts and pending discovery events.

Do not store redundant derived values unless required by the existing architecture. Clearly distinguish authoritative state from derived display values. Save migrations must preserve existing Mercury, terraforming and resource state. The architect should identify whether the prototype already has partially implemented versions of these concepts and how they map into the consolidated model.

## 15. Validation and test coverage

Tests should validate domain behaviour and integration boundaries, not mirror UI implementation details. Include at least the following cases.

### Region graph
- First ordinary settlement can be founded in any eligible region.
- One-step and two-step targets are reachable.
- A three-step target is unreachable unless another existing settlement brings it within two steps.
- Empty intermediate regions do not block reach.
- Unreachable regions remain inspectable but founding is disabled.
- Graph references are valid and expected adjacency symmetry is checked.
- Venus coastal/underwater chains work across the same graph; Mars has no underwater settlement option.

### Secondary focus population
- Activating a secondary focus does not redistribute existing residents.
- All subsequent population initially goes to secondary until the activation-time target is reached.
- An increment that crosses the target is split correctly: only the portion needed to reach the target goes to secondary; the remainder follows the 2:1 allocation.
- After the target is reached, repeated small increments converge to the 2:1 ratio without losing or creating population due to rounding.
- Incoming settlers and natural growth use the same allocation behaviour.
- The 50% regional-potential cap is not applied as a second generic output multiplier.

### Economy and reserves
- Annual consumption, production, surplus/deficit, reserve stock and reserve capacity remain distinct.
- Production above 120% is allowed.
- Surplus fills reserve up to capacity; output beyond a full reserve is wasted.
- A deficit consumes reserve first; only uncovered deficit is imported.
- Reserve capacity tracks annual consumption according to the approved rule; stock reconciliation on capacity change remains an architect/design question until resolved.
- Ordinary settlements share planetary economy; research outposts remain isolated.
- Food import source is Earth; minerals/components import source is Mercury.
- Import charges reduce existing Mercury output available to other priorities; no new currency/resource stream appears.

### Milestones
- Colonization unlock follows the exact Mars and Venus conditions in GDD v6.
- Civilization milestone requires all independent conditions.
- Civilization milestone can be achieved before terraforming completion.
- Terraforming completion can occur before civilization milestone.
- Civilization milestone remains historically achieved after later resource deficits.
- Mars, spun Venus and unspun Venus use independent population targets.
- Unspun environment combinations are validated; Cloud-only fails.
- Underwater Developed qualification works.
- Terminator qualification remains unresolved and must not be treated as approved.

### Venus special settlements
- Cloud sites use fixed Fertility 3, Habitability 3, Minerals 0 and auto-connect to cloud network.
- Cloud settlement descent preserves population, role and history and follows surface reach rules.
- Underwater regions have zero Minerals and no mining output.
- Terminator city is unique, commissioned from Mercury, takes construction time, then moves and accepts settlers.
- Terminator capacity is finite and expansion is limited; exact numbers remain configurable/open.
- Three propulsion units provide redundancy; one failure is not catastrophic and does not cause population loss.
- Maintenance is event-driven, one-time and occasional, not constant upkeep.

### Culture and scope
- Tourism creates culture/world-building only, no economy or visitor simulation.
- Research Outposts generate authored delayed discoveries, not generic research points.
- No event causes population loss.
- No manual logistics, shipment routes, per-settlement resource network or new import currency is introduced.

## 16. Known design questions — do not resolve in code

1. **Terminator city milestone qualification:** what exact condition makes the tierless Terminator city satisfy the unspun Venus non-cloud meaningful-development requirement? A fully commissioned city plus expansion wagon(s) has been discussed but not approved.
2. **Terminator capacity:** final base population, capacity per wagon and maximum number of wagons. The 600k + 150k + 150k example is provisional only.
3. **Terminator construction/event tuning:** exact cost, duration and frequency/size of one-time maintenance events.
4. **Reserve stock reconciliation:** if reserve capacity changes as annual consumption changes, how should stock above a newly reduced capacity be handled? Do not destroy stock or introduce population-loss effects without a decision.
5. **Network line topology:** deterministic visual parent-link selection is not fully specified. Architect should recommend a simple non-dense representation for design approval if the existing prototype does not already define it.
6. **Underwater focus thresholds:** any minimum Fertility/Habitability requirements remain open.
7. **Exact region counts and adjacency:** approximately 50 is a target; final authored maps determine actual data.
8. **Economy tuning:** all numerical production, consumption, growth, reserve and cost values are initial balance values.
9. **Planet overview UI details and Venus projection colour** remain presentation decisions.

## 17. Recommended architect review before implementation

The technical architect should produce a short review covering:

1. Existing systems and code locations that should own each responsibility.
2. A proposed domain model mapped to the current repository, identifying what already exists and what is genuinely missing.
3. Simulation update order and ownership for population growth, incoming settlers, resource costs, production, reserves, imports and milestones.
4. Save/load impact and migration plan.
5. Data-authoring format for regions, adjacency, cloud sites, underwater regions, Terminator route and culture events.
6. UI integration plan that reuses current components and design conventions.
7. Risks, edge cases, performance concerns and test strategy.
8. A list of any GDD ambiguities that block implementation, without resolving them by assumption.
9. A phased implementation plan with dependencies and explicit out-of-scope items.

Implementation should begin only after the architect has checked that the GDD and this guide agree with the existing project and has surfaced the unresolved design decisions that block specific features.
