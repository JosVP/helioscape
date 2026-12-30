# Research Tree and Gameplay Proposal

Design direction approved 29 December 2026. Implementation planning is next; no coding is
authorized by this document. Unsettled balance and future-project budgets remain explicit below.

This document owns the reconciled research design. [Additional Gameplay Changes](additional-changes.md)
owns approved settler dispatch and shipment presentation. [Planning handoff](planning-handoff.md)
routes the next chat to current source and remaining decisions. Older research GDDs remain historical
references, not authority for conflicting slot, catalogue or bonus rules.

Based on the [brainstorming discussion](brainstorming%20session.txt), checked against current research data and newer repository decisions. Latest user corrections take precedence over earlier ChatGPT suggestions. Newer approved repository contracts remain intact unless a change is explicitly proposed below.

## 1. Recommended direction

Research should tell the story of a civilisation learning how to build, restore and explore. It should not be a second interface for committing terraforming choices.

- **One research slot**, throughout the game. No RP, population-unlocked slots or research-speed bonuses.
- **Launch Mercury Mission remains the opening action**, not a timed research project. Nothing else can start before it; the campaign clock stays stopped until this action is confirmed.
- **Quality before quantity.** No target node count, total research workload or obligation to occupy every game year.
- **Three outcome labels:** Capability, Applied Improvement, and Culture / Discovery. Show the actual outcome, not an implied economic benefit.
- A cultural breakthrough can justify a node. A foundational node can also justify itself by opening meaningful alternatives. Avoid repeated prerequisites that only lead to another prerequisite.
- **Research completion grants knowledge; construction or installation grants equipment.** Do not automatically build a reactor, protect the swarm or commission a telescope.
- Keep ordinary terraforming routes, boosters, mass drivers, skyhooks and additional settlement modules outside research.
- Shared technologies have one node, even when several planets use them.
- Planetary achievements and scientific findings appear in the tree as **automatic milestones**, not things the player must research or acknowledge to continue.

The result is deliberately asymmetric: Mercury has strong industrial research; Earth has restoration and civilisation research; Mars and Venus contribute milestones and specialised applications. There is no reason to give every planet the same number of nodes.

## 2. Tree structure

Solid connections mean required knowledge. World-state conditions are listed separately. Dotted connections explain scientific influence without silently granting bonuses.

```text
LAUNCH MERCURY MISSION [opening action]
|
+-- Fusion Science
|   +-- Fusion Drives
|   |   +-- Helium-3 Fusion Systems [new gameplay]
|   |   +-- Solar Gravitational Lens [new project]
|   +-- Hadal Exploration Programme
|   +-- Atomic Sorting and Material Recovery [new gameplay]
|       +-- Circular Earth [culture]
|       +-- Molecular Fabrication [new gameplay]
|           +-- Food Synthesis [new gameplay]
|               +-- Autonomous Closed-Loop Habitats [new gameplay]
|
+-- Habitat Architecture
|   +-- Dense Living
|
+-- Closed-Loop Life Support
|   +-- Research outposts [construction, not another research node]
|   +-- Autonomous Closed-Loop Habitats [shared prerequisite]
|
+-- Automated Food Systems
|   +-- Land-use decision: restore land / develop compact cities
|   +-- Food Synthesis [shared prerequisite]
|
+-- Ocean Cleanup [culture]
|
+-- Mercury Overdrive [research available at 20% Dyson coverage]
|   +-- Paid Tier 1 immediately after research; Tier 2 at 50% coverage
|
+-- Mercury Industrial Hardening [after first damaging CME]
|   +-- Paid Protect Mercury installation
|
+-- Dyson Panel Hardening [after first damaging CME]
|   +-- Paid Protect Dyson installation
|
+-- Mars and Venus achievements [automatic, not research]
    +-- Earth soil / climate restoration research
    +-- Optional planet-specific biology research [reserved for refinement]
    +-- Robust Terminator Propulsion [after actual failure]

LATE CIVILISATION: shared foundations converge

Fusion Drives + Molecular Fabrication + Type II
    +-- Stellar Engine Engineering

Fusion Science + either completed hardening project + First Era Complete
    +-- Active Radiation Shielding

Autonomous Closed-Loop Habitats + Active Radiation Shielding + Fusion Drives + Molecular Fabrication
    +-- Seed Ship Programme [also requires a characterised target]
    +-- Near-Sun Habitat Engineering
        [also requires Type II and an initiated Stellar Engine programme]
        +-- Statite Resort [construction project]
```

