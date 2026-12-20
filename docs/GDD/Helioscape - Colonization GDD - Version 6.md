# Helioscape – Colonization Game Design Document (Mars & Venus)

**Version 6 · 22 November 2026**  
**Status:** Consolidated design baseline for review. This document supersedes Version 5 and incorporates Addendum 1. It describes intended gameplay, player-facing rules, settlement identities, progression and visual presentation. Technical architecture, code, data structures and implementation procedures are deliberately kept in the companion Technical Implementation Guide.

Status terminology: **Decided** means the design direction is agreed. **Provisional / tuning value** means use as a starting point and validate through playtesting. **Open** means no rule should be invented until the design is clarified.

---

## 1. Vision and design principles

Helioscape's colonization system should make Mars and Venus feel like developing civilizations, not collections of identical population markers or miniature city-builder maps.

### Goals

- Provide meaningful decisions during the longer periods when terraforming and other planetary projects progress.
- Let the player choose where settlements are founded, what they specialize in and how the planetary economy develops.
- Make the same planet capable of supporting different settlement patterns and cultural identities in different playthroughs.
- Let each planet become broadly self-sufficient in its ordinary needs while retaining a long-term relationship with Mercury for rare and complex materials.
- Make local extraction on living or recovering worlds feel consequential. Mercury remains the principal industrial extraction base.
- Keep the system understandable without requiring scientific knowledge or detailed logistics management.

### Principles

- **Quiet failure:** poor decisions slow progress or create economic pressure; they do not end the game. Population-loss setbacks are out of scope.
- **Player agency:** present useful numbers and projections, then let the player choose. Do not automatically balance the opening or select settlement roles for the player.
- **Abstract the logistics:** no manual food shipments, goods inventories, production chains, individual settlers or per-settlement cargo routing.
- **Population is aggregate:** settlements have population totals, not individually simulated residents.
- **Authored geography:** use authored regions and authored special sites rather than procedural complexity or a permanent tile grid.
- **Reuse existing game systems:** use the existing allocation, research, terraforming, culture-event, biocomposer and visual-progression systems where appropriate.
- **Not Mercury again:** colonization is not another isometric hex-grid base-building experience.

A proposed mechanic should help answer at least one question: Why settle here rather than somewhere else? Why settle now? How does this make this planet's civilization visibly or historically different?

## 2. Colonization loop and availability

### Core loop

1. Terraforming progresses and changes what regions can support.
2. The player inspects regions or special settlement sites.
3. The player chooses a settlement focus or special project, then allocates settlers and the required Mercury materials.
4. Settlements join the relevant planetary network, develop, and contribute to the planetary economy.
5. The player balances food, minerals, components, population growth and the reserve buffer.
6. The civilization milestone and terraforming-completion milestone can be achieved independently.
7. Late-game research outposts and authored discoveries give the player reasons to revisit a developed planet.

### Colonization unlock conditions — decided

The existing game progression determines when colonization becomes available. These unlock conditions are retained; the colonization design does not add another terraforming gate.

**Mars**
- **Early option:** 15% through the Mars *Warming* phase, provided either the *Statite Mirrors* or *Polar Nuclear* choice is active.
- **Normal path:** Mars *Warming* reaches 100%.
- Starting settlers are granted when the unlock completes.

**Venus**
- **Wild Venus early:** immediately after the thermal-stratification outcome enables the early cloud-settlement option.
- **Wild Venus normal:** 50% through Venus *Cooling*.
- **Europa-impact Venus:** after Europa has been impacted and Venus *Cooling* reaches 100%.
- Starting settlers are granted when the unlock completes.

The player should be shown the relevant civilization target and its conditions as soon as colonization unlocks. The target must not be hidden until the player is close to achieving it.

### Settlers and transport

- A limited number of settlers becomes available each game year.
- Annual settlers enter one shared Earth pool for eligible Mars/Venus destinations, not one
  allowance per unlocked planet. Latest approval replaces old 420,000 Mars / 200,000 Venus grants
  with **60,000 shared starting settlers once at the first colonization unlock**. Unlocking the
  other planet adds no starting grant. Starting amount is easily editable in shared colonization
  JSON tuning. Approved annual allowance is **3,000 settlers per game year shared**, starting one
  full game year after the first Mars/Venus colonization unlock, with no pre-unlock accumulation.
  Later planet unlocks do not restart or duplicate annual grants.
  Ordinary founding retains a **10,000-resident minimum**, editable in shared colonization tuning.
  Funding and valid locations remain separate requirements; starting settlers do not found cities
  automatically or waive special-project requirements.
  Keep **10,000-person allocation steps**, including after fusion unlock. Annual availability
  remains 3,000; retain unallocated remainders rather than rounding grants or the pool to step size.
  Unused annual settlers accumulate on Earth without cap or expiry. This availability pool has no
  simulated births or upkeep; waiting for funds or launch windows does not discard settlers.
- Settler launch windows follow the orrery's orbital alignment at current visual speeds, shared by
  dispatch and countdown. Recurrence is approximately 53 game years for Mars and 40 for Venus,
  replacing fixed 80/60-year schedules; first dates follow alignment rather than old offsets.
  Intervals are derived from orbital settings, not independent rounded constants. Changing visual
  orbital speeds changes gameplay timing. Chemical travel keeps editable gameplay durations of
  **4 game years to Mars / 3 to Venus**, independent of window recurrence, not orbital transfer
  durations. Fusion travel is **1 game year to either planet**, with no window wait and only
  explicit funded allocations departing; never automatically ship the Earth pool. In-flight contracts
  retain their launch-time arrival dates. Intermediate transport upgrades remain separate decisions.
  The rate must be easily editable in the shared colonization JSON balancing
  configuration, not hardcoded in TypeScript. Replace the old per-planet cadence at cutover.
- The player allocates available settlers to eligible settlements. Settlements also grow naturally, at a slower rate.
- Settlers arrive from Earth through the existing transport progression: launch windows initially, with later systems such as skyhooks, cyclers, laser sails and fusion drives as defined by the main game.
- The Colonization tab uses a filling progress bar for the next launch window, in the same visual language as research progress. The player may change the allocation until the window closes. If the player does nothing, the current allocation ships automatically; missing a window does not destroy the allocation.
- Use an ambient notification and planet-list attention indicator rather than another permanent HUD timer.
- Fusion drives remove the launch-window wait: committing an allocation becomes immediate.
- Mercury materials committed to colonization are unavailable for Dyson production, terraforming components and other Mercury priorities. Colonization is another priority in the existing allocation system, not a separate economy.

## 3. Colonization, civilization and terraforming milestones

These are separate milestones. Achieving one does not automatically satisfy or require another.

### Colonization unlocked

This is the availability milestone described in section 2. It opens the colonization system and grants the starting settlers.

### Planetary civilization established

**Decided:** the civilization milestone may be achieved before terraforming is complete. Reaching the population and self-sufficiency targets early is a legitimate achievement, not an exploit to prevent with another terraforming gate.

