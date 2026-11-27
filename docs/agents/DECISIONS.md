# Helioscape — decision index

Read only the relevant category. Implementation lives in [TODO](TODO.md); this is not a second backlog.
**Open** means no approval: linked proposals are suggestions, never shipped defaults.
**Approved** means decided, not necessarily implemented. Keep exact values in linked records rather
than duplicating them here. Record new approvals beside their owning specification, then update this index.

Continue the interview from [open-question handover](OPEN-QUESTIONS.md). That file distinguishes
remaining decisions, authoring reviews, technical checks and explicit deferrals; TODO owns implementation.

## Colonization — economy and population

Detailed questions/proposals: [programme gates](plans/colonization-v6/README.md#3-document-gaps-and-decision-gates).

- **Partial D1 approval 2026-11-24:** matching local Food/Minerals/Components cover their respective
  costs; Mercury funds remaining shortfalls. Earth food imports charge Mercury Ore for packaging/shipping.
  Revised Food imports cost 1 commonOre per 100,000 tonnes, plus polarVolatiles at 5% before fusion drives,
  0.5% after. Population/resource displays and spendable balances/quotes/reservations/debits use whole
  units; decimals allowed for Dyson coverage/power. Aggregate each resource within a payment, then
  round its cost up once; never per tonne/resident. Minerals imports initially cost 1 commonOre per
  36,000 tonnes; ordinary Components cost 1 commonOre per 6,000 tonnes. These approved 100x cheaper
  rates supersede the earlier initial conversions. Minerals/Components are delivered prices with
  no other stream/fuel charge; advanced equipment/special-project costs remain separate. Routine imports
  combine into one payment per planet/year after matching local production/reserves; explicit founding/
  project purchases are separate. **Routine import throughput supersession approved 2026-11-25:**
  imports cost resources only, with no fabrication/launch claim or additional throughput penalty.
  Remaining annual payment ordering still requires integration.
  Latest Mercury queue clarification supersedes abstract factory-year conversion proposals:
  one base-wide build queue, speed from factories/overdrive, normal buildings/terraforming at tail,
  ordinary building/terraforming work at tail. Latest settlement exemption supersedes priority
  insertion: founding/extra settlers bypass fabrication/queue, not funding/reservations/windows/
  transit. No settlement-priority ordering question remains. Routine imports stay automatic outside
  the visible queue, with no throughput effect. Cloud platforms and Terminator
  base/modules retain authored fabrication/delivery; resident allocations into completed capacity
  bypass fabrication, never create beds.
  Preserve paid progress.
  **Mercury overview requested 2026-11-25:** shared resource-bar hover breakdown per resource:
  current stock, mining income, Mars/Venus routine import expenses, other relevant income/spending
  and net yearly change. Show matching planet import costs in the planet panel; retain resource
  attribution and avoid showing imports as building upkeep.
  **Display basis approved 2026-11-25:** projected annual balance first; last processed year's
  actual income/payments in extra detail. Include all relevant flows (including panel materials)
  so net reconciles; list one-time purchases separately from recurring rates. Distinguish forecast
  needs from actually funded imports; no invented live v6 bills.
  Production/natural growth retain unfinished fractional progress across years/save-load and credit
  only whole resources/residents; remainders cannot be spent or counted as residents.
  Annual consumption aggregates per planet/resource then rounds up once; latest outpost policy
  excludes their implicit routine supplies from simulated demand/payments entirely.
  Storage capacity rounds down after calculating 120% of whole annual need; D4 retains excess stock.
  [Record](plans/colonization-v6/README.md#d1--import-resource-mapping-and-output-opportunity-cost).
- **Partial D2 approval 2026-11-24:** shortages preserve residents, expose unmet demand and block
  unfunded expansion/growth/arrivals; pending settlers/allocations retained, no debt/negative stocks.
  Mercury replenishment targets may be spent by imports, terraforming and colonization; new founding/
  settler commitments require available funding. Dyson production halts below any target and uses only
  excess. Future player targets cannot fall below initial baselines 1,000 commonOre / 300 rareMetals /
  100 polarVolatiles. Panels consume excess commonOre/rareMetals, not volatiles; all three target gates
  still apply. Basic panels initially cost 6 commonOre + 2 rareMetals per 4 trillion new panels,
  aggregated/rounded up per resource once annually, never rebilled for backlog.
  Mid/hardened both cost 7 commonOre + 3 rareMetals per 4 trillion, no retroactive charge; existing
  one-time upgrades remain separate. Year ordering remains open.
  Existing residents' routine needs precede new automatic growth and Dyson;
  preserve paid commitments. Shortages share funding proportionally to uncovered planetary bills,
  in whole units with year-alternating equal-remainder ties. Prelaunch founding/settler confirmation
  reserves quoted funds; edits adjust atomically, cancellation releases, launch debits once.
  Increased launch costs hold allocations/reservations for explicit approval; decreases release excess.
  Latest natural-birth clarification supersedes affordable growth/payment/buffer gates: births
  have no upfront expansion charge or affordability check. Increased ongoing needs use local
  supply/reserves then paid imports; unmet demand is explicit, never debt/loss/free imports.
  Player founding/extra settlers still require advance funding. Physical capacity remains separate.
  Target stable mature economies with natural worker/output growth, automatic imports and meaningful
  previewed expansion trade-offs, not recurring balancing or unlimited post-achievement supplies.
  Exact growth tuning/anti-drift rules remain open. Invalid targets stay blocked, never redirected.
  Remaining work order remains open.
  **Secondary activation price approved 2026-11-25:** benchmark half the primary population at
  activation; charge founding material rates of 1 tonne Minerals + 0.3 tonnes Components per
  benchmark resident, no Food charge. Matching local supplies first, approved imports for shortfalls;
  no new residents or instant output. Keep multiplier/rates editable in colonization JSON tuning.
  [Record](plans/colonization-v6/README.md#d2--insufficient-supply-growth-funding-and-reservation-priority).
- **Mercury no-upkeep approved 2026-11-24:** overdrive is intended as a permanent engineering/
  power-efficiency upgrade, without recurring resource charges; ordinary buildings have no routine
  resource upkeep either. Annual penalties/shortage auto-disable removed. Latest direction replaces
  the earlier flat base-wide purchase: price upgrades per eligible building, tier 1 at 20 commonOre/
  10 rareMetals, tier 2 at 40/20. Players upgrade individual refineries/factories; newly built
  machines start unupgraded. Tier 2 costs an additional 40/20 after tier 1, total 60/30 per
  fully upgraded building; final bonus is +50%, not +75%.
  Unlocks are 25%/50% Dyson coverage, retained after coverage loss; tier 2 requires purchased tier 1.
  Installation applies immediately after payment, no queue/timer/shutdown. Per-building state/UI
  and selector replacement remain to implement. Approved benefits are +25%/+50% to refinery
  extraction and Dyson factory output, not component fabrication speed or launch capacity. Refinery
  integration awaits the permanent-upgrade cutover. Latest queue clarification additionally requires
  factory upgrades to improve shared build speed, superseding the earlier component-speed exclusion.
  **Shared fabrication scaling approved 2026-11-25:** for N factories, shared speed is
  `sqrt(N) × average purchased factory multiplier` (1 / 1.25 / 1.5). Mixed upgrades contribute
  proportionally; upgrading the full fleet preserves +25%/+50% speed. A 24-baseline-work-year job
  takes about 8.5 years with eight unupgraded factories, 5.7 with eight fully upgraded, before
  queue wait/delivery. Only shared construction/component fabrication uses this scaling, not Dyson
  panel output, refinery extraction or launch capacity.
  **Bootstrap clarified 2026-11-25:** preserve the existing Mercury mission/tutorial deployment,
  which supplies the initial infrastructure including the first factory. No new 1× zero-factory
  construction mechanic or campaign-start factory. Shared-speed integration must preserve that flow.
  Existing construction/productive-input/power
  costs are not removed.
- **D3 approved 2026-11-25:** full regional role potential = soft capacity × base role rate ×
  matching resource-star modifier × current tier modifier. Secondary output is the lesser of
  output from its assigned residents and 50% of that potential; no extra blanket 50% penalty.
  Preserve existing residents at activation, fill the fixed secondary target with new residents,
  then split subsequent increments 2:1. Role population accounting stays internal: UI shows total
  residents, primary/secondary focuses and their output, never residents/workers per focus.
- **D4 approved 2026-11-24:** retain stock after capacity shrink, consume it normally, accept no new
  surplus while at/over capacity; expansion creates empty space, not goods.
  [Record](plans/colonization-v6/README.md#d4--reserves-when-capacity-shrinks).
- **Annual settler scope approved:** one shared Earth pool for eligible Mars/Venus destinations;
  latest starting-grant approval replaces the old 420,000 Mars / 200,000 Venus grants with
  **60,000 shared settlers once at the first colonization unlock**. Unlocking the other planet
  adds no starting grant and no second annual allowance. Approved rate: **3,000 settlers per game year shared**.
  Keep the annual rate plainly editable in the colonization JSON balancing configuration, not
  hardcoded in TypeScript; replace obsolete cadence tuning at coordinated cutover.
  Keep the shared starting allowance easily editable in colonization JSON tuning too.
  Ordinary founding retains its 10,000-resident minimum; the shared opening pool therefore funds
  at most six minimum-sized allocations by population alone, not six free/guaranteed settlements.
  Keep 10,000-person allocation steps too: roughly 120,000 new shared settlers accrue per Venus
  window cycle and 160,000 per Mars cycle if none are allocated elsewhere. Annual grants remain
  3,000, not rounded to allocation steps; retain unallocated remainders.
  First annual grant is due one full game year after the first Mars/Venus colonization unlock;
  no pre-unlock accumulation. Later planet unlocks neither restart nor duplicate annual grants.
  Unused annual settlers accumulate on Earth without cap or expiry; the availability pool has
  no simulated births or upkeep. Waiting for funding/windows does not discard settlers.
- **Launch windows approved:** orbital-alignment schedule shared by settler dispatch, countdown
  and orrery, using current visual speeds (about 53 game years Mars / 40 Venus between windows).
  Replace fixed 80/60-year dispatch; first dates follow alignment, not old offsets. These intervals
  are derived, not independent tuning constants; changing visual orbital speeds changes gameplay.
- **Chemical travel approved:** retain editable gameplay durations of 4 game years to Mars and
  3 to Venus, separate from orbital-alignment departure timing.
- **Fusion travel approved:** 1 game year to either planet, no launch-window wait, only for
  explicitly committed funded allocations; never auto-fill from the Earth pool.
- **Open transport tuning:** intermediate transport-upgrade mapping.
  Natural-growth base is approved at 0.5%/year before Habitability/
  population pressure; ordinary curve is `(0.65 + 0.10 * stars) / (1 + sqrt(population/capacity))`
  with no extra role multiplier. Clouds use fixed Habitability 3 and 973,750 as pressure scale,
  respecting hard capacity/incoming reservations. Terminator uses the three-star growth factor
  and completed capacity as pressure scale, respecting reserved beds. Equal growth rules
  for all focuses under equivalent conditions are approved, with no City-only birth bonus.
  [Transport plan](plans/colonization-v6/06-settlers-transport.md),
  [population plan](plans/colonization-v6/03-population-focus.md).
- **Partial D10 approval 2026-11-24:** zero matching stars means zero role output, without an
  invented focus/founding restriction or automatic role change. Eligible zero-Habitability regions
  use sealed-pioneer capacity 250,000 and normal 15%/40%/75% tier thresholds, without changing stats.
  Cloud development uses explicit thresholds and an atmospheric hard cap, with fixed production
  traits and cap removal after descent; [exact values](plans/colonization-v6/README.md#d10--zero-habitability-tiers-and-cloud-development).
  Cloud settlements remain single-focus aloft; secondary focus is available only after descent under
  ordinary destination eligibility/funding rules. Landing tier derives immediately from population
  and destination thresholds, preserving history even on tier decrease. Natural growth/survival remain open.
  [Record](plans/colonization-v6/README.md#d10--zero-habitability-tiers-and-cloud-development).

## Colonization — geography and Venus

- **D5 deferred by user (2026-11-24):** viable local minerals for unspun Venus. Land Mining is **not**
  approved; imports cannot count as local production. [Record](plans/colonization-v6/09-decisions.md#d5--explicitly-deferred).
- **Partial D7 approval 2026-11-24:** descent tier derives immediately from population/destination
  thresholds, not a forced Established tier or retained cloud-tier minimum.
  **Mars coastline approval 2026-11-25:** author ordinary settlement locations on land surviving
  every planned coastline stage. Regions may become coastal; no flooding/adaptation mechanic,
  relocation cost/timer, marine conversion or population loss. Actual changing traits still affect
  output/tiers. No ordinary founding without a surviving authored land location.
  Venus surface/coastal/underwater permissions and environment-specific secondary treatment remain open.
  **Underwater star policy approved 2026-11-25:** Venus underwater Agriculture/City has no extra
  Fertility/Habitability minimum. Zero matching stars means zero output; approved imports cover
  funded shortfalls. Required technology, physical ocean safety and authored site permissions remain
  separate gates. Underwater Mining remains unavailable at fixed Minerals 0.
  **Underwater focus policy approved 2026-11-25:** underwater settlements remain single-focus,
  Agriculture or City. No secondary-focus activation, even at Developed or higher; ordinary
  population-derived tiers, production and planetary-pool participation still apply.
- **Open geography:** actual shared-edge planetary boundaries, final atmospheric names/positions,
  environment/POI permissions and recommendations. Samples/placeholders are not production geography.
  [Geography plan](plans/colonization-v6/02-geography-reach.md).
- **Partial D8 approval 2026-11-24:** Venus forecasts use labelled teal like Mars; Plan10 economic
  labels and existing green/warm-warning status tokens approved.
  **Ordinary network approved 2026-11-25:** show all local ordinary-settlement connections within
  two region-graph steps, omitting a pair if another settlement lies on a shortest route between
  them. A–B–C shows A–B and B–C, not A–C. Branches/loops retain all qualifying edges.
  Recompute on settlement/geography changes, not population ticks; no one-parent historical tree.
  **Cloud network approved 2026-11-25:** use the name cloud settlements to
  distinguish environment from City focus. Show their own dotted network over a separately authored
  atmospheric region graph. First cloud settlement may use any otherwise eligible site; later
  founding is within two atmospheric-region steps of an existing cloud settlement, not a surface
  anchor. Keep planetary supply pooling; lines/proximity do not gate supplies or add import costs.
  Atmospheric geography/adjacency still needs authoring; do not infer edges from placeholder sites.
  Connections are presentation, not supply routes. [D8 detail](plans/colonization-v6/README.md#d8--visible-topology-and-presentation).

## Terminator megaproject

- **Approved 2026-11-22:** availability concept, self-contained operation, capacity/modules, construction
  tuning and completed-bed reservation/retention. Exact costs, years and constraints:
  [08 decisions](plans/colonization-v6/08-decisions.md#approved).
- **Approved 2026-11-24:** exclude internal demand from ordinary three-resource coverage; no planetary
  production credit; residents count population/diversity.
  [Coverage record](plans/colonization-v6/09-decisions.md#d6--terminator-coverage-approved-development-unresolved).
- **Open D6:** final route/safety and unlock bindings. Natural growth
  approved at the shared formula's three-star factor with completed capacity and reserved-bed limits.
  **Meaningful development approved 2026-11-25:** Terminator qualifies at 600,000 actual resident
  population, fixed independently of expansions. Commissioning/modules/reserved or incoming
  settlers do not qualify. Two 150,000-resident modules may expand capacity to 900,000 afterward
  without raising the threshold. No ordinary tier or planetary production credit. Underwater
  Developed remains an alternative. Paid maintenance stays deferred; route drafting is not approval.
  **Package/order approved 2026-11-25:** one player order for the complete base project; internal
  Mercury queue packages are route/propulsion 400/120/20 and 12 work-years, habitat/support
  250/100/60 and 8, power/controls 150/80/20 and 4. Total 800/300/100 and 24, charged once.
  Atomically queue all packages; no three separate player purchases. Commission only after all arrive.

## Progression and outposts

- **D9 progression approved 2026-11-24:** First Era Complete requires permanent Mars/Venus civilization,
  separate Mars/Venus terraforming completion, and ≥50% Dyson. Different worlds may satisfy achievements;
  no extra Earth/habitability gate. [Exact record](plans/colonization-v6/09-decisions.md#d9--first-era-complete-progression-approved).
- **D9 outposts open:** late-universe arc unlock/discoveries, funding limits and per-world sites.
  Progression approval does not authorize outposts or new generic RP bonuses.
  **Unlock approved 2026-11-25:** require First Era Complete plus completed
  `earth_fusion_ignition_theory` and `moon_closed_loop_life_support`. Reuse real achievement/
  research selectors; the open-ended universe arc has no completion event. No new research node.
  **Staffing approved 2026-11-25:** fixed 100 residents per completed outpost, no natural growth
  or manual settler allocation. Staffing is implicit from Earth or existing planetary settlements;
  no required 100-person player allocation from the shared Earth pool. Recruitment/transfer is not
  a separately managed mechanic. Residents still count toward planetary totals, not diversity or
  Developed qualification. Funding, unlocks, discovery delays/content and sites remain open.
  **Establishment price bands approved 2026-11-25:** supported planetary 120 commonOre /
  180 rareMetals / 40 polarVolatiles; hostile environment 200/300/70; extreme remote 300/450/110.
  One payment includes power, habitat, equipment and deployment; no second reactor bill.
  Author each site's band/price explicitly in editable JSON; routine imports remain separate.
  Giant-planet concepts use orbital stations or authored atmospheric platforms, not surface bases.
  Approval sets price bands, not final outer-world sites, discoveries, unlocks or construction timing.
  **Discovery timing approved 2026-11-25:** initial 60-game-year research duration after actual
  commissioning/construction and delivery completion, not order placement. Keep explicit editable
  per-site delay in JSON. Results are authored discoveries, not guaranteed life/positive findings;
  **Routine-support supersession approved 2026-11-25:** upfront investment only. Standing support
  from Earth/Mercury/local settlements is implicit in establishment; no recurring Food/Components
  debit/import bill, shortage or research pause. Discoveries occur 60 years after commissioning.
  Outpost residents count population, not ordinary demand/coverage denominators; no ordinary
  output or self-sufficiency credit. This replaces earlier isolated paid-import proposals.
  **Site limit approved 2026-11-25:** maximum five unique authored outpost sites per world,
  fewer when appropriate. Each needs a distinct location, experiment and discovery; no repeatable
  generic stations or requirement to fill all five slots. At fixed staffing, maximum 500 residents/world.
  [Outpost plan](plans/colonization-v6/12-outposts-validation.md).

## Other simulation and platform decisions

These are specification questions, not previously approved defaults:

- **Phase-event power approved 2026-11-25:** event power costs reserve operating power until
  the affected phase ends, never destroy/spend panels or reduce physical coverage. Show each
  allocation/destination in the existing Dyson inspection modal/ledger, not a second power overview.
  **Percentage basis approved 2026-11-25:** multiply actual total generating output at acceptance
  by the authored percentage, persist that fixed power commitment through the phase, and do not
  increase demand as generation grows. At 40% generating coverage, a 5% cost uses output
  equivalent to 2 coverage points, not 5 points. Minimum-coverage unlocks stay separate.
  **Power wording clarified 2026-11-25:** quote "Reserves 5% of current Dyson power output.
  The required power stays fixed as the swarm grows. Released when this phase ends." Use output,
  not physical coverage; percentages alone or panel counts are insufficient. After commitment,
  show the fixed power amount plus its share of current output, not the original 5% as a live rate.
  **Hardware approved 2026-11-25:** replace generic `mercuryComponents` costs with authored named
  hardware projects, one complete player order, funded shared-queue fabrication and actual delivery.
  Quote full resource/work costs; no separate parts shopping, arbitrary token conversion or
  double billing. Reuse existing named equipment where applicable; benefits requiring delivery
  start after arrival. Per-project authoring remains pending.
  **Shortfall simplification approved 2026-11-25:** verify available power before accepting a new
  commitment. Existing accepted interventions continue without automatic pauses/restarts if output
  later falls. Keep their fixed reservations until phase end; show overcommitted power honestly in
  the existing inspection modal and block new commitments that cannot fit. Never inflate generation.
  This is a planning/allocation budget, not an outage simulation; supersedes the pause/resume proposal.
  [Cost owner](../../src/app/core/systems/terraforming/terraforming-cost.service.ts).
- **Science probes deferred 2026-11-25:** user is unconvinced there is a distinct gameplay
  benefit; do not implement optional missions, costs, work-reduction rewards or new terraforming
  gates. Survey findings as future unlock narration/world-building are a possible direction,
  not an approved new system. Earlier 5-year Mars / 4-year Venus remote-survey timing is
  provisional concept tuning only, not authorization to build. Revisit only with a clear purpose.
  [GDD](../GDD/main-gdd.md).
- **Orbital maintenance partial approval 2026-11-27:** retain a light maintenance nuisance with
  an initial combined review cadence of **160 game years** (5 minutes 20 seconds at 2 seconds/year),
  editable in content tuning. Hint at relevant hardening research in the third CME damage
  event/message, using actual research availability/status rather than a fictional unlock.
  Keep CME-damage occurrence counts separate from service reviews. Exact wear, ignored-service
  consequences, repair costs, hardening benefits and review scheduling anchor remain to approve.
  This does not reactivate deferred Terminator maintenance or ordinary Mercury-building upkeep.
  **Ignored-service consequence approved 2026-11-27:** at most 20% loss of optional equipment
  benefit; service restores full effectiveness. No population loss, essential-protection failure or
  revoked terraforming achievement. Example: a 20-year optional acceleration falls no lower than
  16 years. Exact wear progression, service delivery timing and prices remain open.
  [GDD](../GDD/main-gdd.md).
- **Mercury routing:** resource-flow/connectivity and unit movement rules; no inferred power simulation.
  [Mercury GDD](../GDD/mercury-additions.md).
- **Desktop capability:** choose supported Tauri persistence/fullscreen APIs and verify runtime VSync
  capability before promising controls. This needs technical validation, not arbitrary gameplay tuning.
  [Desktop architecture](ARCHITECTURE.md).

## Maintenance rule

TODO contains only remaining actions and short blockers. Keep completed work out; use Git history and
existing handoffs for evidence. Do not copy entire decision records/status reports into TODO or preload
all linked documents. Approved records remain durable even after their implementation task is removed.