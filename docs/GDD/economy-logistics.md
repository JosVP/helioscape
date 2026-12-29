## RESOURCE ECONOMY — ORE RATES AND COSTS

### Ore Types

- **Common ore (C):** iron, silicon, aluminium. Abundant, all standard construction.
- **Rare metals (R):** titanium, chromium. Specific crater deposits, advanced components.
- **Polar volatiles (V):** water ice, carbon compounds. Life support, organic chemistry, rocket propellant.

### Base Mining Rates (per miner, per game year)

| Ore type        | Rate      |
| --------------- | --------- |
| Common ore      | 150 units |
| Rare metals     | 30 units  |
| Polar volatiles | 25 units  |

Additional miners multiply linearly. Max 5 of each building type on Mercury.

### Refinery / Fabricator Bottleneck

1 refinery saturates at ~3 miners input. 1 fabricator saturates at ~2 refineries output. Effective miner cap = 15 (5 refineries × 3 miners each) — mining beyond this produces unprocessable ore. UI warns when miners exceed refinery capacity.

Fabricator build speed (diminishing returns on multiples):
| Fabricators | Build speed multiplier |
|---|---|
| 1 | 1.0× (base) |
| 2 | 1.4× |
| 3 | 1.8× |
| 4 | 2.1× |
| 5 | 2.3× |

### Component Ore Costs (all V1 buildables)

C = common ore, R = rare metals, V = polar volatiles.

**Mercury Phase 0**
| Component | C | R | V | Notes |
|---|---|---|---|---|
| Landing pad | 200 | 20 | 0 | Partially pre-seeded by rocket payload |
| Power cell (fission reactor) | 300 | 80 | 0 | High R for reactor vessel |
| Mining drone (per unit) | 150 | 30 | 0 | First unit arrives with mission |

**Mercury Phase 1**
| Component | C | R | V | Notes |
|---|---|---|---|---|
| Refinery | 800 | 120 | 0 | Large structure, mostly C |
| Fabricator | 600 | 200 | 20 | Precision machinery, high R |
| Solar array expansion (per unit, max 5) | 400 | 60 | 0 | Supplements fission reactor |
| Rare metals mine | 300 | 40 | 0 | Costs ore to access more ore |

**Mercury Phase 2**
| Component | C | R | V | Notes |
|---|---|---|---|---|
| Mass driver | 2000 | 500 | 100 | Most important single structure in game |
| Polar volatiles drill | 400 | 80 | 0 | Unlocks V income + propellant production |

**Dyson Panels**
| Tier | C | R | V | Notes |
|---|---|---|---|---|
| Basic (per 1000) | 600 | 200 | 0 | From production start. CME-vulnerable. |
| Mid-tier (per 1000) | 700 | 300 | 0 | Unlocks at Type 1. More durable. |
| Hardened (per 1000) | 700 | 300 | 150 | Unlocks when Jupiter He-3 established. CME-immune. |

Existing panels not retrofitted — degrade naturally, replaced at current tier. Swarm composition stat visible (% basic/mid/hardened). Player can queue replacement over expansion to accelerate hardening — tradeoff vs swarm growth rate.

**Terraforming Components**
| Component | C | R | V | Notes |
|---|---|---|---|---|
| Orbital laser satellite (per unit, ~12 for full array) | 300 | 150 | 0 | Each unit added accelerates Mars warming |
| Statite / shade mirror panels (per 100) | 200 | 50 | 0 | Gossamer-thin, low material cost per unit |
| Magnetic umbrella coil segment (per unit, ~8 for full array) | 400 | 600 | 80 | Most R-intensive V1 component. Superconducting coil reqs. |
| Skyhook (per planet) | 1500 | 400 | 100 | Built in orbit from segments. First unit rocket-bootstrapped. |
| Venus vortex engine (per unit, ~4 needed) | 500 | 300 | 40 | Assembled in upper atmosphere by orbital robots. No cloud settlements required. |
| Dyson relay station | 900 | 350 | 60 | Deep-space power-beaming relay. Required for Titan nitrogen strip and any other outer-system high-power industrial site. |
| Europa Anchoring Network | 20 | 30 | 3 | Path B Venus only. Queued first and launched to Europa after fabrication. |
| Europa Redirection Array | 20 | 30 | 3 | Path B Venus only. Queued second and launched to Europa after fabrication. |
| Europa Guidance Fleet | 20 | 30 | 3 | Path B Venus only. Queued third and launched to Europa after fabrication. |

