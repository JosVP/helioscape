# Colonization — economy and population

Detailed questions/proposals: [programme gates](../plans/colonization-v6/README.md).

- **Normal Mercury cancellation approved 2026-12-10:** cancel only wholly unstarted
  construction/fabrication orders, refund exact originally paid materials and release their
  placement claim. Multi-package projects cancel only as a whole before the first package
  starts. No cancellation once work starts; maintenance non-cancellation remains unchanged.
  Mid-phase event remedies use the later instant-deployment contract, not queued cancellation.
  [Owning record](../plans/colonization-v6/05-mercury-allocation.md#normal-order-cancellation--approved-10-december-2026).
- **Normal Mercury queue priority approved 2026-12-10:** players may reorder waiting
  normal building/equipment jobs; new orders append and the active job remains uninterrupted.
  Preserve payments/progress; cancellation follows the unstarted-order contract above, with no
  internal package-edit approval.
  Separate maintenance work is unchanged.
  [Owning record](../plans/colonization-v6/05-mercury-allocation.md#normal-queue-priority--approved-10-december-2026).
- **Resident accounting boundary approved 2026-12-10:** closing-boundary births/arrivals
  update population/forecasts immediately; ordinary output and consumption begin the following
  year, not retroactively in the elapsed interval. Preserve actual arrival dates during catch-up;
  no new birth charges/gates or changes to upfront settlement funding. Other annual sub-order
  remains subject to chronology investigation.
  [Owning record](../plans/colonization-v6/05-mercury-allocation.md#resident-accounting-boundary--approved-10-december-2026).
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
  [Record](../plans/colonization-v6/04-economy-reserves.md).
- **Partial D2 approval 2026-11-24:** shortages preserve residents, expose unmet demand and block
  unfunded expansion/growth/arrivals; pending settlers/allocations retained, no debt/negative stocks.
  Mercury replenishment targets may be spent by imports, terraforming and colonization; new founding/
  settler commitments require available funding. Dyson production halts below any target and uses only
  excess. Future player targets cannot fall below initial baselines 1,000 commonOre / 300 rareMetals / 100 polarVolatiles.
  Panels consume excess commonOre/rareMetals, not volatiles; all three target gates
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
  [Record](../plans/colonization-v6/04-economy-reserves.md).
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
  [Record](../plans/colonization-v6/04-economy-reserves.md).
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
- **Settler progression approved 2026-12-10:** chemical → fusion only; no intermediate
  skyhook/cycler/ion/laser-sail settler modes, research stages or modifiers. Preserve approved
  travel/windows, existing `earth_fusion_drives` unlock and separate skyhook cargo functions.
  [Owning record](../plans/colonization-v6/06-settlers-transport.md#slice-2--launch-and-transport-integration).
- **Natural growth approved:**
  Natural-growth base is approved at 0.5%/year before Habitability/
  population pressure; ordinary curve is `(0.65 + 0.10 * stars) / (1 + sqrt(population/capacity))`
  with no extra role multiplier. Clouds use fixed Habitability 3 and 973,750 as pressure scale,
  respecting hard capacity/incoming reservations. Terminator uses the three-star growth factor
  and completed capacity as pressure scale, respecting reserved beds. Equal growth rules
  for all focuses under equivalent conditions are approved, with no City-only birth bonus.
  [Transport plan](../plans/colonization-v6/06-settlers-transport.md),
  [population plan](../plans/colonization-v6/03-population-focus.md).
- **Partial D10 approval 2026-11-24:** zero matching stars means zero role output, without an
  invented focus/founding restriction or automatic role change. Eligible zero-Habitability regions
  use sealed-pioneer capacity 250,000 and normal 15%/40%/75% tier thresholds, without changing stats.
  Cloud development uses explicit thresholds and an atmospheric hard cap, with fixed production
  traits and cap removal after descent; [exact values](../plans/colonization-v6/07-venus-environments.md).
  Cloud settlements remain single-focus aloft; secondary focus is available only after descent under
  ordinary destination eligibility/funding rules. Landing tier derives immediately from population
  and destination thresholds, preserving history even on tier decrease. Natural growth/survival remain open.
  [Record](../plans/colonization-v6/07-venus-environments.md).

## Addendum 2 — zero-Habitability area edge (unresolved 2026-12-11)

D10's sealed-pioneer capacity **250,000** and normal 15%/40%/75% thresholds remain approved.
Whether ordinary region area scales that exceptional baseline is **not approved**. Keeping it
unscaled is a proposal, not an inferred decision; no exceptional area tuning is authored yet.
Prepared A–E consumers therefore return `zero_star_size_policy` for the affected zero-star edge,
never zero capacity/free tiers. Positive-star preparation continues and historical awards remain
permanent. Resolve this narrow edge before activating affected runtime reads; do not reopen D3,
zero matching-star output, cloud or Terminator decisions. [Execution evidence](../plans/colonization-v6/10-e-handoff.md).
