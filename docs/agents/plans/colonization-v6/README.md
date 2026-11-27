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
- [Cloud projects](../../../../src/app/core/systems/colonization/venus-cloud-settlement.service.ts): existing Mercury fabrication plus delivery timing. Construction completion must remain arrival-based.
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
10. [Venus transition reducer](../../../../src/app/core/services/game-state/venus-transition-state.reducer.ts) converts a cloud settlement into a Terminator settlement and preserves old tiers; descent does not explicitly start at Established.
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

**Latest throughput supersession approved 2026-11-25:** routine colony imports cost approved
Mercury resources only, with no fabrication workload, launch-capacity claim, queue item or extra
factory/mass-driver slowdown. This supersedes earlier capacity-sharing approvals and workload
conversion proposals below. Resource competition (including panel material payments) is the
opportunity cost. Explicit cloud-platform, Terminator and outpost construction retains authored
fabrication/delivery; preserve paid work.

**Economic overview requested 2026-11-25:** per-resource shared HUD hover breakdown showing
current stock, mining income, Mars/Venus recurring import spending, other relevant sources/sinks
and net yearly change. Planet detail shows its own import expense too. Name these colony imports
rather than Mercury-building upkeep. **Display basis approved 2026-11-25:** projected annual
balance first, last processed year's actual income/payments in extra detail. Include all relevant
flows, including panel material payments, and reconcile net; show one-time purchases separately
from recurring rates. Distinguish requested imports from funded/delivered supplies. No fabricated
live v6 bills from prepared/unfunded kernels.

The existing `ResourceStore` contains `commonOre`, `rareMetals`, `polarVolatiles`. “Ore” in the GDD does not define which stream pays each import. Approve explicit conversion vectors to existing streams, including Earth food's accounting charge. Do not infer a mapping from names alone.

**Partial D1 approval — 2026-11-24:** local Food covers Food costs, local Minerals covers Minerals
costs, and local Components covers Components costs. Mercury funds only the remaining shortfall
of each resource; local Minerals do not substitute for Food or Components. Food shortfalls imply
Earth imports, with packaging/shipping charged to Mercury Ore resources, not an Earth food inventory.
**Food-import stream/fuel approval — 2026-11-24:** packaging/shipping has a commonOre base charge,
plus a polarVolatiles charge equal to 5% of that base before fusion drives and 0.5% after fusion
drives. Revised initial playtest base rate: 1 commonOre per 100,000 tonnes of imported Food.
The approved 100x scale correction supersedes the earlier 1-per-1,000 proposal/approval.
No routine rareMetals charge for food imports. Fusion reduces the abstract propellant charge,
not to zero. No duplicate transport charge.

**Minerals-import approval — 2026-11-24:** revised delivered price is 1 commonOre per 36,000 tonnes
of imported Minerals. No rareMetals, polarVolatiles or separate fuel surcharge for these imports.
This supersedes the earlier 1-per-360 initial rate.
**Components-import approval — 2026-11-24:** revised delivered price is 1 commonOre per 6,000 tonnes
of ordinary imported Components. No rareMetals, polarVolatiles or separate fuel surcharge. This
prices everyday colony tools/materials only; advanced equipment and special-project authored costs
remain separate and may require other resource streams. This supersedes the earlier 1-per-60 rate.
**Routine payment batching approved — 2026-11-24:** one combined ordinary import payment per
planet per game year. Matching local production and reserves cover needs first; convert remaining
Food/Minerals/Components shortfalls and aggregate by Mercury stream, then round each stream up once.
Explicit founding/project purchases remain separate payments. Do not bill routine imports per
settlement or combine Mars/Venus into a single rounded bill. Scarcity/funding priority, other
payment timing and shared throughput claims remain open.

**Whole-unit gameplay approval — 2026-11-24:** population and player-facing resource quantities are
whole units. Spendable resource balances, quotes, reservations and actual payments are whole units,
not fractional debits hidden by rounded display. Decimal rate coefficients such as the approved fuel
percentages are calculation inputs, not permission for fractional resource transactions. Dyson coverage
and power output may display decimals; other decimal displays need separate approval.

**Cost rounding approved — 2026-11-24:** combine calculated charges for each resource within one
payment, then round each resource total up once. Never round each tonne/resident separately; positive
costs never become free. Calculate the fuel percentage from the unrounded commonOre base, then round
the two stream totals independently at payment. Routine imports use one payment per planet/year;
consumption/storage quantization remains open. Small positive fuel charges have a minimum whole-unit payment.
This approval requires later runtime/save/fixture integration,
not a claim that existing fractional kernels have already changed.

**Production/growth progress approved — 2026-11-24:** preserve unfinished fractional production
and natural-growth progress across years and save/load, crediting only completed whole resource
units/residents. Remainders are neither spendable stocks nor resident population; never count them
in affordability, beds or production from residents. At a constant 13.4 commonOre/year, five years
credit 67 whole Ore, not 65. This does not change cost rounding, approve unfunded growth, override
hard capacity/funding constraints, or decide consumption/storage quantization. Coordinate exact
save/reset/validation and funded-growth application before activation.

**Annual consumption quantization approved — 2026-11-24:** aggregate annual resident needs per
planet/resource, then round up once, never per resident. For 101 ordinary residents at 0.4 tonnes
Food each, annual need is 41 whole tonnes. Isolated outpost needs aggregate separately and cannot
draw ordinary planetary reserves or production. No hidden fractional stock debit or free positive
need.

