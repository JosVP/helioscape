# Plan08 — user decisions — 2026-11-22

Read with [Plan08](08-terminator-project.md), [Plan07 handoff](07-handoff.md) and source.
Interactive decisions recorded here supersede the earlier Plan08 shared-production proposal and
the GDD's routine shared-supply description for Terminator only. Other Venus environments are unchanged.
This is a decision record, not a second backlog; deferred work remains in [TODO](../../TODO.md).

**2026-11-24 denominator supersession only:** [09 decisions](09-decisions.md) resolve the coverage
denominator question below: exclude self-contained internal demand from ordinary planetary coverage,
with zero pool consumption and zero planetary local-production credit. Population/diversity still count.
All other Plan08 approvals and unresolved items remain unchanged, including disabled meaningful development.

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
  priorities or a natural-growth rate. Persisted paid reservation/retention adapters still need Plan06.
- **Maintenance scope:** defer paid maintenance; no live repair charges or fixed cadence yet.
  Future event support may be prepared, but no paid event activates without price/trigger approval.
  One propulsion-unit failure must preserve movement and population; no recurring upkeep/death.
- **Route task:** draft a fixed route for user review. Permission to draft is not final geography
  or safety approval. Respect canonical Venus orientation, twilight compatibility, reclaimed shallow
  ocean causeways and short unavoidable bridges. No editable track/pathfinding/travel-speed simulator.
- **Milestone scope, superseded 2026-11-25:** meaningful development qualifies at **600,000
  actual Terminator residents**. This fixed threshold represents a well-established base train;
  neither commissioning, empty beds, incoming/reserved settlers nor modules alone qualify.
  Two optional 150,000-capacity modules allow expansion to 900,000 without raising the threshold.
  No ordinary tier or planetary resource-production credit is created. Underwater Developed
  remains an independent alternative; other civilization requirements remain unchanged.

## Still unresolved / not authorized

- **Later growth approval, 2026-11-24:** natural growth uses the shared approved 0.5%-base curve's
  three-star factor and current completed bed capacity as pressure scale. Stop at unreserved beds;
  pending modules add no capacity. This supersedes the unresolved growth-rate statement below,
  without adding ordinary characteristics/output/tiers or development qualification.
- Final route waypoints, safety/environment references and their approval; precise authored unlock
  bindings. Base package cost/work splits are approved above; do not invent production geography.
- Natural-growth rate and how the exceptional self-contained city is represented in planetary
  coverage denominators/checklists. No false 100% local mineral claim or blanket Venus viability claim.
- Maintenance content, trigger/frequency and cost. Meaningful-development population threshold
  is approved above; funded runtime/milestone integration remains pending.
- Full05A chronology/coordinator closure, Plan05 paid funding, Plan06 paid transport/reservations,
  Plan07 live adapters and atomic current-schema cutover. D1/D2 and other applicable gates remain open.
  These decisions do not approve conversion vectors, throughput priorities or funding defaults.
- No runtime, catalog, public API, signal or save-schema changes made in this decision session.
  No tests/build run: documentation-only changes. No commit requested or created.

## Next implementation / first sources

Prepare Plan08 contracts, strict guards and pure kernels against these decisions; keep live
commissioning unavailable until approved route and funded runtime dependencies exist. Draft route
separately for review; never activate an unapproved route or treat supplied funding as a paid receipt.

Inspect [special-project model](../../../../src/app/core/models/colonization-special-project.model.ts),
[config](../../../../src/app/core/models/colonization-contract-config.model.ts),
[Mercury year processor](../../../../src/app/core/systems/mercury-build-year-processor.service.ts),
[build commands](../../../../src/app/core/systems/mercury-build.service.ts),
[prepared cloud arrivals](../../../../src/app/core/systems/colonization/colonization-prepared-cloud-arrival.ts),
[Venus content](../../../../public/data/colonization/venus.json) and
[Mercury components](../../../../public/data/mercury-components.json).

Files changed in this session: this record, [Plan08](08-terminator-project.md),
[programme index](README.md) and [TODO](../../TODO.md). Prior handoffs remain historical.