This is a dependency overview, not a complete ordering. The catalogue below owns exact proposed prerequisites.

### Constellation presentation

Use one connected research network with scientific clusters, not isolated planet trees.
Initial cluster direction: Energy and Propulsion; Materials and Industry; Habitats and Living
Systems; Earth Restoration; Exploration and Stellar Projects. Planet associations are labels,
not duplicate technologies. Exact cluster membership and layout remain planning/presentation work.

Solid connections show actual prerequisites across cluster boundaries. Fusion Drives and Molecular
Fabrication both connect directly to Stellar Engine Engineering; do not invent a prerequisite
between them. Shared applications form visible convergence points. World gates such as Type II,
coverage and experienced damage are badges; automatic achievements have distinct milestone markers.
Dotted scientific-influence links grant nothing and should not overwhelm the dependency graph.

Highlight prerequisites and downstream applications when a node is selected. Unequal cluster sizes
and standalone discoveries are valid. Do not add research or gates merely to fill a constellation.

### Tier language

Use **Foundations**, **Planetary Applications**, and **Civilisation-Scale Engineering** as broad map bands. Do not interpret them as three compulsory upgrades for every technology.

Actual gates remain explicit: completed research, operational equipment, a planetary achievement or an experienced failure. A late milestone is not a substitute for explaining why a technology belongs there.

## 3. Proposed catalogue

Durations below are **initial design estimates**, not approved balance values. Existing useful durations are retained where practical. Construction, travel, installation and ongoing scientific operations take their own time.

### A. Opening and shared engineering

| Node | Required knowledge / world state | Years | Exact payoff |
|---|---|---:|---|
| **Launch Mercury Mission** | None; sole opening action | 0 | Starts the campaign and exposes the first research choices. Does not consume the research slot. |
| **Fusion Science** | Mercury mission launched | 40 | Replaces Fusion Ignition Theory and absorbs deuterium extraction. Unlocks Mercury fusion reactor construction, Fusion Drives research and the fusion prerequisite for remote outposts. Landmark culture event. |
| **Fusion Drives** | Fusion Science | 35 | Shortens Mars/Venus settler transits and removes chemical launch-window coordination. Confirmed funded flights depart immediately for ready destinations; cloud passengers automatically depart when required infrastructure is ready. This replaces the current separate fusion-launch click. Starts with an implicit D-T fuel cycle. |
| **Habitat Architecture** | Mercury mission launched | 20 | Retains the useful Dome Habitat capability for sealed off-world settlement. Does not gate terraforming or make the player research each additional dome/module. |
| **Closed-Loop Life Support** | Mercury mission launched | 35 | Retains the existing research-outpost prerequisite. Later contributes to autonomous habitats. No invented health, psychology or ordinary-colony reliability modifier. |

**Fusion naming:** one Fusion Science node unlocks reactors; there is no additional Fusion Reactors research node. Deuterium separation, confinement and internal tritium breeding belong inside that programme.

**Renewables:** retain Earth's renewable-energy background in descriptions and culture writing, but remove Advanced Renewables Integration as a mandatory research rung. It is not atomic rearrangement, and its present gate-only role does not warrant an extra delay before useful fusion.

### B. Mercury engineering