**Storage-capacity quantization approved — 2026-11-24:** calculate 120% of the whole annual
need, then round capacity down to whole units (41 annual need gives 49 capacity). This creates
empty space, not goods. D4 retains already-stored goods above reduced capacity.

These partial approvals alone do not activate imports or the v6 runtime.

Important: [Mercury build](../../../../src/app/core/systems/mercury-build.service.ts) credits mined resources and advances a prepaid fabrication queue; [Dyson](../../../../src/app/core/systems/dyson.service.ts) produces panels from factory effects without a per-panel Ore debit. Deducting colony imports from stored Ore **does not by itself reduce Dyson throughput**. Approve how imports claim existing output/fabrication/launch capacity and what remains for other priorities. Recommend a narrow annual allocation snapshot consumed by these owners, not a second queue or manual shipment system.

**Additional import capacity approved — 2026-11-24:** routine colony imports must claim shared
fabrication and launch capacity in addition to material spending. User rejected resource-only
competition even with the approved new panel material costs. Exact workload/conversion rates,
scarcity allocation and infrastructure prerequisites remain to define; do not activate guessed
universal resource-to-panel ratios or add manual cargo queues. Explicit paid project workloads
must remain distinct so their capacity/material costs are not counted twice.

**Fabrication priority approved — 2026-11-24:** routine imports for existing residents claim
fabrication capacity before already-paid component work. Queued components retain paid materials,
identity and completed progress but may finish later using remaining capacity. Never cancel,
recharge or roll back progress to satisfy imports. Dyson uses remaining capacity after
higher-priority work. Exact workload rates and component-throughput mapping still require approval.

**Shared Mercury queue clarification — 2026-11-24, superseding capacity proposal:** Mercury
builds as one base, not individual factory jobs. Factory count and purchased factory efficiency/
overdrive determine shared build speed. All player-ordered buildings (refineries, factories, etc.)
and terraforming-requested components enter the end of one Mercury build queue. A completed
item is installed on Mercury or sent to space through the mass driver as appropriate.
Settlement-establishment production enters immediately behind the currently active queue item;
it never preempts that item's completed work. FIFO ordering between several priority settlement
orders, empty-queue handling, ordinary extra-settler orders and routine resident imports need
clarification before integration.

The proposed 100-commonOre workload to factory-year/mass-driver-year conversion is NOT approved
and is withdrawn in favor of this queue model. Earlier abstract import-capacity/paid-component
slowdown approvals require reinterpretation under this clarification, not parallel capacity jobs
or an automatic fractional slowdown of the active queue head. In particular routine import
representation is still open; do not assume ongoing Food crates join the founding queue.
This changes the earlier factory-overdrive scope: factory upgrades improve shared build speed,
not only Dyson output; exact factory-count speed curve/durations remain to author/approve.
Active source still has independent surface construction and a prepaid component queue; unified
queue ownership, placement claims, timing, dispatch and exact save cutover are not implemented.

**Routine imports clarified — 2026-11-24:** ongoing Food/Minerals/Components supplies remain
automatic, outside the visible Mercury build queue. They do not create recurring supply-batch
queue items. Their throughput effect is a separate unresolved policy; do not activate the
withdrawn Ore-to-factory-year ratio or reinterpret them as settlement construction.

**Settlement queue exemption approved — 2026-11-24, supersedes priority insertion:** founding
and extra-settler allocations bypass Mercury fabrication/its queue entirely. Waive queue/
fabrication time, NOT resource costs. Matching local supply covers costs first; uncovered imports
remain fully funded. Confirmation reserves funds, launch debits once; pre-fusion dispatch waits
for the Earth launch window, not a component queue head. Fusion removes window waiting, not travel.
No settlement-priority queue class or oldest/newest settlement-order decision is needed. Mercury
buildings and terraforming components retain their normal shared queue. Routine-import throughput
effects remain separate/open. Clarify separately how explicitly authored special-project fabrication
(cloud-settlement construction/Terminator) relates to this exemption; do not silently waive those projects.

**Special-project scope approved — 2026-11-24:** cloud-settlement platforms and Terminator base/
modules retain authored Mercury fabrication queues and delivery times. Only ordinary founding
support and settler allocations bypass fabrication; allocating residents into completed project
capacity adds no new fabrication job. Do not waive special construction or count unfinished
capacity as available beds.

### D2 — insufficient supply, growth funding and reservation priority

**Shared build speed approved 2026-11-25:** for N factories, speed relative to baseline workload
is `sqrt(N) × average(factory upgrade multiplier)`, with multipliers 1 / 1.25 / 1.5 from purchased
per-building upgrades. Equivalently, sum contributions divided by sqrt(N), for N > 0. No linear
N-fold shared fabrication. Full-fleet upgrades still improve speed by exactly 25%/50%.
A 24-baseline-work-year project takes 24/17/12/8.5 years with 1/2/4/8 unupgraded factories,
or 16/11.3/8/5.7 years with all fully upgraded (rounded illustrative durations, preserve precise
work accounting). Four factories with two at tier 2 and two unupgraded give speed 2.5 and duration
9.6 years. Queue waiting and delivery add time; do not promise these as arrival dates.
This scales shared building/component fabrication only, not Dyson output, extraction or launch
capacity. Workloads stay editable.