All applicable conditions must be true:

- Colonization has unlocked / begun.
- Annual production coverage is at least 100% for Food, Minerals and Components.
- The relevant planet/profile population target has been reached.
- Any profile-specific settlement-environment requirements are satisfied.

The conditions remain individually visible; do not reduce them to one opaque score. The population target is a milestone threshold, not a cap. The player may continue expanding afterwards.

Initial population targets (independent tuning values):

| Planet/profile | Initial target |
|---|---:|
| Mars | 10,000,000 |
| Spun-up Venus | 10,000,000 |
| Unspun Venus | 7,000,000 |

These are separate values. Do not infer one from another or derive them automatically from planetary size.

**Unspun Venus environment requirements:**
- The player must establish settlements in at least two distinct environments from Cloud, Terminator and Underwater.
- The milestone also requires a qualifying non-cloud settlement to demonstrate meaningful development. Underwater settlements use the ordinary **Developed** tier.
- **Approved 25 November 2026:** the tierless Terminator qualifies for meaningful development at
  **600,000 actual residents**, independent of expansion modules. Empty capacity, incoming/reserved
  settlers and commissioning alone do not qualify. This adds no planetary production credit.
- Valid environment combinations are Cloud + Terminator, Cloud + Underwater, Terminator + Underwater, or all three. A Cloud-only civilization does not qualify. A token newly founded non-cloud settlement does not satisfy the meaningful-development condition.
- Cloud residents count toward total Venus population, but Cloud alone cannot satisfy environment diversity.
- Research outpost residents count toward total planetary population but do not count as a distinct environment and cannot satisfy the non-cloud development requirement.

Once achieved, the civilization milestone is a permanent historical achievement. Later expansion may increase consumption, reduce current coverage, drain reserves or require imports, but it does not revoke the milestone. Current economic status and historical milestone status are distinct.

A culture event marks the achievement and connects it to the game's Kardashev progression. The player can continue building afterwards. Resource abundance may also inspire culture events about exports, popular foods or industrial reputation, but there is no trade/export management system in v1.

### Terraforming complete

Terraforming completion is a separate milestone reached when all terraforming phases for the planet are complete.

- **Mars:** Bare Rock → Atmosphere → Warming → Water → Life.
- **Venus:** Hellish → Cooling → Thinning → Temperate → Life.

The civilization milestone can precede terraforming completion, and terraforming completion can precede the civilization milestone. Both should be celebrated independently.

## 4. Regions and geographical characteristics

### Region map

- Mars and Venus use authored geographical regions with visible, irregular borders that follow the planet's geography.
- **Current planning target: approximately 50 regions per planet.** This is not a fixed requirement. The final count depends on the authored maps and artwork.
- Regions are not hexes, square tiles or a permanent grid. They are geographical areas connected by an explicit adjacency relationship.
- Borders are subtle by default, more visible near established settlements, and visually dimmed where a region is currently outside settlement reach.
- The player can inspect any region, including unreachable ones. Founding is disabled where the reach rule is not met, with a clear explanation.

### Three regional characteristics

Each ordinary geographical region has three characteristics, each rated from one to five stars:

1. **Minerals** — raw material potential. Fixed; terraforming does not change it.
2. **Fertility** — agricultural potential. Improves as terraforming progresses.
3. **Habitability** — suitability for homes, cities and population growth. It does not mean breathable air. It improves with terraforming, influences how large a settlement can comfortably grow, and contributes to City output.

There is no Environment, Ecology or Science regional stat. Conservation is expressed through visible biomes created by the biocomposer, while research capacity already scales with population.

### Terraforming projections

The region panel presents current and projected characteristics, biome and coastline at later stages (Current, Water, Life and Green). The numerical projection is available to inspect. Preview artwork is an optional, simplified holographic sketch, authored by biome family rather than individually for every region, and framed as a forecast rather than a preview of the final planet.

Approved 24 November 2026: teal identifies forecasts on both Mars and Venus, with explicit forecast
labelling. At a selected future stage, show the selected region's biome-family illustration by
default with an option to hide it; numerical forecasts remain visible. This regional panel artwork
does not switch the whole globe's actual terrain or promise the final appearance.

### Mars anchor-site suggestions

The game may suggest plausible starting regions, but the player can found the first ordinary surface settlement in any region.

| Candidate | Geographic character | Strategic/narrative appeal |
|---|---|---|
| Arcadia Planitia | Flat, low elevation, shallow water ice | Accessible, logistics-friendly start |
| Deuteronilus Mensae | Glacier-filled valleys and northern mid-latitude ice | Distinct ice-belt terrain |
| Jezero Crater | Ancient river delta; water locked in minerals | More challenging water access and a natural Hunt for Life narrative anchor |
| Hellas Planitia | Deep basin with higher pressure than average; dust-storm source | Earlier liquid-water-friendly pressure conditions, with dust as a cost |

## 5. Ordinary settlements

### Settlement focuses

The player chooses a settlement's focus. Regional stars determine how effectively it performs that role; they do not force the role.

| Focus | Settlement type | Main characteristic | Role |
|---|---|---|---|
| Agriculture | Agricultural Hub | Fertility | Produces food |
| Mining | Mining Facility | Minerals | Produces raw materials |
| City | City | Habitability | Houses people, supports population growth and produces standard components/tools. Large or complex components remain Mercury imports. |

A region that is poor today but expected to become fertile after terraforming can be a deliberate long-term investment. Show current and projected stars together so the player can make that choice.

Before committing a new settlement, show one lightweight confirmation prompt. The player can confirm or return to the existing founding form to change the selections. Do not add a second summary screen, duplicate form or elaborate confirmation workflow.

### Development tiers

Ordinary regional settlements have four development tiers:

- Pioneer
- Established
- Developed
- Highly Developed

Each threshold unlocks more of the region's potential. Growth has diminishing returns rather than a hard population cap. Higher Habitability keeps growth more efficient for longer. The recurring decision is whether to invest in an existing settlement to cross its next threshold or found a new settlement elsewhere.

Population remains an aggregate number; individual residents are not simulated.

### Secondary focus

At Developed tier, an ordinary settlement can add exactly one secondary focus, different from its permanent primary focus.

**Environment exception approved 25 November 2026:** underwater settlements remain single-focus,
Agriculture or City, even at Developed or higher. Cloud settlements remain single-focus while aloft.
Ordinary secondary-focus eligibility does not override either restriction.

- A secondary focus adds facilities; it does not convert the settlement or replace its primary identity.
- There is no third focus slot in v1.
- **Activation price approved 25 November 2026:** benchmark half the primary population at
  activation, charging 1 tonne Minerals + 0.3 tonnes Components per benchmark resident, no Food.
  Matching local supplies pay first; shortfalls use approved import prices and aggregate whole-unit
  rounding. Keep multiplier/rates in editable colonization JSON tuning. At 900,000 primary residents,
  this costs 450,000 tonnes Minerals + 135,000 tonnes Components, or 35 commonOre if entirely imported.
  This is half the founding materials for the same population, not necessarily cheaper than founding
  a much smaller settlement; activation adds no residents or instant secondary output.