| Node | Required knowledge / world state | Years | Exact payoff |
|---|---|---:|---|
| **Mercury Overdrive** | Mercury mission launched; Dyson coverage at least 20% | 25 | Immediately permits paid Tier 1 purchases after research; no further 25%-coverage gate. Tier 1 gives +25% output; Tier 2 needs 50% coverage and gives +50% total. Research alone changes no output. |
| **Mercury Industrial Hardening** | First actual damaging CME | TBD | Unlocks paid Protect Mercury work. Does not require Dyson Panel Hardening. Research does not repair or protect equipment automatically. |
| **Dyson Panel Hardening** | First actual damaging CME | TBD | Unlocks paid Protect Dyson work. Does not require Mercury Industrial Hardening. Research does not repair or protect panels automatically. |

One Overdrive research project is sufficient. Its two existing hardware tiers already provide progression; a second timed research node would add another gate without a distinct application.

Tier 1 costs 20 commonOre / 10 rareMetals per building. Tier 2 costs an additional 40 / 20;
it requires installed Tier 1 and replaces 1.25x with 1.5x, not a stacked multiplier. Installation
is immediate on payment. Research availability at 20% replaces the old 15% gate and Tier 1's
old 25% gate; Tier 2 retains its saved 50% milestone requirement. The two hardening projects are
parallel choices; their individual durations need balance approval, not automatic reuse of the
former single 20-year project for both.

Keep the current separation between panel conversion efficiency and CME immunity. Better conversion is not better armour. Paid panel-efficiency upgrades remain infrastructure decisions, not new research nodes unless a distinct scientific generation is later designed.

Do not add Industrial Fabrication, Advanced Manufacturing, Mass-Driver Technology, routing research or vague mining bonuses just to populate Mercury's region.

### C. Earth restoration and civilisation

These nodes are honest cultural investments. Their worth is visible Earth recovery, meaningful events and civilisation identity, not an imaginary Earth economy.

| Node | Required knowledge / world state | Years | Exact payoff |
|---|---|---:|---|
| **Automated Food Systems** | Mercury mission launched | 25 | Retains the land-use culture decision: restore freed land or develop compact cities. Does not yet grant the later Food Synthesis production bonus. |
| **Dense Living** | Habitat Architecture | 30 | Merges the useful Vertical Megacity / Arcology ideas. Earth receives a compact-city culture event and visual change; ordinary Mars/Venus settlements receive a modest natural-growth modifier. |
| **Ocean Cleanup** | Mercury mission launched | 25 | A named Earth restoration event and cleaner coastal visual state. No implied resource or research bonus. |
| **Atmospheric CO2 Drawdown** | Venus carbonate processing actually underway | 30 | Earth climate-restoration culture event and visual change; opens Ocean Acidification Reversal. Not a prerequisite for Venus processing. |
| **Ocean Acidification Reversal** | Atmospheric CO2 Drawdown | 35 | A distinct ocean-recovery event and visual change. No invented ocean-management system. |
| **Soil Restoration Network** | Mars soil-restoration milestone actually achieved | 30 | Earth land-restoration event and visual change; opens Rewilding at Scale. Does not gate Mars biology. |
| **Rewilding at Scale** | Soil Restoration Network; Mars coastal-ecosystem milestone achieved | 40 | Earth landscape recovery and a major Naturalist culture event. No hidden growth or composer bonus. |
| **Circular Earth** | Atomic Sorting and Material Recovery | 25 | Naturalist culture event: industrial waste recovery and reduced virgin extraction. A concrete Earth visual endpoint, such as "The Last Quarry"; no new Earth mining simulation. |

The automated-food choice sets emphasis and event history, **not an irrevocable ban on shared engineering**. A Naturalist can research Dense Living; an Architect can restore oceans. The player makes trade-offs through the single slot and project priorities.

Recommendation: retire the separate Subsurface City, Planetary Resource Grid, Geoengineering Bureau, Neural-Digital Integration and Planetary Coordination nodes from this tree. Preserve selected writing as later culture events only where it fits. Do not invent famine prediction, mind-management or research-speed mechanics to save these nodes.