The same three packages support the Callisto and Ganymede impact alternatives. Their complete
mission prices, including any other mission costs, use the provisional multipliers and single
rounding rule in [Plan 13](../agents/plans/colonization-v6/13-venus-moons-water-life.md).

### Rocket Propellant

Chemical rockets use volatiles as propellant. Water electrolysis on Mercury (H₂/O₂ from polar ice). Volatiles consumed by launches as light ongoing cost alongside other uses. Not separate tracked resource. Once mass driver operational, rockets reserved for crew transfers + precision cargo only.

### Power Economy

Each Dyson panel generates **10 GW** continuously. HUD shows generated watts vs consumed watts. Surplus available for new construction.

**Power consumption by component:**
| Component | Draw | Notes |
|---|---|---|
| Mercury mining drone (per unit) | 1 MW | Covered by fission reactor in early game |
| Mercury refinery (per unit) | 500 MW (0.5 GW) | |
| Mercury fabricator (per unit) | 300 MW (0.3 GW) | |
| Mercury mass driver | 5 GW during launch, 0.1 GW idle | Spike during launch only |
| Orbital laser satellite (active, per unit) | 50 GW | During warming phase only, then drops |
| Orbital laser satellite (idle) | 0.05 GW | Station-keeping only |
| L1 magnetic umbrella (full array) | 80 GW | Continuous once deployed |
| Venus shade mirror | 0 | Passive reflective structure |
| Vortex engine (per unit, 4 needed) | 200 GW each / 800 GW total | Largest V1 power consumer. Path A vs carbonate seeding (Path B, no vortex) = power economy decision. |
| Mars dome life support (per dome) | 2 GW | |
| Venus cloud settlement (per city) | 15 GW | Active lift not yet required |
| Cloud settlement active lift (per city, as atmosphere thins) | 60 GW | Dyson-powered, no fusion required |
| Railed city drive system | 40 GW | Continuous, permanent |
| Ion tug (per vessel) | 0.5 GW | |
| Skyhook reboost (periodic) | 3 GW during cycle | Not continuous |
| Stellar engine (full operation) | ~10²⁵ GW | Post-V1 |

**Power shortage handling:** edge case, not designed failure state. Priority if shortage occurs:

- Always on (never cut): railed city drive systems, cloud settlement life support, dome life support, L1 magnetic umbrella, Mercury base operations.
- Reduced first: ion tug fleet speed, mass driver launch rate, vortex engine output.
- Idle immediately: orbital lasers once warming phase complete, non-critical construction robots.

Laser power transmission from Dyson swarm to planet receiving stations = background infrastructure. Not mechanic. Acknowledged in one CE when first Mars transmission occurs.

---

## ORBITAL INFRASTRUCTURE STACK

### Bootstrap Principle

Each infra tier makes next tier cheaper. Player feels this progression — early game everything rocket-dependent + expensive, late game system runs itself.

### How Components Reach Orbit and Transit Between Planets

**Rockets (Era 1 — always available)**
Used for: first Mercury skyhook construction, first planetary skyhooks at Mars/Venus, crew transfers throughout game, precision cargo. Consume volatiles as propellant. Once mass driver operational, rockets reserved for these specific uses only. Nuclear thermal rockets not separate transport era — four-era transport table is canonical.

**Mass driver (after Mercury Phase 2)**
Launches small-to-medium components to Mercury orbit: Dyson panels, orbital laser satellites, mirror segments, Dyson relay station modules, the three Europa redirection components, and maintenance craft. Each Europa component launches toward Europa as soon as its Mercury fabrication completes. Cannot launch components too heavy/dense to survive acceleration profile (superconducting coil segments, large machinery). Ion drive tugs carry mass-driver-launched components from Mercury orbit to destination over months to years.

