# Open-question handover — Helioscape

Updated: 27 November 2026. User requested this file to continue the interview in another chat.

## How to resume

Read [AGENTS.md](../../AGENTS.md), [CODE_MAP.md](../CODE_MAP.md),
[decision index](DECISIONS.md) and the relevant owning document before proposing an answer.
Use this file as the interview queue, not a second implementation TODO list.
[TODO.md](TODO.md) remains the implementation backlog.

- Ask one short question at a time through the question tool. Long question titles hide answers.
- Explain numbers, alternatives and gameplay impact in chat BEFORE asking.
- Be critical: recommend simpler mechanics when a proposed system has no meaningful player benefit.
- Record approvals in their owning document and DECISIONS.md, then remove/update the question here.
- Latest dated decisions override old proposals. Some old GDD/handoff paragraphs still say
  "open" for matters already resolved; do not automatically reopen them.
- Most approved v6 behavior is NOT live. Plan10 is not implemented. Full05A chronology and
  funded coordinated cutover remain prerequisites; no unpaid/fictitious UI adapters.
- Do not edit user attachment snapshots. Edit canonical repository documents only.
- Do not commit unless requested.

**Start next with orbital maintenance wear or hardening benefits.** The last answer approved
a maximum 20% loss of optional equipment benefit when maintenance is ignored.

## A. Remaining gameplay decisions

These are grouped topics, not a fixed count of atomic questions. Some require code/content
inspection before useful numerical options can be offered.

### Orbital maintenance and protective research

1. **Wear progression:** how does equipment approach the approved 80% effectiveness floor?
   Decide ordinary age wear versus accumulated CME wear, and whether decay begins immediately
   or after the first service due date. Avoid retroactively shortening completed phase work.
2. **Review clock:** what starts the 160-year combined review schedule: first eligible equipment
   commissioned, last service, or a global campaign schedule? How do newly commissioned items
   join it? Show only relevant wear, not empty mandatory reviews.
3. **Notification behavior:** does the review pause the game? What happens after "Later", and
   when can a dismissed review be reopened? Avoid repeat modal spam between review dates.
4. **Repair pricing:** define per-equipment prices and the combined "Service all" quote, using
   actual construction costs. No second bill for Dyson panels already destroyed by CMEs.
5. **Repair fulfillment:** confirm one complete player service order, internal Mercury work,
   travel/arrival restoration, cancellation and treatment of wear during an in-flight service.
   This was proposed, not fully approved as an exact cost/time contract.
6. **Maintenance scope:** which actual infrastructure gets optional-benefit wear? Equipment
   with essential protection but no optional bonus needs an explicit treatment. Ordinary Mercury
   building upkeep and population-loss failures remain prohibited. Terminator maintenance is
   explicitly deferred; do not quietly include it in the general service mechanic.
7. **Hardening payoff:** exact CME protection and ordinary-wear reduction/service-frequency
   benefit. Determine whether it prevents reviews entirely for some equipment. Preserve a
   worthwhile payoff rather than unchanged chores after research.
8. **Research bindings:** distinguish live panel-tier upgrades from planned CME Structural
   Hardening research. Set actual prerequisites, costs/durations and whether protection applies
   to existing equipment automatically or requires a retrofit order.
9. **Panel composition:** reconcile current global instant panel-tier upgrade with the older
   proposal for mixed tiers, new production and replacement. Decide scope before implementing
   composition/maintenance; current code makes mid and hardened panels CME-immune.
10. **Technology connections:** choose concrete links to exposed Mars/Venus equipment,
    Earth deep-ocean research and future near-Sun prestige construction. Radiation protection,
    heat rejection, pressure hulls and corrosion protection are related expertise, not one
    universal armour. No new prerequisite network has yet been approved.

Sources: [maintenance GDD](../GDD/economy-logistics.md),
[research GDD](../GDD/research-hub-gdd.md),
[Hadal programme](../GDD/research-hub-gdd-addendum.md),
[Statite Resort concept](../GDD/main-gdd-additional-notes.md).

### Economy, queue and transport

11. **Annual economic ordering:** reconcile births, demand/output, paid arrivals, local reserves,
    imports, resource income, new payments and panel production at the same year boundary.
    Existing resident funding priority, reservations and paid-progress preservation are settled.
    Ask only genuine gameplay choices exposed by a concrete annual-order proposal.
12. **Growth stability:** test different Habitability/population pressure and secondary-output caps
    for drift. If mature balanced economies drift excessively, propose measured tuning changes;
    do not invent auto-focus balancing or unlimited post-achievement supplies.