### D. Atomic and molecular engineering

This is a new gameplay family explicitly welcomed in the discussion. It is not renamed renewable energy and does not create matter from nothing.

| Node | Required knowledge / world state | Years | Exact payoff |
|---|---|---:|---|
| **Atomic Sorting and Material Recovery** | Fusion Science | 40 | Opens Circular Earth and Molecular Fabrication. Completion has a scientific culture event explaining recovery and separation of useful matter. This is one deliberate foundation with two meaningful applications, not several empty gates. |
| **Molecular Fabrication** | Atomic Sorting and Material Recovery | 45 | Reduces every new Mercury-resource payment and improves ordinary Mars/Venus Minerals and Components production. Opens Food Synthesis and supplies advanced project fabrication knowledge. |
| **Food Synthesis** | Molecular Fabrication; Automated Food Systems | 35 | Improves local Food production on Mars/Venus. Earth receives a food-security culture event, not a managed population or poverty meter. Opens autonomous long-duration habitats. |
| **Autonomous Closed-Loop Habitats** | Food Synthesis; Closed-Loop Life Support | 50 | Unlocks the autonomous habitat package required for seed ships and the Statite Resort. Represents recycling, food systems and long-duration independence as a project requirement, not another colony upkeep loop. |

Approved initial effects, subject to measured balance testing:

- Molecular Fabrication: **10% lower charges for every Mercury-resource payment**, including construction,
  upgrades, transport/imports, repair and protection, plus **5% higher ordinary Minerals and Components
  output** from colony Mining and City production. The 30 December mining clarification uses the
  existing 5% output tuning.
- Food Synthesis: **5% higher local Food output** from ordinary colony Agriculture production.
- Dense Living: **5% higher calculated natural-growth rate**, not five percentage points added to annual growth.

The universal material rule supersedes the earlier eligibility list. Discount the entire combined
payment, including protection: 100 base + 20 protection costs 108. No blanket factory-output multiplier,
free construction or retroactive refund. Aggregate each payment's charges per resource, apply 0.9,
then round up once; positive charges cannot become free. Preserve production/growth remainders.

For example, a 0.5% growth rate becomes 0.525% before the existing modifiers, not 5.5%. Existing capacity pressure still applies. Dense Living does not enlarge cloud/Terminator capacity or affect fixed-staff research outposts.

Check the growth proposal over 100 and 300 years, including time to settlement-development thresholds. A small annual-rate modifier can compound into a large population difference; reduce it if it stops feeling modest. Production improvements must visibly change local coverage/import requirements, while preserving fractional production progress and whole-unit credit.

Food synthesis means energy-intensive synthesis from available chemical feedstocks. It is not arbitrary atoms becoming edible food without inputs. No new feedstock inventory or recipe management is proposed.

### E. Mars, Venus and the Moon

**Do not fill these regions with invented upgrades.**

- Mars warming, magnetic protection, water delivery and biological phase commitments remain terraforming actions.
- Venus shade, carbonate processing, moon impacts, cloud expansion and ordinary habitat transitions remain planet actions.
- Mars Ocean Confirmed, Mars Soil Restored, Mars Coastal Ecosystems Established and Venus Carbonate Processing Underway become automatic world milestones.
- Habitat research does not automatically choose a terraforming path or construct a settlement.
- Retain **Robust Terminator Propulsion**, **25 years**, available after its actual failure. Completion unlocks the existing paid, fabricated and delivered permanent upgrade; it does not perform the retrofit.
- Remove Low-Gravity Medicine, Isolation Psychology and Regolith Construction as timed nodes without a named useful application.
- Do not retain Moon Radiation Resilience as a vague colony-health upgrade. The later Active Radiation Shielding project has explicit equipment applications.

**Biology: reserve two optional research positions, not final mechanics:**