**Mercury skyhook (rocket-bootstrapped, mid-game)**
Lifts heavy components Mercury surface → Mercury orbit: magnetic umbrella coil segments, vortex engine sections, anything too dense for mass driver. One-time expensive rocket-bootstrapped construction. After it exists, all subsequent heavy lift from Mercury surface is cheap. Bootstrapping cost = single largest one-time Mercury investment in game.

**Planetary skyhooks at Mars and Venus (rocket-bootstrapped per planet)**
Mass driver launches components to Mercury orbit. Rocket transfer stage carries to Mars/Venus orbit. Once planetary skyhook exists, local surface-to-orbit is cheap. Enables colonist rotation + cargo export from planetary surfaces.

### Assembly at Destination

Large orbital structures (orbital laser array, L1 magnetic umbrella, Venus shade mirror) assembled in situ by construction robots. Components arrive individually via ion tug over months to years. Structures come online incrementally — first unit starts terraforming phase, each additional unit increases effectiveness/rate.

Vortex engines assembled in upper atmosphere (50km) by orbital construction robots. No cloud settlements required. Cloud settlements = parallel colonisation track, not terraforming prereq.

### Era Summary

| Era                     | Heavy lift method                           | Primary use                                     |
| ----------------------- | ------------------------------------------- | ----------------------------------------------- |
| Pre-mass driver         | Rockets only, volatile fuel cost            | Bootstrap equipment, first structures           |
| Post-mass driver        | Mass driver + ion tugs                      | Dyson panels, laser satellites, mirror segments |
| Post-Mercury skyhook    | Skyhook for heavy, mass driver for standard | Magnetic umbrella, vortex engines               |
| Post-planetary skyhooks | Local cheap lift at Mars + Venus            | Colonist rotation, surface cargo export         |
| Fusion drive era        | Anywhere fast, He-3 fuel                    | All cargo, windows irrelevant                   |

**Mass driver = most important single piece of infra in game.** Everything before it: rocket-dependent. Everything after: primarily mass-driver-based.

### The Mass Driver Queue

Visible at all times. Shows launch priority order. Dyson panels auto-queue as permanent lowest-priority item. Everything manually queued above gets priority first. When manual queue empties, panel production resumes. Player can pause auto-queue to accumulate resources for large construction. Queue = core Mercury management decision made concrete — literal launch schedule, not abstract slider.

---

## INFRASTRUCTURE HEALTH

