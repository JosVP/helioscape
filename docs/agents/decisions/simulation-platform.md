# Other simulation and platform decisions

These are specification questions, not previously approved defaults:

- **Local Mercury power approved 2026-12-10:** early solar-powered RTS expansion; block
  consumers exceeding operational capacity. Paid queued consumers reserve demand; generation
  counts only when commissioned. Unstarted cancellation releases power/material/placement claims.
  Show available/used power, preferably a vertical sidebar bar. Mass-driver/panel launch plus
  a Mercury receiver enables later abundant power under the receiver contract below.
  CME solar damage pauses factories and prioritizes mining/refineries so repairs can be funded;
  deficit/recovery handling follows the clarifications below. No starting Dyson/fusion supply.
  **Rare mining shortfall approved:** keep mining/refinery output fully protected even when
  solar cannot cover it; explicit recovery abstraction, no invented generation or throttling/
  manual priorities. Keep this edge case small and preserve independent paid repair capacity.
  **Receiver transition approved:** commissioned Mercury receiver plus generating swarm;
  normal paid building with price/work/ID authoring pending. Actual available Dyson supply,
  no infinite amount, recurring fuel bill or cable management. Mass driver alone supplies no power.
  **Automatic recovery approved:** pause non-mining consumers/factories/powered launches
  during deficits; retain paid progress/backlogs. Generation, protected mining and independent
  repairs continue; automatically resume when operational supply covers the operational base.
  Waiting consumers still require capacity; distinguish pending claims from actual used power.
  [Owning record](../../GDD/mercury-additions.md#local-mercury-power--approved-10-december-2026-not-implemented).
- **Hidden-month clock approved 2026-12-10:** 12 internal months/year, no player-facing
  months. Construction/repairs/timed upgrades finish at monthly boundaries rather than whole
  years; next normal job starts at completion. Persist month/work/partial-month position.
  Possible 20x speed must not skip research/build/repair/events: chronological exactly-once
  catch-up independent of RAF rendering. Annual economic payments remain annual. Three seconds/
  year and a 20x control are possibilities, not newly approved tuning/UI. Not implemented.
  [Owning record](../architecture/state-and-loop.md#approved-hidden-month-clock--10-december-2026-full-contract-incomplete).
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
  **Mid-phase remedy supersession approved 2026-12-10:** instant fabrication/deployment for
  mid-phase terraforming event responses only, after one full atomic whole-unit material payment;
  no queue, work packages, delivery wait or second bill. Apply the authored response effect
  immediately, not instant completion of the whole phase. Named equipment/material prices still
  need authoring. Retain fixed power until actual phase end. Other infrastructure/projects retain
  their own construction/delivery rules; late-remedy delivery/cancellation cases are retired.
  [Owning record](../plans/colonization-v6/README.md#gate-ownership).
  **Shortfall simplification approved 2026-11-25:** verify available power before accepting a new
  commitment. Existing accepted interventions continue without automatic pauses/restarts if output
  later falls. Keep their fixed reservations until phase end; show overcommitted power honestly in
  the existing inspection modal and block new commitments that cannot fit. Never inflate generation.
  This is a planning/allocation budget, not an outage simulation; supersedes the pause/resume proposal.
  [Cost owner](../../../src/app/core/systems/terraforming/terraforming-cost.service.ts).
- **Science probes deferred 2026-11-25:** user is unconvinced there is a distinct gameplay
  benefit; do not implement optional missions, costs, work-reduction rewards or new terraforming
  gates. Survey findings as future unlock narration/world-building are a possible direction,
  not an approved new system. Earlier 5-year Mars / 4-year Venus remote-survey timing is
  provisional concept tuning only, not authorization to build. Revisit only with a clear purpose.
  [GDD](../../GDD/main-gdd.md).
- **CME-only damage scope approved 2026-11-30:** Mercury buildings and Dyson panels only;
  no ordinary age wear. Supersedes the 160-year grace/160-year decay and separate age-durability
  requirement below. Exclude temporary lasers, magnetic umbrellas and Venus shades; no essential
  protection failure or revoked terraforming. Mercury damage reduces output, not building
  destruction, population loss or automatic upkeep. Shared protective research benefits both systems
  and opens later research opportunities; exact bindings remain open. Damage severity, panel-loss
  model, repair/installation contracts and event-driven versus 160-year review timing need decisions.
  Venus exclusion is gameplay scope, not distance-based CME immunity. Terminator stays deferred.
  **Mercury severity approved 2026-11-30:** persistent 5-percentage-point production loss per
  damaging CME, accumulating to a 20% loss cap; explicit player repair restores output.
  This is Mercury only. Dyson CMEs affect a portion of the swarm, not a swarm-wide 5% efficiency
  debuff; affected fraction and destroyed versus repairable panels remain open.
  **Dyson consequence approved 2026-11-30:** hit panels are disabled until player repair,
  not destroyed; zero output from hit panels, full output from untouched panels. Preserve built
  panels; no full replacement bill plus repair. Affected fraction/cap, coverage presentation and
  repair contract remain open. Live destruction behavior is not yet changed.
  **Dyson strike size approved 2026-11-30:** disable 3.5% of currently operating, unprotected
  panels per damaging CME; exclude protected and already-disabled panels. Configurable JSON
  tuning. Cumulative cap, event cadence and whole-panel rounding remain to define.
  **Dyson cumulative cap approved 2026-11-30:** maximum 20% of constructed unprotected
  panels disabled; truncate new damage to headroom. Protected panels do not enlarge the allowance.
  Disabled panels remain built and repairable. Retrofit/rounding details remain open.
  **Shared CME approved 2026-11-30:** one event damages both systems under their separate
  rules, with one warning and combined report; no independent per-system rolls. Protected/capped
  equipment takes no further damage. Recurrence, first event and warning timing remain open.
  **CME recurrence approved 2026-11-30:** next event gap chosen within 120–200 game years
  after each event; JSON-configurable bounds, not an annual random chance. First-event anchor and
  warning timing remain open; preserve scheduled dates across load/catch-up.
  **First CME anchor approved 2026-11-30:** first actual Dyson-panel launch starts the initial
  120–200-year countdown once per campaign; production pauses neither reset nor suspend it.
  **CME warning approved 2026-11-30:** one combined report on impact, no advance countdown
  or pre-event warning. Supersedes shared-warning wording and old decades-ahead forecasts.
  Pause/modal behavior remains open.
  **Damage UI approved 2026-11-30:** first actual damage opens a combined overview/repair
  modal; subsequent damage posts a notification opening the same modal on click. Never pause
  or change existing clock state. Bottom-left Dyson panel button turns red with an exclamation
  icon when panels are damaged; clearing policy and Mercury-only indicator remain open.
  **Warning clearing/instant repairs approved 2026-11-30:** clear Dyson red/exclamation only
  when no disabled panels remain, not on reading the report. Player repair is instant, with no
  Mercury queue slots, work or transport. Pricing/action scope remains open; not automatically free.
  Protective installation is separate. Supersedes earlier proposed queued repair missions.
  **Repair pricing approved 2026-11-30:** Mercury lost-effectiveness fraction × base construction
  materials; Dyson 25% × construction materials of disabled panels. JSON-configurable coefficients,
  aggregate/ceil once per resource per action, identical whole-unit quote/debit. Unprotected overdrive
  should cost more to repair; surcharge rate and damage-time binding still need approval.
  **Overdrive premium approved 2026-11-30:** 1×/1.25×/1.5× repair materials for normal/
  +25%/+50% equipment actually benefiting from overdrive, fixed at damage time. No switching-off
  discount, no extra installed-upgrade basis or recurring upkeep. Severity/cap unchanged; charge
  only newly incurred damage and round per resource once at payment, not per hit.
  **Repair controls approved 2026-11-30:** Repair Mercury, Repair Dyson and Repair all in the
  combined overview; instant entire-system repairs, one atomic whole-unit payment per action.
  Unaffordable action shows shortages and mutates nothing; no partial repair/debt or per-item chores.
  **Mercury warning approved 2026-11-30:** separate persistent red/exclamation navigation
  badge opens the combined overview; normal Mercury navigation remains unchanged. Clear only
  when Mercury damage is repaired. Dyson warning stays panel-specific; reading clears neither.
  **Scheduled reviews removed 2026-11-30:** no 160-year reviews or periodic damage reminders;
  use actual damage reports, persistent badges and player-opened overview. Supersedes old cadence.
  **Protection payoff approved 2026-11-30:** fully applied CME protection prevents all future
  damage to covered Mercury and Dyson equipment. Research/application, old-damage restoration
  and live panel-tier reconciliation remain open; old faster-repair research has no instant-repair payoff.
  **Protection application approved 2026-12-10:** research unlocks separate paid **Protect
  Mercury** and **Protect Dyson** installations, instant and per system, without queue/travel.
  Research alone does not grant protection. Prices, old-damage restoration and future-equipment
  coverage remain open.
  **Protection restoration approved 2026-12-10:** installation includes the existing system
  repair bill, itemized separately; one atomic whole-unit payment protects and fully restores.
  Aggregate each resource and round up once; unaffordable actions change nothing. No free repair.
  **Future protection approved 2026-12-10:** after system installation, new equipment is
  automatically protected with protection materials included in construction quotes. No repeat
  retrofit chore. Premium rates and already-queued/paid-order cutover remain open.
  **Paid-order cutover approved 2026-12-10:** include paid unfinished/awaiting-launch
  equipment in the installation quote; it becomes protected when operational. Do not alter its
  original payment or charge protection twice. Unpaid orders use the new protected quotes.
  **Protection price approved 2026-12-10:** 20% of base construction materials for both
  systems, JSON-configurable; same rate for installation and future construction. No overdrive
  premium on protection. Existing repairs are extra; aggregate/ceil once per resource/payment.
  Panel-tier cost basis remains tied to the pending composition decision.
  **Mercury coverage/selectivity approved 2026-12-10:** include industrial output and power
  generation, but randomly affected buildings differ between CMEs; no uniform base-wide hit.
  Retain 20% per-building loss cap. Target probabilities and variable versus fixed hit severity
  remain open. No separate miner-crew damage contract is approved.
  **Mercury random damage approved 2026-12-10:** independently 50% chance per operational,
  unprotected building per CME; random 3–6 whole percentage-point loss on hit, capped at 20%
  accumulated loss. Replaces fixed 5-point hits. Probability/bounds are JSON-configurable;
  preserve resolved outcomes through saves without rerolling.
  **Panel efficiency/protection separation approved 2026-12-10:** efficiency tiers improve
  power conversion, not CME immunity. Immunity requires separate researched paid Protect Dyson
  installation. Rename misleading tier labels on implementation. Supersedes old bundled tier
  immunity; live code unchanged. Global versus mixed-generation upgrades remains open.
  **Global efficiency upgrade approved 2026-12-10:** one paid instant swarm-wide upgrade
  changes all existing panels and future production to the new efficiency tier. Keep damage
  and protection unchanged. No mixed generations/replacement queue. Upgrade pricing remains
  open; current flat prices are not implicitly approved.
  **Timed work revision approved 2026-12-10:** repairs and protection/efficiency upgrades
  take game time, show progress and scale with workload. Supersedes earlier instant-action
  timing, not approved prices. Workloads, payment/progress contract, benefit timing and
  parallelism/queue integration need decisions; 30 years for a 30%-coverage fleet was illustrative.
  **Protection research unlock approved 2026-12-10:** one project available after first
  damaging CME unlocks both system protection actions. Remove the obsolete Solar weather
  protocols prerequisite. Research duration/cost remain open.
  **Baseline work approved 2026-12-10:** Dyson repair: 1 baseline work-year per total-swarm
  coverage point disabled; protection/efficiency upgrade: 1 per coverage point upgraded. Mercury
  protection/max-20%-damage repair: 20% of original build time, repair scales down with damage.
  Example: a 5-year building needs 1 work-year at maximum damage or 0.25 at 5-point damage.
  Starting tuning, fractional work allowed, whole-unit payments; parallelism/queues remain open.
  **Parallel capacity approved 2026-12-10:** three Mercury work slots, one Dyson work slot,
  independent of normal construction/fabrication; both systems run simultaneously. Abstract
  capacity, no recruitable crews. Exact scheduling/payment/restoration remain open.
  **Incremental benefits approved 2026-12-10:** Mercury restores/protects per completed
  building; Dyson repairs/protection/efficiency roll out progressively per completed whole panel.
  Aggregate progress only, carry fractional work. Supersedes simultaneous fleet-wide efficiency
  application; retain one system order, with temporary old/new-efficiency quantities. No ongoing
  mixed-generation management. New-production behavior during rollout remains open.
  **Timed payment approved 2026-12-10:** full quoted materials upfront, one whole-unit
  payment; unaffordable orders do not start. Funded work has no later affordability stalls.
  Later CME damage is separate, never a silent addition to the paid order. Cancellation and
  new-damage treatment during work remain open.
  **New-production cutover approved 2026-12-10:** newly paid orders use target protection/
  efficiency as soon as paid system work starts, not after rollout ends. New protection is
  included in construction quotes and effective at commissioning. Existing paid unfinished
  equipment retains its retrofit contract; existing operational equipment still needs rollout.
  **Cancellation approved 2026-12-10:** no cancellation of funded repair/protection/efficiency
  orders after confirmation. Show cost, scope and estimated duration before payment; no
  rollback/refund mechanic. Preserve completed benefits and paid progress.
  **Integrated protection/repair approved 2026-12-10:** one pass takes the longer workload,
  not their sum; pay both material charges. Repair and protection apply together per completed
  building/panel. Example: 30 protection plus 6 repair work-years completes in 30.
  **Pending-work shielding approved 2026-12-10:** equipment included in active funded
  repair/upgrade work is shielded from new CME damage while pending/in progress. Scope is
  paid-order equipment only. After repair/efficiency completion vulnerability returns unless
  permanently protected; completed protection grants permanent immunity. No extra bill/reset.
  **Protection research duration approved 2026-12-10:** 20 baseline game years, separate
  from subsequent paid installation. Research-resource cost/live-system bindings remain open.
  **Order concurrency approved 2026-12-10:** one active repair/upgrade order per system,
  no prepaid waiting queue. Mercury uses its three internal slots, Dyson one; systems run
  together. Protection already includes existing repairs, without a prior repair order.
  **Efficiency pricing approved 2026-12-10:** per step, 20% of existing fleet current-tier
  construction-material value, JSON-configurable; include disabled panels, without repair or
  protection surcharge. One upfront aggregate/ceil payment. Future panels use target-tier
  normal construction prices. Validate construction cost/count scale before implementation.
  [Maintenance GDD](../../GDD/economy-logistics.md#infrastructure-health),
  [Mercury GDD](../../GDD/mercury-additions.md#cme-damage--approved-direction-30-november-2026).
- **Earlier orbital maintenance partial approval 2026-11-27 — superseded where noted above:**
  retain a light maintenance nuisance with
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
  **Wear timing and player control approved 2026-11-27:** 100% optional effectiveness for
  160 years after commissioning, then linear decline to 80% over another 160 years if unfixed.
  Repairs are explicit player component-fixing orders, not automatic maintenance. Protective
  equipment upgrades should remove recurring maintenance for covered equipment. Exact upgrade
  coverage, CME effects, installation contract and post-repair age reset remain open.
  No retroactive reduction of completed phase work.
  **Separate protections approved 2026-11-27:** durability eliminates ordinary age wear;
  CME shielding separately prevents solar-event damage for covered equipment. Neither grants
  the other automatically. Equipment coverage, research bindings and installation contracts
  remain open; live Dyson panel tiers are unchanged.
  [Maintenance GDD](../../GDD/economy-logistics.md).
- **Protective-research connections approved 2026-12-10:** narrative links only between
  CME engineering, exposed Mars/Venus equipment, Hadal materials expertise and future near-Sun
  construction. No new prerequisites/bonuses, universal armour, expanded damage scope or
  activation of deferred prestige content. Pressure/corrosion and heat rejection remain distinct.
  [Owning record](../../GDD/research-hub-gdd.md#mercury-operations).
- **Mercury miner movement/identity approved 2026-12-10:** mining trucks/haulers with
  an RTS harvester feel, not walking crew. Visual travel only; assignment/reassignment changes
  production immediately. Hauling cycles are included in rates; no travel-production loss,
  driver simulation or road gate. Preserve prices/capacity/scaling.
  [Owning record](../../GDD/mercury-additions.md#miner-system-supersedes-static-paths-miners-have-no-pathfinding).
- **Mercury miner capacity approved 2026-12-10:** three miners total per refinery,
  including its supplied starter miner. Preserve current assigned-miner scaling; no fourth
  slot/diminishing-return mechanic. Movement/reassignment remains separate.
  [Owning record](../../GDD/mercury-additions.md#miner-system-supersedes-static-paths-miners-have-no-pathfinding).
- **Mercury resource logistics approved 2026-12-10:** automatic/implied flow; no player-
  drawn roads, binary output-connectivity gate or route-removal penalty. Optional transport visuals
  do not control resources. Preserve placement/expansion/miner/queue decisions; miner movement
  and capacity remain separate. Supersedes old route-drawing proposals.
  [Mercury GDD](../../GDD/mercury-additions.md).
- **Desktop capability:** choose supported Tauri persistence/fullscreen APIs and verify runtime VSync
  capability before promising controls. This needs technical validation, not arbitrary gameplay tuning.
  [Desktop architecture](../ARCHITECTURE.md).