1. **Mars-Adapted Organisms**: targeted alternatives for a named Mars compatibility problem, such as perchlorate-rich soil.
2. **Venus-Adapted Organisms**: targeted alternatives for a named Venus chemistry problem, such as sulphur-rich conditions.

Each would unlock a small, reviewed selection rather than an entire composer category or "Tier 2 package." Native/selected organisms and engineered alternatives should differ in actual compatibility or phase-duration calculations.

Do not finalise their durations, organism lists, hard exclusivity or exact advantages before the composer refinement. The base palette must solve every required phase without either research. These are reserved design positions, not build instructions.

Available research should say **which current or upcoming phase it can still help**. A completed phase must not be retroactively changed. After all applicable phases are over, mark the project "no remaining terraforming benefit"; do not present it as urgent or necessary.

### F. Exploration and remote science

| Node | Required knowledge / world state | Years | Exact payoff |
|---|---|---:|---|
| **Hadal Exploration Programme** | Fusion Science | 40 | Starts the authored deep-ocean discovery programme. Its pressure/corrosion engineering is included, not gated by CME armour. Completion and findings contribute to the Deep Ocean Exploration arc. |
| **Helium-3 Fusion Systems** | Fusion Drives; First Era Complete | 45 | New capability: unlocks a funded Jupiter/Saturn atmospheric extraction project and the corresponding advanced fusion equipment. Equipment using this cycle becomes deployable after an actual supply operation is commissioned. |
| **Solar Gravitational Lens** | Fusion Drives; First Era Complete | 60 | Unlocks construction/deployment of the telescope mission. Commissioning starts an ongoing arc, not an immediate discovered target or threat. |

Hadal research uses Fusion Science rather than Fusion Drives in this proposal: it is an Earth programme needing dependable local power, not interplanetary propulsion. This is an intentional simplification of the older prerequisite.

**No separate Outer-System Industrial Operations / Research Outposts node.** Preserve the approved global outpost gate: First Era Complete + Fusion Science + Closed-Loop Life Support. Do not additionally require Fusion Drives, He-3 extraction or per-world research to commission existing outposts.

Each outpost remains a funded Mercury construction/delivery project with implicit independent power and support. Do not add another reactor payment, recurring supply bill, health system or permanently occupied research slot.

### G. Civilisation-scale projects

These are new, separately scoped project systems, not capabilities that already exist in the runtime.

| Node | Required knowledge / world state | Years | Exact payoff |
|---|---|---:|---|
| **Active Radiation Shielding** | Fusion Science; either Mercury Industrial Hardening or Dyson Panel Hardening completed; First Era Complete | 45 | Unlocks charged-particle shielding packages for near-Sun habitats and interstellar vessels. The hardening prerequisite is OR; other listed prerequisites remain mandatory. Does not replace thermal protection. |
| **Stellar Engine Engineering** | Fusion Drives; Molecular Fabrication; Type II | 100 | Unlocks the stellar-engine construction programme. Research is collaborative in narrative, but still uses one slot. The engine is an ambitious project before any threat is discovered. |
| **Near-Sun Habitat Engineering** | Autonomous Closed-Loop Habitats; Active Radiation Shielding; Molecular Fabrication; Type II; Stellar Engine programme initiated | 60 | Unlocks Statite Resort construction, including physical heat protection, heat rejection, filtered viewing and statite support design. |
| **Seed Ship Programme** | Fusion Drives; Autonomous Closed-Loop Habitats; Active Radiation Shielding; Molecular Fabrication; Type II; a lens-characterised destination | 100 | Unlocks a funded interstellar ship project and target selection. Research completion is not a launch and does not itself grant the interstellar milestone. |

Approved endgame equipment choice: the resort and seed ships use the advanced He-3 fusion package,
so **commissioned He-3 supply is a construction requirement**, not an additional prerequisite for
starting their design research. This gives He-3 a real application without disabling earlier D-T reactors or drives.