**Bootstrap clarified 2026-11-25:** preserve the existing Initiate Mercury Mission/tutorial flow,
which provides free initial infrastructure including the first factory before normal expansion.
Current authored sequence is two solar arrays, launch pad, mining outpost and factory. Do not
add a zero-factory 1× construction mechanic, extra campaign-start factory or replacement tutorial.
Shared queue/speed integration must retain the existing starter-placement/commissioning behavior.

**Latest settler approvals (supersede preservation of prototype grants/cadence):** one shared Earth
pool with 60,000 starting settlers once at the first Mars/Venus colonization unlock, then 3,000/year
starting one full game year later. No pre-unlock accumulation, no second grant or clock restart when
the other planet unlocks. Unused annual settlers accumulate without cap/expiry or simulated births/
upkeep. Both amounts must be easily editable in shared colonization JSON tuning. Dispatch uses
current visual orbital-alignment windows (approximately 53 years Mars / 40 Venus), not fixed 80/60
schedules. Chemical travel stays 4/3 years; fusion is 1 year to either planet without a window wait.
Only explicit funded allocations depart. These are approved targets, not live activation.

**Shortage behavior approved — 2026-11-24:** preserve existing residents, expose unpaid/unmet
demand, and block unfunded population expansion/growth/arrivals while retaining pending settlers
and allocations. Resume when funding is available. No population loss, negative resource stocks,
invented debt, or credit for unpaid imports as delivered/local production. This does not yet define
remaining competing-work priority, nor authorize retention beyond actual transport/bed capacity.

**Existing-resident priority approved — 2026-11-24:** fund routine needs of existing residents
before new automatic population growth and Dyson production. Preserve
already-paid commitments and launched shipments without charging them again. Explicit new player
orders still require available funds. Dyson remains last and uses only excess above stock targets.
The remaining annual sub-order still requires approval.

**No Mercury upkeep approved — 2026-11-24:** overdrive is intended as a permanent mid/late-game
engineering/power-efficiency improvement, not a recurring resource tax. Remove annual overdrive
penalties and shortage-driven auto-disable; no routine upkeep for ordinary Mercury buildings either.
Ordinary buildings already have no recurring mined-resource upkeep; construction/upgrade/component
prices, productive input costs, and power requirements are not maintenance and remain unchanged.
This supersedes earlier overdrive-upkeep priority proposals and historical scale calculations below.
Approved throughput benefits are +25%/+50% to refinery extraction and Dyson factory output,
without changing component fabrication speed or launch capacity. Apply the refinery multiplier to
extraction alongside existing extraction upgrades, once, not again to incidental factory Ore credit.
**Latest acquisition direction — 2026-11-24:** supersedes the earlier flat base-wide purchase/
free future-building coverage. Price per eligible building: tier 1 at 20 commonOre/10 rareMetals,
tier 2 at 40/20, no recurring charge. Players upgrade individual eligible refineries/factories,
not a count-priced base-wide batch. New buildings start unupgraded. Tier 2 is an additional
40/20 payment after tier 1, so a fully upgraded building costs 60 commonOre/30 rareMetals total.
Tier 2 replaces the +25% bonus with +50% total, not additive +75%.
Installation is immediate on purchase/payment, without queue work, timer or building shutdown.
First availability unlocks at 25% Dyson coverage, second at 50%; tier 2 requires
purchased tier 1. Once unlocked, availability persists despite later coverage loss.
Replace the current tier selector
as part of the coordinated permanent-upgrade/refinery cutover.
Removing the upkeep is live; it does not activate the broader v6 economy or permanent-upgrade redesign.

**Automatic-growth buffer protection approved — 2026-11-24:** automatic natural growth may
use Mercury funding only above configured replenishment targets. If local colony production/
reserves fully fund growth, it may continue despite low Mercury stock, subject to normal capacity
and eligibility. Otherwise defer unfunded growth without creating residents or debt. Explicit
player-approved founding/extra-settler purchases may still spend the buffer below target.

**Cross-planet shortage sharing approved — 2026-11-24:** distribute available routine import
funding proportionally to each planet's uncovered bill, not fixed Mars-first/Venus-first priority.
Allocations use whole resource units; equal rounding-remainder ties alternate priority by actual
game year. Return unusable/unused shares to the available allocation budget, never debit undelivered
imports or overfund a bill. Keep unmet demand explicit. Per-resource funding/delivery dependencies
must be validated in the atomic allocator; proportional sharing is not permission to deliver Food
without its required commonOre/volatile payment.

**Mercury buffer behavior approved — 2026-11-24:** a replenishment target for each existing Mercury
resource, not an unspendable floor. Routine imports, explicit terraforming/component purchases and
colonization costs may draw stock below target, but cannot spend unavailable resources. Starting a
settlement or committing extra settlers must wait until the required resources are available, like
terraforming component orders; do not accept an unpaid new commitment.