- The secondary focus can use at most 50% of the region's potential for that role. This is a regional-potential limit, not a generic 50% output penalty.
- **Potential formula approved 25 November 2026:** full role potential equals regional soft
  capacity × base role rate × matching resource-star modifier × current development-tier modifier.
  Secondary output is the lesser of its assigned residents' output and half full role potential.
  This is authored balance, not a physical yield estimate or a population hard cap.
- Existing residents are not redistributed when the secondary focus is added. Initially, new arrivals and natural population growth go entirely to the secondary focus until its population reaches half the primary population that existed when the secondary focus was activated.
- After that initial target is reached, subsequent incoming settlers and natural growth are divided 2:1: two-thirds to primary and one-third to secondary. This applies to all focus combinations and is not a player setting.
- The 2:1 population allocation determines the population contributing to each focus's output. It is separate from the 50% regional-potential limit.
- **City presentation approved 25 November 2026:** show total residents, primary/secondary focuses
  and their output numbers. Do not show population/worker counts per focus or allocation controls.
  Internal role accounting remains necessary; activation preserves primary residents/output and
  does not instantly redistribute residents or grant maximum secondary output.
- The player can reopen an explanation of the secondary-focus rules at any time after unlocking the feature; do not rely on a one-time tooltip/tutorial.

### Settlement identity and culture

Settlements receive names, subtitles and history tags based on facts already represented by the simulation (for example, First Settlement, Garden City or Industrial Heartland). The first settlement remains the capital by historical inertia even if another settlement becomes larger.

When an ordinary settlement first reaches Highly Developed, it triggers a one-time culture event assembled from its role, terrain and planet. These events are primarily flavour, such as a low-gravity sport developing on Mars.

Population-loss setbacks are out of scope. Events must not kill colonists or reduce settlement population.

## 6. Planetary networks, economy and resources

### Region reach and network connections

- The first ordinary surface settlement can be founded in any eligible region.
- Every subsequent ordinary surface settlement must be within **two region-adjacency steps** of at least one existing ordinary surface settlement.
- One step means two regions share a border or are explicitly marked as neighbours. Two steps permits the player to skip one intervening region. The intervening region does not need a settlement.
- Reach is based only on the authored adjacency graph, never physical distance in kilometres, region size, centre-point distance or straight-line distance.
- Keep the two-step rule for initial playtesting. Evaluate it against the actual authored maps before changing it.
- The same two-step rule applies to Mars and Venus ordinary surface, coastal and underwater regions. Underwater regions are multiple authored regions, not one giant ocean region. A chain of coastal, shallow-water and deep-water regions can connect settlements across an ocean.
- Physical links between coastal, surface and underwater settlements (tunnels, submarine transport, docking stations or similar) are implied by the world and artwork. They are not constructed or managed as a separate colonization mechanic.
- **Network lines approved 25 November 2026:** show all ordinary-settlement pairs within two
  region-graph steps, except shortcuts with another ordinary settlement on a shortest route between
  them. A–B–C shows A–B and B–C, not A–C. Branches and loops retain qualifying connections.
  Draw each undirected edge once; update on settlement/geography changes, not population ticks.
  These are presentation links, not supply routes or extra founding permissions.
- Mars has surface settlements only in v1, even if terraforming creates bodies of water.
- Venus cloud-settlement sites are authored atmospheric locations, not surface regions. All cloud settlements automatically belong to one connected cloud-settlement network. Their connections may be represented visually by bridges, aerial transport or equivalent infrastructure; this is not a separate logistics system.
- When a cloud settlement descends, its selected landing region joins the ordinary surface/coastal/underwater network. The first descended city can establish that network anywhere; later descents must obey the two-step rule from an existing ordinary settlement.
- The Terminator city is a separate planetary megastructure. It is not an ordinary region settlement and does not require the player to build or manage a regional connection.
- All ordinary settlements on a planet share one planetary economy. There are no manual links, roads,
  shipments, per-settlement resource networks or proximity discounts. Research outposts may operate
  outside the network; routine support is implicit in their upfront investment, not simulated imports.
- When a settlement is selected, show its direct network connections. An optional overlay can show the whole network. Do not draw every possible theoretical connection by default.

### Settlement dependencies

| Settlement | Needs | Provides |
|---|---|---|
| Agricultural Hub | Components | Food |
| Mining Facility | Food and components | Minerals |
| City | Food and minerals | Components and population growth |
| Research Outpost | Upfront establishment only; routine supplies implicit | No ordinary economic output; authored culture/discovery rewards |

### Planetary production, consumption and reserves

The ordinary planetary economy is population-based and shared by the connected settlement network. Keep three distinct measures for each resource:

- **Annual consumption:** what the planetary population and settlements use per year.
- **Annual production:** what all ordinary settlements produce per year.
- **Annual surplus/deficit:** production minus consumption.

Production can exceed 100% of annual consumption. It is never capped at 120%.

Each resource also has an actual automatically maintained reserve stock. Food is represented as food storage, minerals as silos or equivalent storage, and components as industrial storage. The physical facilities are abstracted: the player does not place, build or manage them.

**Initial reserve capacity:** 120% of current annual consumption. This is a maximum reserve stock, not a production or coverage ceiling. For example, annual consumption of 1,000 units gives an initial reserve capacity of 1,200 units. Production may be 150%, 200% or higher; surplus fills the reserve until it is full. Only output that cannot fit because the reserve is full is wasted.

Surplus automatically fills reserves. When production cannot meet consumption or expansion costs, reserves automatically cover the shortfall. If reserves are insufficient, the remaining deficit is imported. The player does not manage stockpiles, shipments or reserve allocation.

**Capacity shrink, approved 24 November 2026:** retain existing stock above reduced capacity and
consume it normally; accept no new surplus while at/over capacity. No goods are destroyed by shrink.
Capacity expansion adds empty storage space, never free goods.

**Whole storage capacity, approved 24 November 2026:** calculate 120% of whole annual need,
then round down to whole units; annual need 41 gives capacity 49.

Reserve capacity scales with current annual consumption as the population and settlements change. As demand grows, reserves can be drawn down and current coverage can fall. Self-sufficiency is a moving balance, not a permanent result of crossing 100% once.

Ordinary settlements share the same resource pool. There is no per-settlement or per-network resource
coverage calculation. Research outposts have implicit routine support, with no recurring demand,
stock debit or import bill.

### Initial economic tuning values

All values below are starting placeholders for playtesting, not final balance commitments.

| Resource | Need per resident/year | Output per resident/year at 3 stars and Developed | Produced by |
|---|---:|---:|---|
| Food | 0.4 t | 1.2 t | Agriculture |
| Minerals | 1.0 t | 3.0 t | Mining |
| Components | 0.1 t | 0.3 t | City |

