# Plan08 — user decisions — 2026-11-22

Read with [Plan08](08-terminator-project.md), [Plan07 handoff](07-handoff.md) and source.
Interactive decisions recorded here supersede the earlier Plan08 shared-production proposal and
the GDD's routine shared-supply description for Terminator only. Other Venus environments are unchanged.
This is a decision record, not a second backlog; deferred work remains in [TODO](../../TODO.md).

**2026-12-18 propulsion-event decisions:** every propulsion failure
opens a culture-event modal without pausing game time. Other modals wait until it closes, using the
shared modal queue; verify that this combination works. If Mercury cannot afford the repair, the
player may close the modal and incur a repair debt. Keep spendable resource balances non-negative,
show the outstanding amount, and allocate newly refined Mercury resources to that debt before normal
spending resumes. The user wants this rare edge case included in the playtest checklist. A single
unit failure must not stop the city or harm residents; no routine upkeep. The approved costs, failure
timing, reservation priority, research and upgrade contract are recorded in
[Plan 13](13-venus-moons-water-life.md), which owns implementation and verification status.

**2026-12-16 consultation supersession:** a clearly labelled playable provisional route is authorized.
New Terminator projects require physically unspun Venus and cannot start after day/night mirrors are
operational; an already paid project may finish. Its route remains reserved while the project or city
exists. If Venus physically spins from a moon impact, or mirrors become operational before either
exists, release the route regions. Terminator
immigration comes from Earth only. The later propulsion decisions above authorize failure repairs,
not routine upkeep.

**2026-12-16 arrival-support signoff:** the user approved the current Terminator transport
interpretation. Charge the existing base first-year support invoice once at the base multiplier when
Earth settlers launch; do not create a funded-support receipt or annual import offset. This approval
is specific to Terminator arrivals and does not resolve other D1/D2 funding gates.

An existing city may optionally be decommissioned by allocating every resident to existing or newly
founded Venus settlements. Planning includes a remaining-residents counter and an Abort/Confirm
summary; Abort discards the entire draft. After confirmation, pay once and do not permit cancellation.
Residents move progressively over a short provisional duration; remove the city only after the last
arrival. Relocation costs half normal colonization costs and has no separate dismantling fee or refund.