Dyson panel production halts whenever any stored resource is below its configured target. Mining
rebuilds stock; Dyson uses only excess above the targets. Existing already-paid/produced work must
not be charged twice. The player will eventually be able to raise/lower each target, but never below
an authored baseline X. Approved initial baselines: commonOre 1,000, rareMetals 300, polarVolatiles 100.
This is a target-setting lower bound, not a stock floor forbidding colony or
terraforming spending. New Dyson panels consume excess commonOre and rareMetals; no routine
polarVolatiles debit. All three resource-target gates still apply, including volatiles. Factory and
launch limits remain real limits, not permission to convert unlimited excess into panels.
**Basic-panel rate approved — 2026-11-24:** initial playtest cost is 6 commonOre + 2 rareMetals
per 4 trillion new basic panels, with no volatile debit. Aggregate actual new production into one
annual Dyson payment; round each resource's total up once. Affordable output must fit excess stock
above all targets and existing factory capacity; never charge already-paid backlog again.
Mid and hardened initial rates are both approved at 7 commonOre + 3 rareMetals per 4 trillion
new panels, no volatile debit and no retroactive production charge. Existing one-time tier upgrade
fees remain separate. Exact year ordering and target-control integration remain open.
No free refill or guaranteed affordability.
Source inspection: current Dyson pauses for queued/surface construction, but has no resource-target
gate or per-panel resource debit. These approvals require implementation, not confirmation of existing
buffer behavior.

**Mercury scale investigation — 2026-11-24:** active map has eight mining fields total (three common,
two rare, three volatile), each supporting up to three miners; not eight fields of each resource.
Seven fields excluding mine_polar_a, one miner each, reproduce 13.44/11.46/4.1 annual output before
factory credit/upgrades. All eight fields at three miners plus both extraction upgrades and eight
factories yield 84.445/58.06125/29.49375 before spending. Each factory adds 2 commonOre/year and
4 trillion panels/year capacity; eight factories cap base capacity at 32 trillion, current tier-2
overdrive at 48 trillion. Current overdrive boosts panels only, not extraction. At inspection time,
tier 2 cost 15 rareMetals/3 polarVolatiles annually; the later no-upkeep decision above removes it.
Fractional refinery output still needs the
approved whole-unit gameplay cutover.

The historical [economy GDD](../../../GDD/economy-logistics.md) contains panel prices (basic
600 commonOre/200 rareMetals per 1,000 panels, mid 700/300, hardened 700/300/150), but current
Dyson runtime/catalog has no production debit; only one-time tier upgrades cost resources.
Historical prices/rates/panel scale cannot be activated literally with today's trillion-panel
capacity. Latest no-routine-volatiles approval also supersedes that historical hardened fuel cost.
The proposed 1 commonOre per trillion/1 rareMetals per four trillion was not approved.
Revised basic and upgraded-tier rates approved above.

The original import prices implied 2,035 commonOre/9 polarVolatiles annually for 420,000 residents
with no local output/reserves, exceeding fully expanded Mercury income. User approved all three
import rates 100x cheaper after this investigation; revised prices above replace those earlier values.
The same case now costs 21 commonOre/1 polarVolatiles; with 60% matching local coverage it costs
9 commonOre/1 polarVolatiles. Small positive food fuel bills round to 1 before and after fusion;
larger bills retain the percentage benefit. These are approved initial tuning, not runtime validation.
Buffers do not make an unsustainable annual deficit affordable; test opening/progression balance
and scarce multi-world demand before activation.

Also approve when founding/growth costs are settled, how editable prelaunch allocations reserve/release funding, and how launch-time shortfalls retain allocations without destroying them. “Local supply” must not spend one year's production twice through both running consumption and expansion quotes.

**Prelaunch funding approved — 2026-11-24:** confirming a founding/extra-settler allocation
requires available funds and reserves the quoted resources. Other spenders cannot use those
reservations. Editing atomically adjusts the reservation, rejecting unaffordable edits without
losing the existing commitment; cancelling before launch releases it fully. Debit the reservation
once at launch; launched shipments remain committed. Draft editing/open confirmation reserves
nothing. Fusion immediate launch reserves/debits in the same authoritative command, never twice.
The authoritative quote must reserve each promised local/import contribution without double use.
**Changed launch costs approved — 2026-11-24:** increased costs hold the allocation pending
explicit approval, preserving settlers and the existing reservation until edit/cancel. Never
silently increase a debit or consume extra funds. Decreased costs release excess funding.
Revalidate target eligibility; invalid targets remain blocked with an explicit reason, never
silently redirected. Retained allocations launch only under valid, approved and funded terms.

Secondary activation adds facilities without residents: approve a separate authored facility cost, with an explicit benchmark making it cheaper than equivalent founding. Per-resident growth costs alone cannot price a zero-population activation.

**Natural-growth payment approved — 2026-11-24:** calculate annual proposed growth and apply
only the affordable whole-resident portion. Pay expansion costs atomically when residents are
added, not later or through a new growth reservation. Matching local supply/reserves fund first,
without reusing running-consumption/storage budgets; Mercury shortfalls may use only above-target
unreserved stock. Do not require the entire annual proposed increase to be affordable, create
unfunded residents/debt or alter existing residents. Treatment of blocked whole-resident proposals
as future backlog remains to clarify; fractional progress retention is already approved.

**Later natural-birth clarification approved — 2026-11-24, supersedes growth funding gates:**
natural births do not require an upfront expansion payment or affordability check. Apply natural
population growth, then reflect increased ongoing Food/Minerals/Components demand and production
from actual assigned role residents. Local supply/reserves fund needs first; shortfalls become
imports at approved prices. If imports cannot be funded, show unmet demand without population
loss, debt, negative stocks or pretending unpaid supplies arrived. Do not accumulate a backlog
of births blocked by affordability; there is no such affordability gate.