At 3 stars and Developed, a planet evenly split across the three focuses covers the three annual needs before reserve accumulation. For 4 million residents, illustrative annual needs are 1.6 million tonnes of food, 4 million tonnes of minerals and 0.4 million tonnes of components.

**Zero-star output, approved 24 November 2026:** zero matching stars means zero matching-role
output, including Food at Fertility 0, Minerals at Minerals 0 and Components at Habitability 0.
Otherwise eligible settlement/focus choices remain available; imports cover shortfalls, forecasts
show potential improvements. No one-star clamp or automatic focus switch. Zero-Habitability
capacity and cloud development are defined separately below. Ordinary zero-star founding uses the
usual reach/site/funding rules. Shared imports cover shortfalls; the D2 shortage rule preserves
residents and shows unmet demand, with no special zero-star mortality rule.

**Zero-Habitability capacity, approved 24 November 2026:** eligible regions at Habitability 0
use a sealed-pioneer soft capacity of 250,000 residents, with Established at 37,500, Developed at
100,000 and Highly Developed at 187,500. Actual characteristics remain zero; no breathable-air
or output bonus. Once Habitability improves, ordinary stars x 750,000 capacity applies. This is
not a hard population cap. Natural growth follows the approved curve below; resident shortages
follow D2's shared rule, which preserves residents and shows unmet demand.

| Modifier | Starting value |
|---|---:|
| Matching characteristic stars | 1 star: 0.4; 2: 0.7; 3: 1.0; 4: 1.3; 5: 1.6 |
| Development tier | Pioneer: 0.6; Established: 0.8; Developed: 1.0; Highly Developed: 1.2 |
| Secondary focus regional-potential limit | 50% of normal regional potential (not an additional generic output multiplier) |
| Soft capacity | 0.75 million residents per Habitability star; 5 stars is approximately 3.75 million |
| Tier thresholds | Established: 15%; Developed: 40%; Highly Developed: 75% of soft capacity |
| Growth cost multiplier | Pioneer: ×1.0; Established: ×1.3; Developed: ×1.7; Highly Developed: ×2.2 |

| Cost item | Starting value |
|---|---:|
| Founding/growth per settler | Components 0.3 t; minerals 1.0 t; food 0.4 t for first year |
| Mercury import price | 1 commonOre buys 6,000 t of ordinary components or 36,000 t of minerals, delivered |
| Earth food import | 1 commonOre per 100,000 t, plus polarVolatiles at 5% of the base commonOre charge before fusion drives / 0.5% after |

These figures should be checked against the existing Mercury economy and the game's resource scale. They are not an invitation to create a new currency.

### Imports and Mercury's continuing role

- **Decision update, 24 November 2026:** match local Food, Minerals and Components to their own
  costs before importing each uncovered shortfall. Earth food imports charge commonOre for
  packaging/shipping plus polarVolatiles equal to 5% of that base charge before fusion drives,
  0.5% after. Combine each resource's calculated costs within one payment, then round its total up
  once; never per tonne/resident, and positive costs never become free. Fuel uses the unrounded
  commonOre base before independent stream rounding. Approved initial food base rate: 1 commonOre
  per 100,000 imported tonnes. Approved initial Minerals price: 1 commonOre per 36,000 imported tonnes,
  delivered, with no rareMetals/volatile/fuel surcharge. Ordinary Components initially cost 1 commonOre
  per 6,000 imported tonnes, delivered, with no other stream/fuel surcharge. These revised rates
  supersede earlier initial rates with the approved 100x correction against current Mercury income.
  Advanced equipment and
  special-project costs remain separate. Routine imports combine into one payment per planet/year
  after matching local production and reserves, rounded once per Mercury stream; explicit founding/
  project purchases remain separate. Non-cost quantity rounding remains to be approved.
- **Whole-unit gameplay:** population and resource quantities shown to players use whole units.
  Spendable balances, quotes, reservations and payments also use whole units, not hidden fractional
  spending. Decimal coefficients are calculation inputs; Dyson coverage and power output may display
  decimals. Other decimal displays require approval.
- **Production/growth precision, approved 24 November 2026:** carry unfinished fractional
  production and natural-growth progress across years/save-load, crediting only complete whole
  units/residents. Progress is not spendable stock or resident population. Do not discard it each
  year; a constant 13.4 Ore/year yields 67 whole Ore over five years. Growth still requires funding
  and available capacity; cost rounding remains unchanged.
- **Annual consumption, approved 24 November 2026:** aggregate needs per planet/resource and round
  up once, never per resident. Latest outpost approval excludes their implicit routine supplies
  from simulated demand/payments entirely. No hidden fractional stock deductions.
- **Shortages, approved 24 November 2026:** preserve existing residents and show unmet demand.
  Block unfunded expansion/growth/arrivals, retain pending settlers/allocations and resume when
  funding is available. No debt, negative stocks or unpaid imports counted as delivered/local output.
- **Mercury buffer, approved 24 November 2026:** routine imports, terraforming/component orders
  and colonization costs may spend a replenishment buffer below its target, never below zero.
  New settlements and extra-settler commitments must wait for available funding, like component
  orders. Dyson panel production stops when any resource is below its target; mining replenishes
  stock and only excess is available for Dyson production. Future player-adjustable targets cannot
  go below initial baselines of 1,000 commonOre / 300 rareMetals / 100 polarVolatiles. New panels
  consume excess commonOre and rareMetals, with no routine volatile cost; all three target gates
  remain applicable. Basic-panel initial cost is 6 commonOre + 2 rareMetals per 4 trillion new panels;
  combine annual new production, then round each stream up once. Never charge paid backlog again.
  Mid/hardened both cost 7 commonOre + 3 rareMetals per 4 trillion new panels, no retroactive
  production charge; existing one-time tier upgrade fees remain separate. Existing factory/launch
  limits remain. Annual ordering and control integration remain open. No free refill or guaranteed affordability.
- **Annual spending priority, approved 24 November 2026:** routine needs of existing residents
  precede new automatic growth and Dyson production. Preserve paid
  commitments/launched shipments without charging again. New player orders require available funds.
  Share scarce routine import funding proportionally to each planet's uncovered bill, using whole
  units and game-year-alternating priority for equal rounding remainders. Never pay for undelivered
  imports or exceed a bill; show unmet demand. Remaining annual ordering still needs approval.
- **Automatic-growth buffer protection, approved 24 November 2026:** natural growth uses only
  Mercury stock above replenishment targets. Growth fully paid from local colony supply/reserves
  may continue below Mercury targets, subject to normal capacity/eligibility. Explicit player
  founding/extra-settler purchases may still draw below target. No unfunded residents or debt.
- **Natural-growth payment, approved 24 November 2026:** apply only the affordable whole-resident
  portion of annual proposed growth and pay expansion costs atomically when residents are added.
  Local supply/reserves first, without double use; Mercury shortfalls only above targets.
  No all-or-nothing annual requirement or unpaid growth. Blocked whole-resident backlog remains
  separate from approved fractional-progress retention.