This is a game-design choice, not a claim that He-3 is scientifically mandatory. Future project
budgets and exact equipment packages remain to approve; do not impose it on ordinary settlements or existing outposts.

**Approved one-slot condition:** "Stellar Engine programme initiated" means engine research
completed and construction begun. The player can research near-Sun habitats while Mercury builds
the engine. No simultaneous research, second slot or pause-and-resume loophole is needed.

## 4. Gameplay changes outside the tree

### Mercury production and launch capacity

Keep overdrive and launch expansion separate:

1. Research unlocks overdrive.
2. Research completion permits paid Tier 1; the 50% milestone permits Tier 2.
3. Refinery and factory output rises.
4. Launch throughput can become the next bottleneck.
5. The player builds another mass driver rather than researching a logistics checkbox.

Recommend additive launch capacity for a second driver. A third is a later balance question, not a promised unlock. Verify building caps, placement and the actual production/launch relationship before changing them.

Do not add an orbital fabrication building yet. First define which resort/engine/ship assemblies cannot use existing Mercury component fabrication and destination assembly. Add a facility only if it creates a distinct construction choice.

### CME protection

Use the newer approved contract rather than the older web-chat audit:

- One shared CME schedule for Mercury and Dyson, no ordinary age-wear system.
- Two parallel protection research projects, both available after first damaging CME; individual durations remain to balance.
- Separate paid Mercury and Dyson system orders; installation is timed, not instant.
- Existing repair and protection charges are both included when applicable; one integrated work pass.
- Dedicated maintenance capacity: three Mercury building-work slots and one Dyson work slot,
  independent of the normal production queue. One active system order each, no prepaid maintenance
  waiting queue. These are active retrofit capacity, not a limit on ordinary queued construction.
- Benefits apply progressively; funded equipment in active work is protected from new damage during that work.
- Future construction uses the paid target protection specification under the approved cutover contract.
- Permanent protection eliminates future CME damage; panel efficiency remains a separate concern.

The shared damage, pricing and timed-installation contracts remain approved but unfinished. The
29 December split supersedes the former single research project only. Do not expand CME damage
to ordinary Mars/Venus settlements or essential terraforming equipment.

### Settler dispatch and supply presentation

[Additional Gameplay Changes](additional-changes.md) owns confirmation-time fusion departures,
automatic ready-cloud dispatch, cargo-specific icons and five-year routine supply visuals.
Imports remain annual and automatic. Visual arrivals never bill or credit them again. Mars/Venus
routine departures are staggered by at least one game year; no new logistics or starvation loop.

### Fusion power and fuel

Separate **energy abundance** from **energy delivery**:

- Dyson provides civilisation-scale energy; fusion provides dependable local power.
- Mercury already has a reactor definition. Connect its research naming and eventual local-power behaviour, rather than inventing a duplicate building.
- Existing outpost establishment already includes independent power. Keep that bundled.
- Earth energy independence is cultural/visual. No Earth receiver map or regional power simulator.
- Mars/Venus regional fusion installations are a possible later application, **not a new mandatory building at every settlement**.
- Do not implement cloud-driven Dyson outages just to justify fusion. A receiver/cloud interaction needs its own agreed transmission model.

Initial fuel: D-T, with extraction and tritium breeding implicit. Later: D-He-3, using a commissioned outer-system supply network. No new lithium/tritium inventory, fuel depletion chore or lunar He-3 bootstrap prerequisite.

He-3 supply can initially be an established-operation state rather than a new resource counter. A funded extraction installation is distinct from a scientific outpost; having a research station at Jupiter does not silently mean industrial fuel extraction is operational.

### Research arcs and outpost contributions

Use one **Understanding the Universe** arc with a visible roster of commissioned stations. Each station lists its location, scientific purpose, operating years and findings.