13. **Shared work details:** decide any unresolved queue edit/cancel policy, paid-progress handling,
    factory availability/power treatment and completion rounding. Factory speed and starter mission
    are settled; existing live construction behavior must be inspected before replacing it.
14. **Intermediate transport progression:** actual skyhook/cycler/ion/laser-sail effects, prerequisites
    and travel/window mappings between chemical and fusion. Do not invent research nodes merely
    because the prose GDD mentions an era.
15. **Authored intervention contracts:** for each old generic component-token cost, specify named
    equipment, complete-project prices/work and delivery-dependent benefits. Determine power
    reservation/release if hardware arrives after its intended phase ends or an order is cancelled.
    One complete player order and fixed acceptance-time power budget are already approved.

Sources: [programme](plans/colonization-v6/README.md),
[Mercury allocation](plans/colonization-v6/05-mercury-allocation.md),
[transport](plans/colonization-v6/06-settlers-transport.md),
[Mercury GDD](../GDD/mercury-additions.md).

### Venus and special projects

16. **Venus physical access:** explicit surface/coastal/underwater founding and descent permissions,
    ocean safety/phase/technology prerequisites and handling of later environmental changes.
    No underwater star minimum; underwater settlements remain single-focus.
17. **Cloud graph after descent:** source settlement ceases to be an aloft anchor when descended.
    Decide whether resulting atmospheric gaps restrict future founding, and whether a fresh first
    atmospheric root is allowed when all cloud settlements descend. Supplies remain planetary.
18. **Terminator unlock bindings:** real tech/phase/project IDs implementing unspun Venus,
    Cooling complete, safe route and onboard power. Route approval is separate from availability.
19. **Terminator module packaging:** complete-module orders are intended; decide any necessary
    internal package/work breakdown and delivery rules without changing approved 150/60/20,
    six baseline work-years and 150,000 beds per module.
20. **Outpost establishment time:** fabrication workloads for the three approved price bands,
    actual delivery/commissioning, internal package structure and any construction queues.
    Research duration is already 60 years AFTER actual commissioning.
21. **Outpost outer-world access:** exact Jupiter/Saturn/Uranus/Neptune availability and any
    mission-specific research prerequisites. Approved price bands do not approve actual sites.
22. **Outpost discovery lifecycle:** one-shot result and post-discovery presentation; do staff stay
    at 100, and is any further experiment possible? Do not invent repeatable generic rewards.
23. **Population-target balance:** test Mars 10m / spun Venus 10m / unspun Venus 7m with the new
    60k opening and slower growth. Change only through explicit approval if pacing proves wrong.

Sources: [Venus environments](plans/colonization-v6/07-venus-environments.md),
[Terminator decisions](plans/colonization-v6/08-decisions.md),
[outposts](plans/colonization-v6/12-outposts-validation.md).

### Mercury routing

24. **Resource connectivity:** confirm the intended player-drawn path model against live code:
    which building pairs/network connectivity gate output, partial disconnection behavior, route
    removal and whether drawing roads adds meaningful decisions beyond slot-unlock expansion.
    Old GDD proposes binary connectivity with no distance throughput penalty.
25. **Miner movement:** authoritative production versus visual walking, reassignment travel,
    route/obstacle behavior and exact miner capacity. Old documents conflict (three versus four
    miners); current data/callers must be checked. Do not treat ordinary walking cycles as lost
    production without validating the resulting extraction scale.

Source: [Mercury GDD](../GDD/mercury-additions.md).

## B. Authoring/review work — not blind multiple-choice approvals

- Final Mars/Venus region boundaries, adjacency, current/future environment properties and
  dry surviving Mars settlement locations; approximately 50 regions is a target, not a requirement.
- Final atmospheric region graph, cloud-site positions/names and connected two-step reach.
- Optional starting-region recommendations and actual reasons/trade-offs.
- Fixed Terminator route, twilight/safety references and geography. Draft for review; do not
  claim safety from Cooling completion alone.
- Specific outpost sites, experiments and discoveries on each approved world, maximum five/world;
  assign supported/hostile/extreme prices explicitly, not by distance alone.
- Named hardware definitions replacing generic terraforming tokens, including event-specific
  costs, work and delivery behavior.
- Protective-research narrative connections and near-Sun/deep-ocean content, subject to scope
  and scientific caveats. The prestige project is future content, not an immediate Plan10 task.

## C. Technical investigation/validation — not arbitrary gameplay questions

- Close full05A chronology: dated producer boundaries, synchronous command catch-up, one annual
  owner, exact save/reset semantics. Existing prepared kernels are not a working paid economy.