- **Later natural-birth clarification, approved 24 November 2026, supersedes the preceding
  growth funding/buffer rules:** births have no upfront expansion charge or affordability gate.
  Population grows naturally, increasing ongoing resource needs and assigned-role production.
  Cover needs with local supply/reserves then paid imports; if imports cannot be funded, show
  unmet demand without population loss, debt, negative stocks or free imports. No backlog of
  affordability-blocked births. Player founding/extra-settler orders still require advance funding;
  physical cloud/Terminator capacity and fractional-growth progress remain separate.
- **Economic experience, approved 24 November 2026:** stable mature civilizations should not
  require a recurring Agriculture/Mining/City construction treadmill. Natural growth adds workers/
  output as well as consumers. Automatic imports absorb affordable deficits normally; preview
  all three balances and Mercury costs before deliberate expansion. Preserve meaningful role
  choices without automatic focus changes, invented production or unlimited supplies after the
  historical achievement. Existing settlements/secondary focus offer alternatives to founding.
  Notify meaningful economic changes, not repeated annual nags. User clarification 2026-12-17:
  keep the existing growth curve; its percentage rate slows as population rises, while absolute
  yearly additions may rise. Large population increases should come from allocated settlers.
- **Focus-neutral growth, approved 24 November 2026:** Agriculture, Mining and City share natural-
  growth rules under equivalent conditions, with no City-only birth-rate bonus. Habitability and
  population pressure remain relevant; City retains housing identity and Components output.
- **Natural-growth base, approved 24 November 2026:** use 0.5% per game year before Habitability/
  population-pressure modifiers, replacing the prototype 2.5% base at the v6 cutover. No focus-only
  birth bonus. The approved ordinary modifiers are specified in the curve below; cloud and Terminator
  exceptions are listed separately.
- **Ordinary growth curve, approved 24 November 2026:** annual rate is
  `0.005 * (0.65 + 0.10 * Habitability stars) / (1 + sqrt(population / soft capacity))`,
  without an extra focus/role multiplier. Use the approved 250,000 sealed capacity at zero stars.
  At capacity, pressure halves the adjusted rate; ordinary growth has no hard cap. As population rises,
  the percentage growth rate falls, but the number of residents added each year may still rise. Large
  population increases should come from allocated settlers. Cloud/Terminator exceptions remain separate.
  Keep fractional growth progress.
- **Mercury no-upkeep, approved 24 November 2026:** overdrive is a permanent mid/late-game
  engineering/power-efficiency improvement, not a recurring resource cost. No annual overdrive
  charges or routine resource upkeep for ordinary Mercury buildings. Construction/upgrade prices,
  productive inputs and power requirements remain. Approved benefits are +25%/+50% to refinery
  extraction and Dyson factory output, not component fabrication speed or launch capacity.
  Permanent acquisition/unlocks need separate decisions; the current selector is not that redesign.
- Food deficits are imported from Earth.
- Minerals and components deficits are imported from Mercury.
- Local reserve stock is used automatically before importing the uncovered deficit.
- Imports consume Mercury's existing resource streams/output and reduce what remains for Dyson production, terraforming components and other priorities.
- The Ore-equivalent food-import figure is an accounting conversion against Mercury output, not a new currency, resource stream, trade balance or import budget.
- **Routine-import throughput approved 25 November 2026:** imports pay resource costs only,
  without an extra factory/mass-driver throughput penalty, fabrication/launch claim or queue item.
  Competition for Mercury resources remains; explicit project fabrication/delivery is unchanged.
- **Mercury overview requested 25 November 2026:** resource-bar hover breakdown per stream:
  current stock, mining income, Mars/Venus import spending, other relevant income/expenses and
  net yearly change. Planet detail also shows its own import cost. Distinguish recurring rates
  from one-time purchases and actual payments from forecasts; do not imply Mercury-building upkeep.
- **Display basis approved 25 November 2026:** projected annual balance first, last processed
  year's actual income/payments in extra detail. Include panel materials and other relevant
  flows so net reconciles; separate one-time purchases. Forecast import needs are not proof of
  funded delivery. Figures must come from the authoritative annual economy.
- The exact mapping to Mercury's existing mined resource streams must follow the main game's economy. Do not invent a new stream or speculative mapping.
- Founding and growing settlements cost components, minerals and food. Local supply/reserves cover what they can; the uncovered share is imported.
- Component output scales with City population. A planet without a City imports all components.
- Bulky, low-value goods are made locally; rare, high-value and complex goods continue to come from Mercury. Self-sufficiency means the colony can sustain ordinary needs, not that it stops depending on Mercury.

## 7. Research outposts and conservation

**Cross-system power accounting approved 25 November 2026:** terraforming phase-event power
costs temporarily reserve operating power until the affected phase ends; they do not destroy
panels or reduce physical Dyson coverage. Show the named power destinations/amounts in the
existing Dyson inspection modal/allocation ledger, not a parallel overview.
**Percentage basis approved 25 November 2026:** a 5% price means 5% of actual total generation
when accepted, converted to a fixed power commitment and retained until phase end. Do not grow
the machinery's demand as the swarm grows. At 40% generating coverage, that equals 2 coverage
points' output, not 5 points; physical coverage stays unchanged. Minimum-coverage unlocks remain
separate.
**Player-facing clarity required 25 November 2026:** quote "Reserves 5% of current Dyson power
output. The required power stays fixed as the swarm grows. Released when this phase ends."
Use output, not coverage; neither panel counts nor an unexplained percentage suffice. Once
accepted, the Dyson inspection modal shows fixed committed power and its share of current output,
not the original percentage presented as a constant live share.
**Hardware fulfillment approved 25 November 2026:** generic component-token costs become
authored named hardware projects, ordered as one complete intervention with an explicit full
resource/work quote. Fund once, fabricate through Mercury's shared queue, and activate equipment-
dependent benefits on actual delivery. No individual-part shopping or arbitrary token conversion.
Reuse existing named hardware where appropriate. Exact intervention authoring remains pending.
**Power-shortfall simplification approved 25 November 2026:** check available power before new
commitments. Existing accepted interventions keep working if generation later falls, without
automatic pauses/restarts. Their fixed reservations last until phase end; show overcommitment
honestly in the existing inspection modal and block new commitments that do not fit. Never
inflate displayed generation. This is a planning budget, not a detailed outage simulation;
it supersedes the proposed automatic intervention pause/resume.

### Research outposts

- Research Outposts are a separate fourth settlement type. **Unlock approved 25 November 2026:**
  require First Era Complete plus completed Fusion Ignition Theory (`earth_fusion_ignition_theory`)
  and Closed-Loop Life Support (`moon_closed_loop_life_support`). The existing Understanding the
  Universe arc is open-ended, not a completable unlock; no new outpost research node is needed.