- Existing authored orbital/atmospheric sites can study different questions.
- Preserve fixed 100-person staffing and the existing first major finding at 60 years after commissioning.
- Smaller later findings are automatic and individually authored, not generic repeating rewards.
- Science continues after authored findings run out.
- More stations provide more distinct potential findings, not research slots or generic speed bonuses.
- Do not add selectable research tracks, gas-giant surface settlements or a mandatory five-station roster.

Open arcs use an **Operational / Ongoing** indicator with an animated sweep, not a misleading 100%-complete progress bar. Closed arcs show findings toward an authored conclusion. Findings never consume the research slot.

Keep Deep Ocean Exploration and Hunt for Life separate. Retain the proposed hadal-to-life scientific dependency for the future dedicated probe arc, but **do not retrofit it onto existing funded Europa/Enceladus outpost findings**, whose approved conditions differ.

"Great Silence" should mean no life found in the examined candidates, not scientifically proven absence everywhere.

### Solar Gravitational Lens, targets and threat

The telescope's purpose is science and finding possible destinations. Its arc should record:

1. First light.
2. Characterised systems and potentially habitable or terraformable worlds.
3. Candidate seed-ship destinations.
4. An incidental incoming-object discovery after the Stellar Engine programme has begun.

Target characterisation permits seed-ship targeting. The incoming-object finding gives the engine a concrete later use; it does not unlock the engine's initial research.

The gravitational lens observes particular aligned targets, not the entire sky at once. Present the incoming-object discovery as wider astronomical observation associated with the programme, rather than claiming the lens is a universal threat radar.

### Statite Resort

Post-Type II, optional, inspectable prestige location. Not merely a completion culture card.

Its engineering combines separate problems: charged-particle shielding, physical sunlight protection, heat rejection, life-support autonomy, fabrication and statite support. Magnetic shielding is not protection against sunlight; medicine is not a substitute for either protection.

Use 2-4 million km as a provisional distance measured from the Sun's centre. Apparent solar diameter is roughly 41-20 degrees. Support depends on sail area relative to mass and optical properties, not proximity alone.

Variable-gravity pods and the filtered stellar view belong to its authored location/vignette. No individual passenger, medical or gravity-management simulation.

### Kardashev, Barrow and very late projects

Add a read-only civilisation overview:

- Kardashev: energy scale and the game's authored energy milestones; retain Type II at complete Dyson coverage.
- Barrow: qualitative matter-manipulation milestones attached to specific research, not a currency or precision score.
- Show what was achieved, when, and which research/project demonstrated it.
- Atomic/molecular fabrication is not nuclear transmutation. He-3 fuel use does not itself demonstrate isotope manufacture.
- A launched seed ship is an interstellar gesture, not proof of galaxy-scale Type III energy use.

Starlifting stays a very late optional concept, alongside or after the engine. Do not add unlimited-material production, synthetic He-3 or a mandatory starlifting gate to this proposal.

## 5. What gets removed, merged or moved

| Current material | Proposed treatment |
|---|---|
| Advanced Renewables + Deuterium + Fusion Ignition ladder | Remove renewables as a compulsory rung; merge fuel preparation and ignition into useful Fusion Science. |
| Vertical Megacity + Arcology | One Dense Living project with Earth culture and a small named colony effect. |
| Low-gravity medicine, psychology, regolith construction | Remove timed projects without actual applications. Reuse good crew-scale writing in culture events. |
| Moon organism-library tiers | Replace later with small targeted optional organism unlocks; no large package grants now. |
| Mars/Venus research that applies terraforming choices | Move actions to their existing planet systems; retain appropriate culture events there. |
| Zero-year soil/ocean/carbonate "research" | Automatic milestones driven by actual planetary progress. |
| Generic numerical knowledge transfers | Remove; keep explanatory links and explicitly reviewed scientific discovery conditions. |
| Outer-system commissioning research | No extra generic node; retain current outpost gates and funded construction. |
| Panel-hardening tiers | Separate conversion efficiency from paid CME protection. |
| Unused social/coordination research | Retire from the tree; no invented gameplay to justify preservation. |
| Understanding the Universe | Ongoing arc, never a completable node or prerequisite. |