This supersedes earlier affordable-partial-growth payment, blocked-growth-backlog and
automatic-growth Mercury buffer-protection rules. Player-ordered founding/extra settlers still
require advance funding/reservations; cloud/Terminator physical capacity rules and fractional
growth-progress retention remain. Earlier shortage rules must distinguish unfunded player
expansion from natural births. Long-term economic stability under natural growth is being
discussed; no automatic role balancing or permanent free-production bonus approved.

**Economic experience approved — 2026-11-24:** target stable mature economies, meaningful
deliberate expansion trade-offs and automatic imports, not a recurring three-resource balancing
treadmill. Natural population growth also increases output from actual assigned role residents;
do not model births solely as extra consumers. Balanced mature growth must be tested for drift
from role/growth/characteristic rules, not guaranteed by invented production or automatic focus
changes. Player expansion may reduce coverage and increase import costs; show all three projected
balances and Mercury costs before commitment. Existing-settlement investment/secondary focus
provide alternatives to new settlements. Avoid repeated annual shortage nags; notify meaningful
changes through existing feedback services. Historical civilization stays permanent but does NOT
guarantee supplies after unbalanced expansion. No permanent unlimited-supply unlock approved.
Exact growth tuning and anti-drift rules still need definition/verification.

**Focus-neutral natural growth approved — 2026-11-24:** Agriculture, Mining and City use the
same natural-growth rules under equivalent conditions; no City-only birth-rate bonus. Habitability
and population pressure remain relevant. City retains housing identity and Components production,
not privileged demographic growth. Different environmental conditions/secondary allocations still
need anti-drift validation; this alone does not promise immutable resource coverage.

**Natural-growth base approved — 2026-11-24:** initial baseAnnualGrowthRate is 0.005 (0.5%
per game year), before Habitability/population-pressure modifiers, equally across focuses.
This replaces the prototype 0.025 base for the planned v6 cutover, not an already-live tuning
change. Exact modifier/exception tuning and deterministic fractional-progress handling still
require integration/validation; hard project capacities remain.

**Ordinary growth curve approved — 2026-11-24:** annual rate =
`0.005 * (0.65 + 0.10 * habitabilityStars) / (1 + sqrt(population / softCapacity))`.
No extra focus/role multiplier. Use approved ordinary capacities, including 250,000 for eligible
zero-Habitability sealed settlements; actual stats stay unchanged. At soft capacity, pressure
halves the Habitability-adjusted rate; above it growth remains positive but diminishes. This
does not authorize an otherwise ineligible location or override hard cloud/Terminator capacity.
Cloud/Terminator rate adaptation remains to resolve; preserve fractional growth progress.

**Cloud growth approved — 2026-11-24:** use the ordinary approved rate formula with fixed
Habitability 3 and atmospheric hard capacity 973,750 as the population-pressure scale. Stop
resident growth at available capacity, accounting for reserved incoming residents; never create
overflow residents or consume their beds. No upfront growth funding gate.

**Terminator growth approved — 2026-11-24:** natural growth uses the approved formula's
three-star factor (growth only), with current completed bed capacity as the pressure scale.
Base capacity is 600,000, up to 900,000 through completed modules. Stop at unreserved capacity;
incoming reserved beds take precedence. No capacity from pending modules, population overflow,
ordinary tiers/output or new milestone qualification implied.

### D3 — secondary regional potential

**Secondary facility price approved 2026-11-25:** benchmark half the primary population at
activation, at 1 tonne Minerals + 0.3 tonnes Components per benchmark resident. No upfront Food
charge because activation adds facilities, not residents. Use matching local supplies first, then
approved delivered-material imports for shortfalls. Retain the approved aggregate whole-unit
payment rounding; do not round half an odd population into an extra facility resident. This
price benchmark is not the separately rounded secondary population-fill target.
At 900,000 primary residents, facilities cost 450,000 tonnes Minerals + 135,000 tonnes Components;
with neither available locally, the combined import price is 35 commonOre. No extra fuel surcharge.
Keep the benchmark multiplier and material rates editable in colonization JSON tuning.
This is half the materials of founding for the same population, not a guarantee of costing less
than a tiny new settlement. It neither reallocates residents nor grants instant secondary output.

**Approved 2026-11-25:** the cap is **50% of regional potential**, not a universal 0.5 multiplier.
Full regional role potential = regional soft capacity × base role rate × matching resource-star
modifier × current tier modifier. Secondary output is
`min(output from assigned secondary residents, 0.5 × full regional role potential)`.
This explicitly uses growth soft capacity as an authored role-output capacity, not a physical
yield estimate; it does not impose an ordinary population hard cap.

Example: a Developed region with Habitability 3 and Fertility 3 has soft capacity 2,250,000,
full Food potential 2,700,000 tonnes/year, and secondary Agriculture cap 1,350,000 tonnes/year.
300,000 assigned residents produce 360,000 tonnes/year; 1,125,000 reach the cap. Further
secondary residents still consume resources but do not increase output beyond the cap.

**Accounting/UI clarification:** preserve all primary residents and output at activation. Only
new arrivals/births fill the fixed secondary target first; after that, increments split 2:1.
Do not instantly redistribute residents or grant maximum secondary output. Keep role counts
internal and save-safe; city UI shows total residents, both focuses and their output, not
residents/workers assigned per focus. A capped-output explanation may show the limit without
exposing role headcounts.