- They are placed at a handful of authored points of interest within regions, not generated from a regional Science stat.
- **Staffing approved 25 November 2026:** each completed outpost has a fixed 100 residents,
  no natural growth and no manual settler allocation. Recruitment from Earth or existing planetary
  settlements is implied, not managed through a separate transfer mechanic. Outposts remain
  relatively inexpensive and may be established outside the ordinary settlement network.
- **Establishment prices approved 25 November 2026:** supported planetary outpost costs
  **120 commonOre / 180 rareMetals / 40 polarVolatiles**; hostile-environment outpost **200/300/70**;
  extreme remote outpost **300/450/110**. A complete-project payment includes independent power,
  habitat, instruments, deployment and standing supply arrangements; do not charge again for a
  reactor or routine supplies. Assign mission-specific bands/prices explicitly in editable site JSON, not by distance
  alone. These are initial game-balance values, not real engineering estimates.
- Outer-world research concepts may use orbital stations or authored atmospheric platforms around
  Jupiter, Saturn, Uranus and Neptune, supporting robotic probes/instruments rather than surface
  bases. Approved price bands do not approve final sites, discoveries, unlocks or construction timing.
- **Routine support approved 25 November 2026:** food, components and other ordinary support from
  Earth/Mercury/local settlements are implied by the establishment investment. No recurring debit,
  import bill, supply shortage, research pause or annual upkeep. Their 100 residents count total
  population, but not ordinary consumption/coverage denominators; no ordinary economic output,
  local-production/self-sufficiency credit or generic research-point reward.
- Their reward is an authored culture/discovery event. **Initial duration approved 25 November
  2026: 60 game years after actual commissioning**, when construction/delivery finish, not order
  placement. Keep each site's delay explicit and editable in JSON. An authored result need not
  confirm the original hypothesis or find life. Discovery timing does not pause for supply shortages.
  Example: drilling at a specific Mars site reveals fossilized microbial evidence, tying into the Hunt for Life.
- **Limit approved 25 November 2026:** maximum five unique authored outpost sites per world;
  fewer where appropriate. Each needs a distinct location, experiment and discovery, not repeatable
  generic station construction. Maximum staffing is therefore 500 residents per world.
- Outpost residents count toward total planetary population, but not toward settlement-environment diversity or the non-cloud Developed requirement on unspun Venus.

### Conservation

There is no Environment stat. A region may be barren when colonization begins; later, the biocomposer may establish forests, grasslands and other biomes. Expanding into those areas becomes a visible choice. Naturalist or Architect identities emerge from the player's decisions, without arbitrary mechanical bonuses. Protecting wilderness preserves the visible progress and value already created by the biocomposer.

## 8. Venus-specific settlement environments

Venus supports multiple settlement environments. They are not all ordinary regional settlements and should not be forced into one generic settlement model.

### Cloud settlements

**Development approved 24 November 2026:** use authored population thresholds of **142,500**
for Established, **381,250** for Developed and **723,750** for Highly Developed. Atmospheric
hard capacity is **973,750 residents per authored site**. These are deliberately less-rounded
game tuning values, not ordinary surface-tier percentages or scientifically established carrying
capacities. Fixed production characteristics remain Fertility 3 / Habitability 3 / Minerals 0.
Growth stops at capacity; new allocations must fit remaining space, counting reserved incoming
residents, before resources are spent. Descent removes the atmospheric hard cap and uses the
destination's ordinary soft capacity, preserving population, primary focus and history. Landing-tier
treatment uses retained population and actual destination thresholds immediately, with no forced
Established tier or cloud-tier minimum. History survives any current-tier decrease.
Cloud settlements stay single-focus while aloft; secondary focus
may be activated after descent under ordinary destination eligibility/funding rules, never
automatically on landing. These cloud tiers
do not automatically qualify for ordinary-only achievements.

**Cloud growth approved 24 November 2026:** use the approved growth curve at fixed Habitability 3,
with 973,750 as pressure scale. Stop growth at hard capacity, including incoming bed reservations;
no overflow residents or upfront growth funding check.

- Early Venus has a small number of authored cloud-settlement sites. These are special atmospheric locations, not surface regions.
- **Naming/reach approved 25 November 2026:** use "cloud settlement" for the environment, distinct
  from the City focus. Atmospheric sites belong to a separately authored atmospheric region graph.
  The first cloud settlement can use any otherwise eligible site; later founding is within two
  atmospheric-region steps of an existing cloud settlement. Surface settlements do not provide
  atmospheric reach. Pending projects are not anchors; reserve a single pending first root.
- The player chooses an Agricultural or City focus. Multiple cloud settlements may use the same focus.
- Show a separate dotted cloud-settlement network using two-region local connections, omitting
  shortcuts through intermediate settlements as in the ordinary network. Cluster sites through
  authored atmospheric adjacency, not coordinate-derived supply ranges. Planetary supply sharing
  stays automatic, including with ordinary settlements; network lines do not gate supplies or add
  off-world import penalties. Aircraft/bridges explain transport visually, not as managed logistics.
- Fixed engineered-environment characteristics: **Fertility 3/5, Habitability 3/5, Minerals 0/5**. These do not fluctuate with surface terraforming or surface-region stats.
- Cloud-settlement residents count toward Venus's total population. Cloud settlements alone cannot meet the unspun Venus environment-diversity requirement.
- Cloud settlements do not mine. Minerals and complex components must be supplied through the wider Venus economy or imported from Mercury as appropriate.
- Food comes from controlled growing areas and, where available, food-printing technology.
- Cloud settlements can remain aloft permanently or descend individually when conditions permit.

### Cloud-settlement descent

**Fresh atmospheric root approved 10 December 2026:** if no settlements remain aloft after
descent, a new first cloud settlement may use any otherwise eligible atmospheric site, with
one pending root at a time. No historical-root restriction. With existing aloft settlements,
current two-step reach applies; descended settlements provide no atmospheric anchor. Gaps
restrict new founding only, never disconnect planetary supplies or remove existing settlements.

**Fixed surface/coastal entry approved 10 December 2026:** direct founding and cloud descent
require spun Europa-impact Venus, completed `venus_phase_3_europa` stabilization, completed
`venus_cloud_settlement_descent` research and an authored safe land/coastal site. Ordinary reach,
claims/funding apply. Fixed ordinary land/coastal founding is unavailable on unspun Venus for
now; underwater/cloud/Terminator contracts remain separate. Deferred unspun Minerals D5 is
unchanged; no land Mining is approved.

**Inhabited-site survival approved 10 December 2026:** author Venus land/coastal locations
that do not flood and underwater locations that remain submerged throughout the selected planned
path. Regional traits/coastal labels may change, with ordinary output/tier effects. No forced
environment conversion, relocation, focus switch or separate adaptation system. Validate actual
site conditions; a changing regional label alone does not invalidate the inhabited location.