**2026-11-24 denominator supersession only:** [09 decisions](09-decisions.md) resolve the coverage
denominator question below: exclude self-contained internal demand from ordinary planetary coverage,
with zero pool consumption and zero planetary local-production credit. Population/diversity still count.
This dated note records only the denominator decision; current completion and release status appears
below. Meaningful-development eligibility was superseded on 2026-11-25 as recorded under
[Milestone scope](#milestone-scope-superseded-2026-11-25).

## Approved

- **Availability:** unspun Venus only, Cooling complete and an approved safe twilight route.
  No existing cloud settlement or ordinary surface settlement required. Onboard power is part of the
  commissioned project; no external Venus relay/receiver prerequisite or routine power import.
  Cooling completion alone does not prove route safety. Operation waits for all required deliveries.
- **Capacity:** 600,000 base residents; at most two modules of 150,000 each; maximum 900,000.
  These formerly illustrative numbers are now explicitly approved as adjustable initial playtest tuning.
  Pending modules count toward the module maximum; only completed modules add resident capacity.
  Construction creates capacity, not residents. No ordinary tiers or secondary focus.
- **Base construction:** 800 Common Ore, 300 Rare Metals, 100 Polar Volatiles; 24 years of
  Mercury fabrication work, split across three project packages. Includes city, whole railway/causeway
  route, three propulsion units and onboard self-sufficiency systems.
- **Each module:** 150 Common Ore, 60 Rare Metals, 20 Polar Volatiles; 6 fabrication years.
  Prices/durations are adjustable initial playtest tuning, not validated funded-economy balance.
  **Base package split approved 2026-11-25:** railway/causeways/propulsion 400/120/20 and
  12 baseline fabrication work-years; habitat/life-support/self-contained support 250/100/60
  and 8; power/controls 150/80/20 and 4. Totals remain 800/300/100 and 24.
  **Player interaction:** order the whole base project once. Internal Mercury queue entries may
  split fabrication, but atomically reserve/fund/enqueue the complete project with no three
  individual player purchases or partially submitted base. Charge once, never again per package;
  all required deliveries must arrive before commissioning. Module projects retain their own
  approved complete-project price/workload.
  Normal queue wait and delivery transit add to fabrication time; no guaranteed 24/6-year arrival.
  Preserve existing Mercury queue/delivery ownership and fund atomically through Plan05.
- **Self-contained operation:** user's concept is a self-sufficient cruise ship, but a train.
  Supplies its own routine food, power and other living needs. No routine Food/Minerals/Components
  imports or exports, no productive-section resident allocation, no ordinary running-consumption
  debit from the Venus pool and no separate simulated internal economy. Mercury construction/module
  payments remain. This explicitly replaces the proposed 40% Agriculture / 10% Components model.
  Do not manufacture local mineral/component production credit for planetary milestone calculations.
  Residents and Terminator environment still count toward Venus population/diversity.
- **Capacity admission:** reserve completed beds before settlers launch, accounting for existing
  residents and earlier incoming flights. Natural growth uses only unreserved space. No beds from
  unfinished modules. Excess requested settlers remain available on Earth. Unexpected arrival
  conflicts retain the unsettled flight/settlers, without population loss, overfilling, duplicate charge
  or automatic return. This approves a Terminator-specific conservation rule, not all D2 funding
  priorities or a natural-growth rate. At the time of this decision, persisted paid
  reservation/retention adapters still needed Plan06.
  **Implementation update 2026-12-16:** paid Plan06 allocations, launch debit, completed-bed
  reservations and retained Terminator arrivals are now active for already commissioned city records.
  Current-save records keep the existing `existing_settlement` target shape.
- **Maintenance scope, superseded by Plan 13:** original Plan08 deferred paid repairs. The later
  approved failure cadence, prices, debt and upgrade are recorded above and in Plan 13. One
  propulsion-unit failure preserves movement and population; no recurring upkeep/death.
- **Route task:** draft a fixed route for user review. Permission to draft is not final geography
  or safety approval. The current POC route and safety mapping were blind-approved for Plan08 closure
  on 2026-12-17, pending the user's full colonization playthrough and later feedback. This is not
  final release approval. Respect canonical Venus orientation, twilight compatibility, reclaimed
  shallow-ocean causeways and short unavoidable bridges. No editable track/pathfinding/travel-speed
  simulator.
- **Milestone scope, superseded 2026-11-25:** meaningful development qualifies at **600,000
  actual Terminator residents**. This fixed threshold represents a well-established base train;
  neither commissioning, empty beds, incoming/reserved settlers nor modules alone qualify.
  Two optional 150,000-capacity modules allow expansion to 900,000 without raising the threshold.
  No ordinary tier or planetary resource-production credit is created. Underwater Developed
  remains an independent alternative; other civilization requirements remain unchanged.

## Blind approval and remaining release work

- **Blind approval — 2026-12-17:** the user accepts current POC route/safety and Terminator UI visuals
  for Plan08 closure without visual inspection. The user plans one full colonization playthrough and
  will provide feedback; that feedback may reopen these items. This approval is not final release
  geography or a claim that visual testing passed.
- Final human-authored route waypoints, safety/environment references and authored unlock bindings
  remain release work. The POC route may support current gameplay and testing.
- Paid propulsion repairs are tracked in Plan 13; routine upkeep remains excluded.
- The growth curve and capacity pressure are approved and implemented. The self-contained city is
  excluded from ordinary planetary coverage demand; population and diversity still count.
- Plan05 annual funding, Plan06 transport and Plan07 live adapters/current-save cutover are active.
  These are not open Plan08 implementation gates.

## Implementation references

Base commissioning, resident transport, module expansion, annual evaluation and relocation are
implemented in the owners below. Supplied funding is not a paid receipt unless the owning command
records the payment.

Inspect [special-project model](../../../../src/app/core/models/colonization-special-project.model.ts),
[config](../../../../src/app/core/models/colonization-contract-config.model.ts),
[Mercury year processor](../../../../src/app/core/systems/mercury-build-year-processor.service.ts),
[build commands](../../../../src/app/core/systems/mercury-build.service.ts),
[prepared cloud arrivals](../../../../src/app/core/systems/colonization/colonization-prepared-cloud-arrival.ts),
[Venus content](../../../../public/data/colonization/venus.json) and
[Mercury components](../../../../public/data/mercury-components.json).