### D4 — reserves when capacity shrinks

**Approved — 2026-11-24:** retain stock above newly reduced capacity, accept no surplus while
at/over capacity, and consume retained stock normally until below capacity. No arbitrary destruction.
Capacity expansion creates empty storage, not free goods. Apply this rule at runtime reconciliation;
previous prepared-kernel approval gates are not evidence that it is already active.

### D5 — unspun Venus mineral-production feasibility

**Explicitly deferred 2026-11-24:** [decision record](09-decisions.md). Land Mining is not approved. Cloud, Underwater and Terminator all have Minerals zero; yet the milestone requires 100% **local mineral production**. Current Wild Venus unlock only exposes cloud founding and transitions. Future resolution must explicitly approve a viable mineral-bearing access rule or revise the design. Imports must not masquerade as production. Cloud+Underwater diversity alone cannot supply minerals without another allowed environment/site. A valid profile must have a reachable, permitted producer for every required resource.

### D6 — Terminator megaproject

**Whole-project order/package split approved 2026-11-25:** player orders one complete base
project, not three parts. Atomically fund/enqueue internal Mercury packages: railway/causeways/
propulsion 400/120/20 and 12 baseline work-years; habitat/life support 250/100/60 and 8;
power/controls 150/80/20 and 4. Totals stay 800/300/100 and 24. Charge once; require all actual
deliveries before commissioning. Internal queue splitting is not separate player procurement.

**Partial approvals recorded 2026-11-22:** [Plan08 user decisions](08-decisions.md). Unspun/Cooling-complete/safe-route availability, onboard power, 600k base plus two 150k modules, base 800/300/100 with 24 fabrication years and module 150/60/20 with 6 fabrication years, and completed-bed reservation/retention are approved as initial tuning. User explicitly chose self-contained operation: no routine imports/exports or productive-section allocation. This supersedes the earlier shared-pool proposal for Terminator only; no fictitious planetary local-production credit.

**Coverage approved 2026-11-24:** [Plan09 decisions](09-decisions.md). Exclude self-contained internal demand from ordinary planetary Food/Minerals/Components coverage denominators, with zero ordinary pool consumption and zero planetary local-production credit. Residents count toward total population and Terminator environment diversity. Neither commissioning nor modules alone grant meaningful development.

**Meaningful development approved 2026-11-25:** Terminator qualifies at 600,000 actual residents.
Use a fixed threshold independent of module capacity; incoming/reserved settlers and empty beds
do not count. Two optional 150,000-capacity modules permit later expansion to 900,000 without
raising qualification. This adds no ordinary tier or planetary resource-production credit.
Underwater Developed remains an alternative; all other civilization requirements still apply.

Final route/safety authoring and growth rate remain unresolved; paid maintenance stays disabled. Full05A and funded05/06/07 dependencies remain incomplete; no broad D1/D2 approval or live activation. No fixed repair cadence, ordinary tiers or cloud conversion. Underwater Developed remains an independent qualification path.

### D7 — changing geography and landing tiers

**Mars coastline survival approved 2026-11-25:** author eligible settlement locations on land
surviving all planned coastline stages. Surroundings may become coastal, but settlements stay
surface-only on dry land: no flooding/adaptation mechanic, relocation cost/timer, marine conversion
or population loss. Actual regional trait changes still affect output and tiers, with no free
protection/output bonus. Regions lacking a surviving authored land location cannot offer ordinary
founding; do not invent dry ground in a fully submerged region.

Venus surface/coastal/underwater founding/descent eligibility still requires approval; do not
carry over current two-star underwater minimum as an approved v6 requirement.

**Underwater characteristic minimum approved 2026-11-25:** Venus underwater Agriculture/City
requires no extra Fertility/Habitability minimum. Zero matching stars means zero corresponding
output, with funded imports covering shortfalls under normal accounting. Habitability 0 uses
the approved sealed soft capacity of 250,000 and ordinary thresholds, without changing actual
traits. Required technology, physical ocean safety and authored site permissions remain separate
eligibility gates. Underwater Mining stays unavailable because underwater Minerals remain 0.
This supersedes any proposed two-star minimum, not unresolved physical/site permissions.

**Underwater secondary focus approved 2026-11-25:** underwater settlements remain single-focus
(Agriculture or City), with no secondary activation at Developed or higher. Normal population-derived
tiers, matching-role output and ordinary planetary-pool participation remain. This environment
exception supersedes applying ordinary two-focus rules to underwater settlements.

**Landing tier approved — 2026-11-24:** immediately derive current tier from retained population
and actual destination characteristics/ordinary thresholds. This replaces “always starts at
Established”; neither preserve the cloud tier as a minimum nor invent a redevelopment purchase.
Population, primary focus and history remain intact even if current tier decreases. Historical facts
are not revoked; secondary focus remains subject to current destination eligibility and payment.

### D8 — visible topology and presentation

**Ordinary network approved 2026-11-25:** show all local connections between ordinary settlements,
not one founding-parent line. A pair connects within two region-graph steps only if no third
ordinary settlement lies on a shortest route between the pair. Equivalently, suppress the pair
when a third settlement has distances to both endpoints summing to their shortest pair distance.
For A–B–C, show A–B and B–C, never the A–C shortcut. Retain all qualifying branch/loop edges,
render each undirected edge once, and recompute on settlement/geography changes rather than
population ticks. This supersedes the proposed oldest/ID parent-tree policy; no historical parent
is needed merely to draw these lines.