- Validate orbital-alignment anchor math: visual periods include a 1.5 speed multiplier that the
  current transfer helper does not consistently incorporate. Approved recurrence remains roughly
  53 Mars / 40 Venus; chemical travel stays independently authored at 4/3 years.
- Design authoritative projected/last-year Mercury source/sink accounting for the shared resource
  tooltip. Show one-time transactions separately; never substitute forecast bills for actual payments.
- Validate Tauri persistence/fullscreen/window support and actual VSync capabilities. Ask platform
  support preferences only after establishing what the available runtime can do.
- Run measurable balance checks for founding/imports/panels/shared fabrication/growth before
  activation. Fix engineering bugs without repeatedly asking already-decided design questions.

## D. Explicit deferrals — do not resume without user direction

- **Unspun Venus local minerals (D5):** viable Mining access or a revised milestone design.
  Land Mining is not approved; imports cannot masquerade as local production.
- **Science probes:** no distinct gameplay purpose yet. No optional missions, numerical work
  bonus or new terraforming gate. Possible future readiness/world-building narration only.
- **Terminator paid maintenance:** independent of the general orbital discussion; no recurring
  train repair cost or failure mechanic is currently authorized.
- Other post-game systems, including the full Statite Resort, seed ships and interstellar scope,
  are not implicitly activated by this interview.

## Settled guardrails — do not ask again

- Shared Earth pool: 60,000 once at first colonization unlock, then 3,000/year from one year later;
  no second planet grant, pre-unlock accumulation or expiry. Founding minimum/steps stay 10,000.
- Chemical travel 4 years Mars / 3 Venus; fusion 1 year either, explicit commitments and no window
  wait. Orbital-alignment launch windows shared with countdown/orrery.
- Births have no upfront cost/affordability gate; no population loss/debt/free imports. Base growth
  0.5% with approved Habitability/soft-capacity curve and carried fractional progress.
- Local matching supplies first, resource-only imports at approved rates, one rounded payment per
  planet/year. No routine import factory/launch slowdown.
- Mercury resource targets 1,000/300/100; imports/explicit orders may spend below targets, panels
  use excess and halt below any target. No ordinary building/overdrive recurring upkeep.
- Per-building +25%/+50% upgrades at 20/10 then additional 40/20. Shared fabrication speed
  sqrt(factory count) times average upgrade multiplier. Preserve existing Mercury starter mission.
- Secondary potential formula and population-scaled facility price approved. Preserve primary
  residents on activation; role allocation stays internal. UI shows total residents, focuses/output.
- Cloud settlements single-focus aloft, cap 973,750; underwater single-focus Agriculture/City,
  no extra star minimum. Separate cloud two-region founding graph, dotted lines, planetary supplies.
- Ordinary network shows all two-region local links without shortcuts through intermediate
  settlements, not a historical parent tree.
- Terminator base 600k beds plus two 150k modules, self-contained; meaningful development at
  600k actual residents. One complete base order, internal approved three-package split.
- Outposts: 100 automatic staff, upfront bands 120/180/40, 200/300/70, 300/450/110; no recurring
  supply costs/shortages. Discoveries after 60 years; maximum five sites/world. Unlock after First
  Era Complete plus Fusion Ignition Theory and Closed-Loop Life Support.
- Event power: authored percentage of actual generation at acceptance, fixed power thereafter,
  released at phase end. Existing work continues if output falls; block unfundable new commitments,
  show overcommitment honestly. Existing Dyson inspection modal is the overview.
- Maintenance: light nuisance, initial review interval 160 game years; third CME damage message
  hints at relevant research. Ignored service can reduce optional benefit by at most 20%, never
  residents/essential protection/earned terraforming. Remaining detail is in section A above.

## Implementation handover

This chat implemented Mercury overdrive upkeep removal and the cloud-settlement terminology
refactor; it did not implement Plan10 or the coordinated v6 economy.
The naming refactor changes live fields/IDs/assets directly: old development saves must be discarded,
not migrated. Last full validation after that refactor: build passed, 365 suites / 3,047 tests passed
under installed Node 22. Node 26 test workers hit an existing localStorage setup problem.
Subsequent approvals were documentation-only. Preserve the existing staged/unstaged worktree;
no commit was requested.

Suggested next-chat prompt:

> Read docs/agents/OPEN-QUESTIONS.md and docs/agents/DECISIONS.md. Continue the open-topic
> interview from orbital maintenance. Ask one short question at a time; explain numerical
> proposals beforehand. Record answers in owning documents. Do not implement pending systems
> or reopen settled/deferred decisions.