- The player chooses whether each cloud settlement descends and selects its landing region.
- The first descended settlement establishes the ordinary Venus surface settlement network. Later descents must be within two adjacency steps of an existing ordinary surface/underwater settlement.
- The settlement's population, primary focus and history carry over. Approved 24 November 2026:
  immediately derive its current tier from population and actual destination thresholds, replacing
  the old Established-on-descent rule. No cloud-tier minimum or redevelopment purchase; historical
  achievements remain even when the current tier decreases.
- Once landed, regional characteristics determine how effectively the carried-over role performs. A poor match underperforms; the game does not automatically change the focus.
- Descent options include terrestrial/coastal, marine/submersible, or remaining aloft. Remaining aloft is a valid permanent choice.

### Underwater cities and regions

**Entry routes approved 10 December 2026:** `venus_marine_habitats` research permits both
direct funded underwater founding and cloud-settlement descent at authored physically safe ocean
sites. Constructing a cloud settlement first is not mandatory for direct founding. Keep the
existing research chain, ordinary reach/funding and single-focus Agriculture/City restrictions.
Physical ocean safety follows the contract below; no new star minimum is introduced.

**Physical access approved 10 December 2026:** complete the selected branch's stabilization
phase (`venus_phase_3_wild` or `venus_phase_3_europa`), complete Marine Habitats, and select an
explicitly authored safe underwater site with actual local water. No blanket 20% planetary
ocean threshold. Average planetary conditions do not prove local safety; no pressure/depth
management system or during-stabilization founding.

**Mars coastline survival approved 25 November 2026:** Mars ordinary settlement locations must
remain dry through all planned coastline stages. Surrounding regions can become coastal without
flooding/adaptation mechanics, relocation costs/timers, marine conversion or population loss.
Actual regional characteristics still change production/tiers; no survival bonus or invented land.
Regions without a surviving authored land location cannot offer ordinary founding on Mars.

- Venus has multiple authored underwater regions, potentially differentiated by depth and geography. They participate in the same adjacency graph as land and coastal regions.
- Underwater regions have **0 Minerals** and cannot produce minerals or support a meaningful Mining Facility.
- Fertility may be non-zero and represents marine agriculture such as algae, seaweed and other aquatic food sources.
- Habitability represents suitability for underwater habitation, abstracting depth, pressure and environmental conditions. Do not add a separate pressure/depth simulation.
- **Approved 25 November 2026:** underwater Agriculture and City have no extra minimum
  Fertility/Habitability rating. Zero matching stars means zero output; funded imports cover
  shortfalls. Habitability 0 uses the approved sealed soft capacity of 250,000 with ordinary tier
  thresholds, without altering actual traits. Required technology, physical ocean safety and
  authored site permissions remain separate eligibility gates. Underwater Mining stays unavailable.
- **Single-focus approved 25 November 2026:** underwater settlements may not add a secondary focus,
  even at Developed or higher. Ordinary tiers, output and planetary-pool participation still apply.
- Underwater settlements participate in Venus's ordinary planetary economy and adjacency graph.
- The ocean provides a natural thermal buffer against surface temperature variation. Domes and their energy systems regulate the remaining internal temperature requirements. This is represented through the settlement concept and existing energy systems, not a separate temperature-management minigame.
- Physical transport between coast, surface and underwater settlements is implied by artwork (tunnels, submarine transport, docking facilities or similar), not managed as a colonization mechanic.

### The Terminator city

**Whole-project order approved 25 November 2026:** the player orders the complete base train
once, not three individual parts. Internal Mercury queue packages may split work:
railway/causeways/propulsion 400 commonOre / 120 rareMetals / 20 polarVolatiles and 12 baseline
work-years; habitat/life support 250/100/60 and 8; power/controls 150/80/20 and 4.
Total remains 800/300/100 and 24. Atomically fund/enqueue all packages, charge once and require
all actual deliveries before commissioning. Shared factory speed scales work; queue wait/transit
add time. Expansion modules retain separate complete-module orders.

Unspun Venus has one unique moving surface city that follows a predetermined route within the moving terminator/twilight zone. It is a special megastructure, not an ordinary regional settlement, not a cloud settlement that descends and not a repeatable city type.

**Construction and operation**
- The player commissions the complete initial project from Mercury. Mercury supplies the materials and is responsible for constructing both the city and its predetermined railway route/infrastructure.
- Construction takes several in-game years. Once complete, the city begins moving along its route and can receive settlers.
- The route is authored to remain within the suitable twilight belt while accounting for geography. It need not follow a mathematically perfect latitude or exact line.
- The route should minimize difficult ocean crossings. Where it crosses shallow ocean, the intended solution is engineered reclaimed land and causeways, conceptually similar to large-scale Dutch land reclamation. Short unavoidable gaps may use bridges/viaducts. Avoid relying on long bridges or floating railway platforms for major ocean crossings.
- Railway route, reclaimed land and causeways are part of the commissioned megaproject. The player does not build the route section by section or manage railway geometry, latitude or travel speed.

**City character**
- The city is one connected, linear mobile urban structure made from large modules/wagons. It is not a conventional passenger train.
- It can include permanent residential districts, controlled-environment agriculture, parks and green spaces under domes, public facilities, recreation, shops, hotels, pools, restaurants, entertainment, industrial/maintenance areas and supporting infrastructure.
- Fixed engineered-environment characteristics: **Fertility 3/5, Habitability 3/5, Minerals 0/5**.
- Food is grown in controlled agricultural sections. Minerals and complex components are supplied through Venus's shared planetary economy.
- Some people live permanently aboard the city. It is also a major tourism destination; tourism is world-building and culture-event content only (see section 9).

**Finite capacity and expansion**
- The Terminator city has a finite maximum population. It does not use Pioneer, Established, Developed or Highly Developed tiers and does not grow indefinitely like an ordinary settlement.
- Capacity may be increased by commissioning a limited number of additional wagons/modules from Mercury. The intended concept is a base city plus at most two expansion wagons; propulsion capacity limits expansion.
- Illustrative, unapproved balance example: 600,000 initial capacity plus two wagons of 150,000 each, for 900,000 maximum. These values are not final and must remain open for review/playtesting.
- Expansion wagons are discrete construction projects that add capacity. They are not development tiers.

**Propulsion and maintenance**
- Three propulsion units support the city: front, middle and rear.
- If one fails, the other two continue moving the city under greater load. A single failure is not catastrophic and does not automatically stop the city permanently or endanger/kill its population.
- A failure occurs 100–200 years after commissioning or a completed repair. Each opens a non-pausing culture modal; other modals wait. Repair packages are funded and delivered from Mercury. If funds are insufficient, the unpaid balance is settled from new Mercury resources before discretionary spending.
- The first failure unlocks robust-propulsion research. After research, an optional Mercury package upgrades all three units and ends future failures. No routine upkeep. Provisional costs and timings are in [Plan 13](../agents/plans/colonization-v6/13-venus-moons-water-life.md).