## 6. Implementation addendum - later, not now

Before coding, turn approved parts into small implementation batches:

1. **Catalogue and gates:** one-slot behaviour across state/UI; opening mission; rename Fusion Science and update direct references; remove research-driven terraforming commitments; use real world milestones.
2. **Existing applied systems:** expose Overdrive at 20%, remove its Tier 1 coverage wait, add the two hardening projects and their OR prerequisite; preserve paid purchases and finish approved CME damage/repair/protection contracts.
3. **Colony improvements:** Dense Living, named Minerals/Components/Food production modifiers and universal Mercury-resource cost reductions. Keep current resource units, growth remainder, reserve and capacity rules.
4. **Culture and presentation:** Earth recovery endpoints, accurate before/after summaries, scientific relationships and civilisation-wide contribution text.
5. **Arcs and shipments:** station roster, ongoing-operation display and authored findings; confirmed/ready-cloud fusion dispatch and cargo-specific recurring supply visuals. No new research capacity or import-delivery economy.
6. **Future projects:** explicitly scope He-3 extraction, lens deployment, stellar engine, seed ships and the resort before implementing their research promises.
7. **Composer pass:** only then finalise small optional biological research and any genuine research-direction forks.

Every later implementation batch needs a node-to-effect check: can the promised action actually be taken, does the paid equipment produce the stated result, and is the player shown an honest before/after difference?

## 7. Remaining approval questions

Structure and listed corrections are approved for planning. Do not ask again about the one slot,
renewables removal/fusion merge, initial 5% bonuses/10% cost reduction, 20% Overdrive access,
hardening split/OR prerequisite, He-3 equipment requirement or engine-programme condition.

Still unresolved before their implementation slices:

- Individual hardening durations; other catalogue durations remain initial estimates unless already authoritative.
- Concrete future-project packages, budgets, destinations and completion effects for He-3, lens, engine, seed ships and resort.
- Shipment icon art/mixed-cargo treatment, visual transit tuning, schedule anchor and funded-import aggregation.
- Constellation layout and membership; biological alternatives only after composer refinement.

Balance against actual playthroughs, not a target of 1,500 years or a prescribed research workload.
The [staged implementation plans](../agents/plans/research-redesign/README.md) translate the
[handoff](planning-handoff.md) into file-by-file slices without changing these decisions.

## Source basis

- [Brainstorming discussion](brainstorming%20session.txt): user's corrections and final agreement, especially one slot, tangible applications, fusion naming, atomic engineering, arcs and endgame projects.
- [Current research catalogue](../../public/data/research-tracks.json), [Mercury upgrades](../../public/data/mercury-upgrades.json), and [overdrive purchase rules](../../src/app/core/systems/mercury-overdrive-purchase.ts): current content and applied purchase semantics.
- [Research Hub GDD](../GDD/research-hub-gdd.md): earlier catalogue; its two-slot rule is intentionally superseded by this proposal, not silently treated as current agreement.
- [Infrastructure health contract](../GDD/economy-logistics.md#infrastructure-health): newer approved CME, repair, protection and panel-efficiency rules.
- [Progression and outpost decisions](../agents/decisions/progression-outposts.md): actual global gates, ongoing science and no generic extra per-world research.
- [Colonization GDD](../GDD/Helioscape%20-%20Colonization%20GDD%20-%20Version%206.md) and [natural growth calculation](../../src/app/core/systems/colonization/colonization-natural-growth.ts): existing colony resources, population and outpost boundaries.
- [Research Arcs GDD](../GDD/research-arcs-gdd.md): scientific programmes and findings; numerical transfers are intentionally not carried forward.
- [Bio Phase Management](../GDD/bio-phase-management.md): useful scientific vocabulary, not final approval of its older package unlocks.
- [Remaining implementation work](../agents/TODO.md): distinguishes approved direction from functioning runtime systems.