This is presentation, not supply routing or a new founding permission. Pending projects,
outposts, cloud and Terminator do not serve as ordinary reach anchors or shortcut blockers.
**Cloud network approved 2026-11-25:** call these cloud settlements to distinguish environment
from City focus. Author a separate atmospheric region/site graph and show dotted cloud-network
lines using the same local two-step/no-intermediate-shortcut presentation rule. First founding may
use any otherwise eligible atmospheric site; later founding must be within two atmospheric-region
steps of an existing aloft cloud settlement. Surface/underwater settlements are not atmospheric
reach anchors. Apply analogous single pending-root reservation protection; pending projects are
not completed reach anchors. Keep planetary supply pooling, including sharing with ordinary
settlements; lines and distance never gate supplies or add an import penalty. Do not manufacture
atmospheric adjacency from placeholder coordinates. Final graph/site authoring and live integration
remain pending; the terminology refactor does not activate this policy.

Validate empty/one-settlement, chain, branch,
loop, equal shortest-route alternatives and insertion-between-existing-settlements cases.

**Venus forecast palette approved — 2026-11-24:** teal, matching Mars, always labelled Forecast;
amber stays actual settlement identity. Reuse shared forecast tokens and preserve motion/scaling.
Economic labels/status colours are approved separately in Plan10, not forecast eligibility.
Approx. 50 regions is an authoring target, not an exact validator count.

### D9 — progression and outposts

**Progression approved 2026-11-24:** [exact decision record](09-decisions.md). First Era Complete requires exactly: (1) ≥1 Mars or Venus has earned permanent historical civilization/self-sufficiency under existing authored profile requirements, including population and local three-resource production coverage; (2) ≥1 Mars or Venus has earned separate canonical terraforming-complete achievement, including actual final-path/bio completion where required; (3) ≥50% Dyson coverage. Different planets may satisfy the two achievements. Both achievements are independent/permanent; civilization needs no terraforming and survives later deficits.

Replace `two_habitable_worlds`; do not add a fourth Earth/world habitability gate. Earth does not count merely existing, and canonical Earth habitability is no longer a decision dependency for this milestone. Integration awaits authoritative annual ownership/exact v6 cutover and D5 where applicable; no runtime activation approved here.

**Outpost approvals 2026-11-25:** unlock after First Era Complete plus completed Fusion Ignition
Theory and Closed-Loop Life Support; fixed 100 automatically recruited residents, no manual settler
allocation/growth. Upfront price bands are 120/180/40, 200/300/70 and 300/450/110
commonOre/rareMetals/polarVolatiles, explicitly authored per mission/site in editable JSON.
Includes power, habitat, equipment, deployment and standing support arrangements; no second
reactor bill or recurring supplies/imports/upkeep. No shortages or research pauses. Authored
discovery occurs 60 calendar game years after actual commissioning, not order placement.
Residents count population, not ordinary demand/coverage denominators, environment diversity or
Developed qualification. No ordinary output/local self-sufficiency credit or generic outpost RP
reward. This supersedes earlier isolated paid-import proposals throughout the programme; prepared
isolated-import kernels do not authorize their activation. Keep existing population-based RP intact.

Final sites (around five or fewer per world), discoveries, mission hazards, construction/delivery
timing and exact outer-world availability remain unresolved. Outer-world concepts are orbital
stations or authored atmospheric platforms, not gas/ice giant surface bases.

### D10 — zero-Habitability tiers and cloud development

**Zero-Habitability capacity approved — 2026-11-24:** otherwise eligible regional settlements at
Habitability 0 use sealed-pioneer soft capacity of 250,000 residents. Apply normal tier thresholds:
Established 37,500 (15%), Developed 100,000 (40%), Highly Developed 187,500 (75%). Actual
characteristics stay zero, without breathable-air or role-output bonuses. When Habitability improves,
use ordinary stars x 750,000 capacity. This resolves capacity/tier derivation only, not funding,
natural-growth tuning or environmental survival. No hard population cap/loss or zero-threshold
instant Highly Developed.

**Zero-star output approved — 2026-11-24:** zero matching stars means zero matching-role resource
output. This includes Agriculture at Fertility 0, Mining at Minerals 0 and City at Habitability 0.
Do not add a focus/founding restriction solely because current matching output is zero; preserve
otherwise eligible player choices and explain forecast/import implications. Never clamp to one star,
automatically switch focus or return undefined/NaN. This does not resolve zero-Habitability capacity,
growth/survival or cloud tier/secondary permissions.

**Cloud development approved — 2026-11-24, author-adjusted values:** cloud settlements use explicit
population thresholds: Established 142,500; Developed 381,250; Highly Developed 723,750.
Hard atmospheric capacity is 973,750 residents per authored site. These intentionally less-rounded
initial tuning values replace the proposed 150,000/400,000/750,000 tiers and 1,000,000 cap;
they are authored thresholds, not ordinary 15%/40%/75% calculations or scientifically validated limits.
Fixed production characteristics remain Fertility 3 / Habitability 3 / Minerals 0. No automatic
role choice, surface-region identity or ordinary reach anchor is implied.