**Research revision approved 29 December 2026:** the
[research redesign](../Research/research-tree-and-gameplay-proposal.md#b-mercury-engineering)
replaces the single shared research project below with two parallel hardening projects. Their
individual durations remain to balance. This supersedes the shared research node/duration only;
latest damage, prices, dedicated maintenance and timed-installation contracts below remain intact.

### Current direction — approved 30 November 2026

**CME damage only, on Mercury buildings and Dyson panels. No ordinary age wear.** This
supersedes the 27 November 160-year grace/160-year decay curve and the need for a separate
age-durability upgrade. Temporary laser arrays, magnetic umbrellas and Venus shades are outside
this damage system; essential planetary protection and earned terraforming cannot fail through it.
Mercury may suffer reduced building output, not destruction, population loss or automatic resource
upkeep. Dyson panel damage remains a separate consequence whose exact form needs approval.
The earlier 20% optional-benefit loss cap is not authorization for a new panel-loss formula.

A shared protective-research programme benefits Mercury equipment and Dyson panels and opens
later research opportunities; exact nodes, effects, prerequisites and installation remain open.
Venus exclusion is a gameplay scope decision, not a claim that CMEs cannot reach Venus.
Ordinary Mercury/overdrive upkeep remains removed; Terminator maintenance remains deferred.
Reconsider the earlier scheduled 160-year review in light of event-only damage; no age-driven
repair prompts. Damage severity, recovery, repair contracts and notification timing remain open.

**Mercury severity approved 30 November 2026:** each damaging CME reduces unprotected
Mercury building production effectiveness by 5 percentage points, cumulatively capped at
20 percentage points lost (80% effectiveness floor). Damage persists until explicit player repair;
repair restores output. Exact building coverage and repair fulfillment remain open.
**Dyson scope clarification:** this is not a swarm-wide 5% efficiency debuff. Each CME affects
only a portion of the swarm; portion size and destroyed versus repairable panels remain open.

**Dyson consequence approved 30 November 2026:** struck panels are disabled, not destroyed.
They generate no power until explicit player repair restores them; untouched panels keep full
output. Preserve constructed panels rather than charging full replacement plus repair. Affected
fraction, cumulative-damage cap, coverage presentation, repair work/cost and upgrade treatment of
existing damage remain open. This supersedes live destroyed-panel behavior as a design contract,
not an implemented runtime change.

**Dyson strike size approved 30 November 2026:** each damaging CME disables **3.5% of
currently operating, unprotected panels**. Exclude protected and already-disabled panels; do not
charge damage twice to the same disabled panel. Keep the fraction configurable in JSON tuning,
not hardcoded in TypeScript. Cumulative cap and event cadence remain separate decisions.

**Dyson cumulative cap approved 30 November 2026:** at most 20% of the constructed,
unprotected fleet may be disabled by accumulated CME damage. Limit each new strike to remaining
headroom; protected panels are unaffected and do not enlarge the allowance. At least 80% of the
unprotected fleet remains operational. Keep disabled panels built and repairable. Exact handling
of later retrofit changes and whole-panel rounding belongs in the repair/installation contract.

**Shared CME event approved 30 November 2026:** one damaging solar event applies each
system's approved damage rule to both Mercury and Dyson, with one warning and combined report.
Protected equipment and equipment already at its cap take no further damage. Do not roll separate
Mercury and Dyson events. Recurrence, first-event trigger and advance-warning timing remain open.

**CME recurrence approved 30 November 2026:** choose the next damaging-event gap after each
event within **120–200 game years**, with both bounds configurable in JSON. No independent
annual chance permitting back-to-back hits. First-event anchor, warnings, and persistence/reset
semantics remain to define; schedule must not reroll on load or skipped-year catch-up.

**First CME anchor approved 30 November 2026:** start the first 120–200-year countdown at
the first actual Dyson-panel launch, once per campaign. Paused panel production does not reset
or suspend the event clock; subsequent CMEs follow the shared schedule. No empty pre-swarm events.

**Warning behavior approved 30 November 2026:** report the shared CME on impact, with no
advance countdown or general pre-event warning. This supersedes the earlier shared-warning wording
and old 15–20-year forecast proposal. Permanent protection is preparation; capped damage is repairable.
Pause/modal behavior and reopening the combined damage/repair view remain open.

**Damage UI approved 30 November 2026:** the first actual damage opens a modal showing the
combined consequences and repair details. It never pauses the game. Subsequent damage posts a
notification; clicking it opens the same modal, also without pausing. The bottom-left Dyson panel
button turns red with an exclamation icon when Dyson panels are damaged, so missed notifications
do not hide the problem. Indicator-clearing behavior and Mercury-only indicator treatment remain
open. Opening/closing this view must not change the player's existing clock/pause state.

**Warning clearing and instant repairs approved 30 November 2026:** the red/exclamation
Dyson warning clears only when no disabled panels remain. Reading the report does not clear it.
Player repairs restore damage instantly: no Mercury fabrication queue slots, work duration,
shipment or travel wait for repair. Repairs remain explicit player actions, not automatic upkeep.
Repair pricing and one-click combined/per-system action scope remain to define; instant fulfillment
does not imply free repair. Protective-upgrade installation is a separate undecided contract.

**Repair pricing approved 30 November 2026:** Mercury repair materials equal lost production
effectiveness fraction times base building construction materials. Dyson repair materials equal
25% of the construction materials for disabled panels, not the whole swarm. Keep coefficients
configurable in JSON. Within one repair action, aggregate calculated charges per resource, round
up once, and display/debit the same whole-unit quote. Positive charges cannot become free.
Player additionally wants unprotected overdrive equipment to cost more to repair; the surcharge
rate and whether overdrive at damage time fixes that liability remain to approve.

**Overdrive repair premium approved 30 November 2026:** apply 1×/1.25×/1.5× repair
materials for normal/+25%/+50% overdrive on equipment actually benefiting from that mode.
Bind the multiplier when damage occurs; switching overdrive off afterward does not reduce the
existing liability. Only newly incurred damage adds repair liability, never hits beyond the cap.
The 5-point damage increment and 20% effectiveness-loss cap stay unchanged. No recurring upkeep.
Aggregate/ceil materials only at payment, not per hit; preserve unrounded damage-linked liability
until then. Installed upgrade costs are not an additional repair basis under this choice.

**Repair controls approved 30 November 2026:** the combined overview offers **Repair Mercury**,
**Repair Dyson**, and **Repair all**, each restoring the entire selected system(s) instantly with
one displayed whole-unit quote and atomic payment. No per-building or panel-batch repair chores.
If the chosen action is unaffordable, show missing materials and change no balances or damage;
the player may choose a different affordable system action. No partial repair or debt.

**Mercury warning approved 30 November 2026:** a separate persistent red/exclamation badge
on Mercury navigation indicates remaining Mercury damage. Its damage badge opens the combined
overview; normal navigation still opens Mercury. Clear only after Mercury damage is restored,
not on acknowledgment. Dyson's warning remains panel-specific, clearing when no disabled panels
remain. Either system's remaining damage stays visible after the other is repaired/protected.

**Scheduled reviews removed 30 November 2026:** no 160-year maintenance review or periodic
unrepaired-damage reminder. Actual damage reports, persistent system badges and player-opened
overview replace them. This supersedes all earlier review cadence/anchor proposals.

**Protection payoff approved 30 November 2026:** fully applied CME protection prevents all
future CME damage to covered Mercury equipment and Dyson panels. No permanent half-damage
repair chore or mandatory second immunity tier. Research/application method, costs, treatment of
existing damage and reconciliation with live panel-tier immunity remain open.

**Protection application approved 10 December 2026:** research unlocks separate **Protect
Mercury** and **Protect Dyson** paid installation actions. Installation is instant, with no
fabrication queue or travel, and is applied per system rather than per building. Research alone
does not automatically protect equipment. Prices, restoration of existing damage and coverage
of future construction remain open.

**Existing-damage installation contract approved 10 December 2026:** each protection action
combines installation with full paid repair of that system's existing damage. Show installation
and repair charges separately, then aggregate and round each resource up once for one atomic
whole-unit payment. On success, apply protection and restore the system fully; if unaffordable,
change nothing. Existing damage is neither left behind nor repaired free.

**Future equipment approved 10 December 2026:** after a system's protection installation,
new equipment for that system is protected automatically, with protection materials included
in its quoted construction price. No recurring retrofit clicks. Premium rates and treatment of
orders already queued/paid when protection is installed remain open; do not silently reprice
accepted payments.

**Paid-order cutover approved 10 December 2026:** include already-paid equipment under
construction or awaiting launch in its system's protection installation quote. Pay for its
protection in that action, without changing its original construction payment; it becomes
protected when operational. Orders not yet paid use protected construction quotes after the
system installation. Preserve paid protection through fulfillment without charging it twice.

**Protection price approved 10 December 2026:** protection costs **20% of base construction
materials** for both Mercury equipment and Dyson panels, configurable in JSON. Use the same
rate for existing-equipment installation and future protected construction. Do not apply the
overdrive repair premium to protection materials. Add any existing repair charges separately;
aggregate each resource within the payment and round up once. Exact panel-tier cost bases
remain subject to the panel-composition decision.

**Mercury coverage and selective damage approved 10 December 2026:** CME damage can affect
industrial output and power generation, including solar arrays and the fusion reactor. Damage
must vary between events and buildings: do not automatically damage every building equally.
Some buildings escape a strike and others accumulate more damage. Retain the 20% per-building
loss cap. Target-selection probabilities and whether individual hit severity also varies remain
open; the earlier 5-point increment is not a blanket base-wide penalty. Dyson already uses
selective disabled-panel quantities. Miner crews have no separately approved damage contract.

**Mercury random damage tuning approved 10 December 2026:** each operational, unprotected
building independently has a **50% hit chance per CME**. A hit adds a random **3–6 whole
percentage points** of effectiveness loss, limited by the remaining room under its 20% loss
cap. This replaces the earlier fixed 5-point increment. Keep hit probability and damage bounds
configurable in JSON. Protected buildings are excluded. Persist resolved damage through
save/load; do not reroll an already-resolved event.

**Panel efficiency/protection separation approved 10 December 2026:** panel efficiency tiers
improve power conversion only; CME immunity comes from the separate researched, paid Protect
Dyson installation. Higher efficiency alone does not grant immunity. Rename misleading tier
labels such as "hardened" when implementing this separation. This supersedes older bundled
tier-immunity descriptions, including the cost table above, but is not yet a live code change.
Global versus mixed-generation efficiency upgrades and their cost basis remain open.

**Global efficiency upgrade approved 10 December 2026:** use one paid, instant swarm-wide
efficiency upgrade; all existing panels move to the new efficiency tier and future production
uses it. Preserve disabled-panel counts and protection status; an efficiency upgrade neither
repairs damage nor grants protection. Do not introduce mixed generations or replacement queues.
Upgrade pricing still needs approval; existing small flat code prices are not approved by this
interaction decision.

**Timed work revision approved 10 December 2026:** repairs and protection/efficiency upgrades
must take game time and show progress, with more equipment/work taking longer. This supersedes
the instant-action timing approved earlier for these actions; do not implement instant fleet
repair or installation. Exact workloads, payment/progress contract, restoration timing and
parallelism/queue integration remain to decide. Earlier prices remain approved, not the old
instant fulfillment contract. The user's 30-year example for a 30%-coverage fleet is illustrative,
not an approved rate or a claim that the entire fleet can be damaged beyond the existing cap.

**Protection research unlock approved 10 December 2026:** one useful CME-protection research
project becomes available after the first damaging CME and unlocks both paid system protection
actions. Remove the obsolete faster-repair prerequisite rather than adding a filler research step.
Research duration and cost remain open.

**Baseline work approved 10 December 2026:** Dyson repairs require **1 baseline work-year
per percentage point of total-swarm coverage actually disabled**; protection and global
efficiency upgrades require **1 baseline work-year per coverage point being upgraded**.
Thus protecting/upgrading a 30%-coverage fleet needs 30 baseline work-years, while repairing
its maximum 20%-disabled fraction needs 6. Mercury protection requires **20% of the building's
original construction time**; repairing its maximum 20% effectiveness loss requires the same
work, scaling linearly down for lighter damage. A 5-year building takes 1 baseline work-year
for protection or maximum-damage repair, and 0.25 for a 5-point repair. These are starting
balance workloads, not final elapsed-time guarantees: parallelism and queue integration remain
open. Fractional work progress is allowed; resource payments remain whole-unit.

**Dedicated parallel capacity approved 10 December 2026:** repairs/upgrades use **three
Mercury work slots and one Dyson work slot**, independent of normal construction/fabrication.
Both systems can work simultaneously. Slots represent abstract capacity, not recruitable crew
units. Ten one-year Mercury jobs take four years; fifteen take five. A 30-work-year Dyson job
takes 30 years at baseline. Exact scheduling, payment and benefit-restoration contracts remain
open; do not make these jobs compete with normal factory construction capacity.

**Incremental benefits approved 10 December 2026:** Mercury repair/protection benefits apply
when each individual building's work completes, not only after the whole system order. Dyson
repairs, protection and efficiency upgrades apply progressively to completed whole panels during
the order, with aggregate progress UI and no individual-panel management. Preserve fractional
work progress, not fractional existing panels. This supersedes simultaneous fleet-wide benefit
application: efficiency upgrades remain one player system order, but require temporary
old/new-efficiency quantities during rollout. Long-term mixed-generation management is not
approved. Exact treatment of newly produced panels during rollout remains open.

**Timed-order payment approved 10 December 2026:** pay the full quoted material cost upfront
in one whole-unit payment. Only affordable orders start; funded work does not stall on later
annual affordability checks. Snapshot the damage/work covered at acceptance; later CME damage
is a separate liability, not a silent extra charge on the paid order. Cancellation and exact
handling of later damage during work remain open.

**New-production cutover approved 10 December 2026:** once a paid system upgrade starts,
newly accepted/paid construction orders immediately use its target specification. New Dyson
panels use the target efficiency and/or include paid protection; Mercury buildings include
protection in their construction quote and become protected on completion. Existing equipment
still completes its paid retrofit work. Already-paid unfinished equipment retains the earlier
paid-order inclusion contract. This supersedes waiting for the whole installation to finish
before changing new-production defaults; do not generate an obsolete-equipment backlog.

**Cancellation approved 10 December 2026:** funded repair/protection/efficiency upgrade orders
cannot be cancelled after confirmation. Show quoted cost, scope and estimated duration before
payment. Preserve completed benefits and funded progress; no rollback/refund mechanic. Dedicated
work capacity remains independent of normal construction.

**Integrated protection/repair work approved 10 December 2026:** when protection includes
existing repairs, perform one integrated pass using the longer workload, not the sum. Still
charge both material costs. Complete repair and protection together per building/panel as its
pass completes. A Mercury building needing 1 protection work-year and 0.5 repair work-years
takes 1; a Dyson order needing 30 protection and 6 repair work-years takes 30, not 36.

**Pending-work shielding approved 10 December 2026:** equipment included in active funded
repair/upgrade work is shielded from new CME damage while awaiting or receiving that work,
including before permanent protection finishes. This supersedes vulnerability/new-liability
proposals for those pending items. Scope is the equipment included in the paid order, not the
entire system regardless of inclusion. On repair/efficiency completion, ordinary vulnerability
returns unless permanent protection applies; protection completion grants permanent immunity.
Do not charge extra or reset paid progress because a CME occurs during covered work.

**Protection research duration approved 10 December 2026:** CME structural hardening takes
**20 baseline game years** of research, separate from subsequent paid installation work.
Research-resource pricing and concrete bindings to the live research system remain open.

**System order concurrency approved 10 December 2026:** accept one active repair/upgrade
order per system, with no prepaid waiting queue. Mercury distributes that order's building
jobs across its three slots; Dyson uses its one slot. Mercury and Dyson orders may run
simultaneously. Protection orders already include their existing repairs, not a separate
prerequisite repair order.

**Efficiency upgrade price approved 10 December 2026:** each efficiency step costs **20%
of the existing constructed fleet's current-tier construction-material value**, configurable
in JSON. Include disabled panels in the upgrade scope/value, without repairing them or adding
a protection surcharge. Pay one upfront whole-unit quote, aggregating/ceiling each resource
once. Future panels pay their target tier's normal construction price, not a repeated retrofit
charge. Validate the authoritative panel construction price/count scale before implementation;
historical per-1000 prices are not automatically compatible with current trillion-panel rates.

### Earlier decisions and historical proposals — subordinate to current direction

**Partial approval 27 November 2026:** retain light orbital maintenance as a small nuisance
that motivates protective research. Initial combined service-review cadence is **160 game years**,
equivalent to 5 minutes 20 seconds at 2 seconds/year; keep it editable in JSON tuning and measured
in game years, not wall-clock timers. This replaces earlier approximate review intervals below.
In the third CME damage event/message, hint at the relevant hardening research, respecting actual
availability/completion status. Count damage occurrences separately from service reviews; do not
silently change research prerequisites. Wear rates, ignored-service consequences, prices,
hardening effects and review scheduling anchor still require approval; earlier detailed penalties
below are historical proposals, not newly approved defaults. No Mercury-building resource upkeep,
population-loss rule or deferred Terminator maintenance is authorized by this partial decision.

**Ignored-service consequence approved 27 November 2026:** neglected equipment loses at most
20% of its optional benefit, with service restoring full effectiveness. A nominal 20-year optional
acceleration becomes no less than 16 years at the floor. Do not apply this penalty to residents,
essential protection or earned terraforming achievements; no population loss or survival-critical
failure. This supersedes historical atmosphere-loss/emigration penalties below. Exact wear
progression, repair cost and delivery scheduling still need approval.

**Wear timing and player control approved 27 November 2026:** equipment retains 100% of its
optional benefit for its first 160 game years after commissioning, then declines linearly to the
80% effectiveness floor over the next 160 years if left unfixed. This is a 20% benefit loss, not
80% damage. Do not retroactively reduce completed phase work. Repairs are explicit player
component-fixing orders, not automatic maintenance or a maintenance subscription. Protective
equipment upgrades should eliminate the need for recurring maintenance for the equipment they
cover; exact coverage, research/installation contracts and CME effects remain to decide.
The post-repair age reset and fulfillment contract are not yet approved.

**Separate protections approved 27 November 2026:** durability upgrades permanently eliminate
ordinary age wear for covered equipment; CME shielding separately prevents solar-event damage
for covered equipment. Neither protection automatically grants the other. Shared research is
possible, not approved. Concrete equipment coverage, prerequisites, prices and installation
contracts remain open; this does not change live Dyson panel-tier behavior.

### Scope

Applies to orbital infra: L1 magnetic umbrella, orbital mirror arrays, skyhooks, vortex engines, railed city drive system. Does NOT apply to terraformed planet biospheres (self-sustaining once established) or Mercury base buildings (handled via production rate, not health stat).

### Display

Effectiveness stat visible in planet inspect view alongside atmospheric data. Example: **L1 UMBRELLA — 94% EFFECTIVENESS**. Slow-moving, decades per meaningful tick. No constant monitoring needed.

### Notification Thresholds

| Effectiveness | Response                         |
| ------------- | -------------------------------- |
| Below 60%     | Ping-and-queue warning fires     |
| Below 30%     | Pause-and-present decision fires |

At 30%: queue maintenance mission from Mercury (resets to 100%, costs ore) or dismiss and accept consequences.

### Consequences of Neglect

Atmospheric erosion / reduced effectiveness shows in planetary stats. At 0% L1 umbrella: Mars atmosphere loses ~**0.5% pressure per game century** — visible but never instantly catastrophic. Population growth stalls. CEs reflect decline. Colonists leave voluntarily — colony shrinks, does not die catastrophically. No evacuation mechanic.

**Degradation floor:** atmosphere built over centuries does not vanish within any realistic session even at 20× speed. Player always has time to respond. Consistent with quiet failure philosophy.

### CME Interaction

CME events compound with degradation. Hardened component ignores CMEs entirely. Mid-tier takes partial CME damage. Basic or already-degraded component hit by CME takes compounding damage. Primary scenario where infra health becomes urgent rather than merely something to monitor.

### Mandatory Maintenance

**Not implemented.** Pause-and-present at 30% = designed intervention point. If dismissed + ignored, game resolves gracefully through stat drift + CEs. No recurring maintenance tasks, no mandatory repair obligations.

### Three Maintenance Scales

| Scale                        | Mechanic                                                                                                                      | Cadence                         |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| Background rate              | Dyson panel entropy, invisible, resolved by tier upgrades not tasks                                                           | Continuous                      |
| Periodic allocation decision | Orbital mirrors, fusion reactor efficiency — slow indicator drifts, player queues maintenance mission when ready              | Every 80–150 game years roughly |
| One-time narrative event     | Terminator rail age event, Venus cloud settlement descent, Mercury base 200-year event — fires once per infra type, multiple outcomes | Once per game                   |

Maintenance never appears as recurring identical task. Each moment either resolves permanently via upgrade or is unique narrative event that changes infra permanently.

### Maintenance Mission Cost (approximate)

Costs common ore + occupies mass driver capacity for one launch cycle. Scales with infra being maintained — skyhook maintenance costs more than orbital mirror check. Small relative to construction costs. Maintenance = never resource crisis, just periodic allocation decision.