**Unspun Venus milestone interaction — open**
- The Terminator city counts as the Terminator environment and its population counts toward Venus's total.
- It has no ordinary development tier. **Approved 25 November 2026:** at 600,000 actual residents
  it satisfies non-cloud meaningful development. The fixed threshold does not increase when two
  optional 150,000-capacity modules expand the train to 900,000. Commissioning/modules alone do not
  qualify; reserved/incoming residents count only after arrival.
- An Underwater settlement reaching Developed remains the existing clear qualifying path.

### Shared Venus economy

Once Venus is sufficiently developed, cloud, surface and underwater settlements participate in the same planetary economy. Local transport (aircraft, suitable surface links, underwater links and similar infrastructure) is represented by the world and artwork. A retained cloud settlement does not suffer a separate import penalty if the wider Venusian network can supply it.

The Terminator city also participates in this shared Venus economy. It is not a separate resource network.

## 9. Planetary identity and tourism as world-building

Tourism is not a gameplay economy. Do not add tourism resources, income, visitor populations, passenger transport simulation, tourism buildings as a management system or tourism interfaces. Represent tourism through culture events, settlement descriptions and historical flavour only.

### Venus

Venus has a stronger tourism identity than Mars because of its unusual and varied living environments. Cloud settlements, underwater cities and the moving Terminator city can all be permanent homes. The Terminator city is also a major visitor destination: visitors can experience a continuously changing landscape under eternal twilight, with parks, pools, hotels, shops, restaurants and entertainment aboard the moving city.

### Mars

Mars can also attract visitors, but its appeal is different. Low gravity enables distinctive sports, recreation and experiences. These can appear in culture events and descriptions, without creating a tourism system.

## 10. UI and visual presentation

### Planet view

- Show the globe with visible, irregular region borders.
- Settlements are amber circular markers. Marker size represents population continuously; shape/detail represents ordinary settlement tier in discrete steps (for example rings, inner dots, notches or star points).
- Show one or two focus icons per ordinary settlement. Focus must be represented by icon, not colour alone, because a settlement can have two roles.
- Cloud settlements and the Terminator city should have distinct visual identities so they are not mistaken for ordinary regional settlements.
- City lights on the night side scale logarithmically with population. There is no holographic city layer.

### Links and flows

- Show amber lines between directly connected ordinary settlements, clearly distinct from region borders.
- Do not draw every theoretical possible connection by default. Selecting a settlement highlights its direct network connections; an optional overlay can show the full network.
- Do not draw separate food, mineral and component routes. Ordinary settlements share one planetary economy.
- If animated pulses are used, show them only for the selected settlement, use distinct resource glyphs (wheat, ore, cog) rather than colour alone, and respect reduced-motion settings.

### Planet overview

The overview should show Food, Minerals and Components, with annual consumption, annual production, annual surplus/deficit, reserve stock/capacity and current coverage. Do not present 120% as a cap on annual production or coverage. When a reserve is full and surplus output cannot be stored, show a subtle indication that excess production is wasted.

Show current population against the relevant civilization target and list unmet conditions separately: population, resource coverage and profile-specific requirements. Explain each settlement focus's economic role. Habitability must always carry a clarification that it describes housing and growth suitability, not breathable air.

### Colonization and region panel

The default region/founding view should show:
- Region name and subtitle.
- Minerals, Fertility and Habitability with current and projected stars.
- A focus picker and concise explanation of the selected settlement role.
- Settler allocation slider and number of settlers.
- Estimated founding cost, including the share covered by local supply/reserves and the uncovered imported share.
- Launch-window progress bar and a compact speed selector where applicable.
- A clear Establish Settlement action followed by the lightweight confirmation described in section 5.

Reachable regions should be visually distinct. Unreachable regions remain inspectable but cannot be founded. Terraforming projection artwork is behind an optional toggle. Progress to the next development tier belongs on the settlement card after founding.

### Settlement card and Logistics

Settlement cards show name, population, tier (ordinary settlements only), primary/secondary focus, characteristics, growth state, identity tags and projections. Make settlement-type descriptions available when inspecting or founding.

The Logistics tab remains an infrastructure list. Do not add a cargo section.

## 11. Scope exclusions

Out of scope for this colonization system in v1:

- Manual food/goods logistics, shipment routing, inventories, storage-building management or production-chain management.
- Manual settlement links, roads or distance-based economic discounts.
- Research-driven settlement reach.
- Per-settlement resource routing or separate local economies for ordinary settlements.
- Interplanetary export/trade management.
- Environment, Ecology or Science regional stats.
- Primary-focus conversion, a third focus slot or individual settlers/agents.
- A separate UI for allocating population between primary and secondary focus.
- Population-loss setbacks.
- A visible hex/square tile grid or continuous terrain-cost simulation.
- A cargo section on the Logistics tab or a holographic city layer.
- Detailed per-region artwork where biome-family projection art is sufficient.
- Mars underwater settlements in v1.
- Tourism economy, visitor management or tourism-specific resource systems.

## 12. Open questions and playtest boundaries

These are intentionally unresolved. They must not be silently decided during implementation.

1. **Resolved 25 November 2026 — Terminator milestone qualification:** 600,000 actual residents;
   expansion modules do not change this threshold. Runtime integration remains pending.
2. **Terminator capacity:** Confirm initial capacity, expansion-wagon capacity and maximum number of wagons. The 600k + 150k + 150k example is illustrative only.
3. **Terminator construction and event tuning:** Determine initial construction duration/cost and the frequency/size of occasional one-time maintenance events.
4. **Authored geography:** Create Mars and Venus region maps and adjacency graphs. Approximately 50 regions per planet is the current planning target, not a fixed requirement.
5. **Reach playtest:** Keep two adjacency steps for initial playtesting; evaluate against actual maps before changing.
6. **Economy tuning:** Validate production/consumption rates, star/tier modifiers, growth curves, founding costs, reserve capacity (initially 120% of annual consumption) and import conversion against the main Mercury economy.
7. **Planet overview UI:** Confirm final presentation of the economic meters.
8. **Venus projection colour:** Choose a warm contrasting projection colour.
9. **Population target tuning:** Initial values are Mars 10m, spun Venus 10m and unspun Venus 7m; tune independently.
10. **Underwater focus thresholds:** Determine whether any minimum Fertility/Habitability rating is needed to support Agriculture or City; do not invent one.

## 13. Real-world grounding notes

The following are grounding references for authored fiction, not requirements to simulate planetary science in detail:

- Mars anchor-site concepts include Arcadia Planitia, Deuteronilus Mensae, Jezero Crater and Hellas Planitia.
- Venus cloud-settlement plausibility is inspired by the relatively temperate pressure/temperature band around 50–60 km altitude.
- The Terminator city is a speculative megastructure. Its predetermined route, reclaimed land, railway and propulsion system are authored world-building rather than a detailed engineering simulator.
- Mercury's low escape velocity supports the mass-driver fiction already used elsewhere in Helioscape.