Natural growth stops at atmospheric capacity; reject allocations exceeding remaining space before
spending, including already-reserved incoming residents in capacity checks. Descending removes the
atmospheric hard cap and uses the destination's ordinary soft-capacity rules while preserving
population, primary focus and history. D7 landing-tier treatment remains open. Cloud secondary
focus, growth-rate tuning and founding/site authoring remain separate gates; cloud tier approval
does not authorize secondary activation or automatically grant ordinary-only achievements.

**Cloud secondary focus decided — 2026-11-24:** cloud settlements remain single-focus while aloft.
Do not show an actionable atmospheric secondary-focus control. After descent, secondary focus may
be activated only under the destination's ordinary tier, environment/focus permission and funding
rules; no automatic secondary activation or population redistribution on landing.

## 4. Target architecture

**Cross-system event power decision approved 2026-11-25:** phase-event power costs reserve
operating power until the affected phase ends, never destroy panels or deduct physical coverage.
Expose named destination/amount allocations in the existing Dyson inspection modal/ledger;
reuse its accounting rather than add a separate power overview. Physical panel redeployment
remains distinct. **Percentage basis approved 2026-11-25:** take the authored percentage of
actual total generating output at acceptance, then persist that fixed power amount rather than
reserve a percentage that grows with the swarm. At 40% generating coverage, a 5% price is
equivalent to 2 coverage points' output; if generation doubles with the same panel tier, its
share falls to 2.5%. Never treat it as 5 full-swarm percentage points. Minimum-coverage unlocks
remain separate.

**Power clarity required 2026-11-25:** quote "Reserves 5% of current Dyson power output.
The required power stays fixed as the swarm grows. Released when this phase ends."
The percentage is a purchase-time quote, not an ongoing fixed share; use generated power/output
rather than coverage, and do not explain it solely with panel counts. Existing inspection modal
must show fixed committed power plus its changing percentage of current output after acceptance.

**Hardware fulfillment approved 2026-11-25:** replace generic `mercuryComponents` tokens with
authored named hardware requirements, one complete intervention order. Quote/fund all resource
costs and fabrication work atomically; use shared Mercury fabrication and actual delivery before
equipment-dependent benefits begin. Internal parts may be queue entries, not individual player
purchases. Do not equate old token counts with ore/tonnes/arbitrary jobs or bill a project twice.
Reuse real named equipment when applicable; exact per-intervention authoring remains required.
**Power-shortfall policy approved 2026-11-25:** check available power at acceptance; existing
accepted interventions remain effective if output later falls, with no automatic pause/restart.
Retain fixed reservations until phase end. Show overcommitment in the existing inspection modal
and block new commitments that do not fit remaining capacity; do not inflate generation or
pretend the ledger is balanced. This is intentionally a planning/allocation budget, not a hard
electricity/outage simulation, and supersedes the proposed automatic pause/resume mechanic.
Dated/save-safe integration remains pending.

### Separate concepts, keep one game-state owner

- `SettlementFocus`: Agriculture / Mining / City, permanent primary role.
- Ordinary regional settlement: region ID, surface/coastal/underwater environment, aggregate population, optional secondary allocation facts, identity and derived tier.
- Cloud settlement: authored site ID, engineered traits, permitted Agriculture/City focus, ordinary-style population development only where explicitly configured. Do not bind it to surface stats or reach.
- Terminator: one separate planet-level project/city record with finite capacity, modules, route and operational facts; no tier or ordinary secondary-focus fields by accident.
- Research outpost: authored POI record with fixed small population, upfront-funded implicit
  routine support and pending discovery; no recurring imports or ordinary focus/tier/network behaviour.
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
2. Snapshot pre-growth population, production and resource needs for the interval ending Y. Credit Mercury output once; expose approved budget/capacity. Overdrive has no recurring resource penalty.
3. Settle ordinary running consumption against production, then reserves, then imports. Outpost
   routine support is implicit; exclude it from simulated consumption/import payments.
4. Complete due projects/arrivals in stable year/ID order, and fund accepted population increments/expansion under D2. Route every increment through the same secondary-allocation function.
5. Apply annual settler grants, retained editable launch allocations and dispatch rules; retain already launched contracts.
6. Reconcile derived tiers, current coverage/capacity and aggregate population; evaluate independent milestones at that year's stable final state.
7. Let Mercury queue/Dyson work consume the approved remaining budget/capacity exactly once. Preserve arrival-only reconcile on load without replaying paid output.
8. Commit state/facts before emitting notifications/culture requests. No command/effect recursively processes the same interval.

Exact reservation and funding sub-order depends on D1/D2; lock it with real-service integration tests before activation. Plan05A's Mercury prerequisite now stamps work/deliveries/cloud foundation with supplied Y and reconciles arrivals at the timeline origin. This is not the full coordinator: colonization phase history still needs sufficient canonical producer boundaries; do not project the final phase backward across missed years.

[MercuryUpgradeService](../../../../src/app/core/systems/mercury-upgrade.service.ts) no longer has an annual debit effect; date throughput-changing upgrade commands under the same chronology contract, without reintroducing upkeep. [TerraformingService](../../../../src/app/core/systems/terraforming.service.ts) currently observes only the final year independently. Plan 05A owns a timestamped environment/transport boundary adapter and synchronization with its canonical progression collaborators; stepping colony years alone is insufficient. Preserve a minimal last-processed input baseline and unconsumed change facts where needed, not a general event-sourcing history. Same-year command handlers must catch the allocation pipeline up before changing an input used by earlier intervals.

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