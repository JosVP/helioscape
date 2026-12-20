# Research Hub Brainstorming Basis

Purpose: consolidated GDD basis for redesigning the current research catalog.
Use with `research-node-export.md` in the brainstorming chat.

## 1. Canonical sources and authority

The research design is spread across:

- `docs/GDD/research-hub-gdd.md` — canonical V1 node system, slots, tiers, effects, node families.
- `docs/GDD/research-hub-gdd-addendum.md` — collaborative nodes and post-V1 extension rules.
- `docs/GDD/research-arcs-gdd.md` — arcs, knowledge transfer, discoveries and arc-view purpose.
- `docs/GDD/research-insight-economy-gdd.md` — proposed Second Era economy; still contains unresolved balance decisions.
- `docs/GDD/terraforming-options.md` — canonical Mars and Venus choices, boosts, phase events and cross-planet dependencies.
- `docs/GDD/economy-logistics.md` — Mercury constraints, component economy, power and CME protection.
- `docs/GDD/bio-phase-management.md` — biological composition, Moon knowledge, variance and phase boosts.
- `docs/GDD/Helioscape - Colonization GDD - Version 6.md` — settlements, population, research outposts and late revisits.
- `docs/GDD/main-gdd.md` — game spine, eras, tone, planet roles and final civilisation shape.

The research catalog in `public/data/research-tracks.json` is implementation data. It is not the authority on intended design.

## 2. Core research-system contract

- Two fixed research slots exist forever in V1. One node per slot. Slots never become RP capacity.
- Fixed game-year durations. Population and Dyson coverage do not alter ordinary node durations.
- Completing a node frees its slot immediately. Empty slots are opportunity cost, not downtime to optimise away.
- Every node has a concrete outcome. It should change an action, cost, time, risk, projection, interface or civilisation character.
- Full tree visibility: all reachable nodes show name, tier and unlock condition from game start where the design says so.
- Nodes do not exist merely to fill categories or enforce a flat 20/30/40-year ladder.
- RP, RP ceilings and population-based capacity are superseded concepts. The old main-GDD and Earth tech options contain obsolete RP proposals.
- Late Architect flat time reductions may exist, but must stay small, legible and additively capped by good balance.
- Phase-research nodes are optional and never block terraforming. Their value is a visible shorter queue, lower response cost, faster action or narrower uncertainty.
- Terraforming boosters become available through physical prerequisites and operation; research improves their performance only while they run.

## 3. Why the player researches

Every research decision should answer at least one of these questions:

1. What capability becomes available now?
2. What expensive Mercury work, transit or component queue becomes smaller?
3. What named terraforming event becomes cheaper or less disruptive if it occurs?
4. What long phase becomes faster or what known risk becomes narrower?
5. What choice becomes possible or more scientifically informed?
6. What cross-planet or cross-era knowledge becomes reusable elsewhere?
7. What civilisation identity becomes explicit through a culture event and history record?

Identity nodes are valid, but they need explicit identity consequences, an arc, a fork or a visible downstream transfer. “A tag” by itself is too weak unless it changes the tone and framing of meaningful later CEs.

## 4. Allowed effect types

- Capability: unlock an action, interface or build option.
- Queue reduction: reduce named Mercury component or launch requirements.
- Time reduction: reduce one named build, retrofit or phase duration.
- Event mitigation: reduce response cost or named event severity.
- Variance reduction: narrow bio or terraforming outcome projections without changing their expected centre.
- Research time reduction: only the Architect branch and clearly flat in value.
- Identity / culture event: tag civilisation and trigger a meaningful narrative chain.
- Insight generation: generate a measurable civilisational counter in the Second Era only.
- Insight gate: add a threshold to a Civilisational node, not a research-time shortcut.

Abstract percentages, generic production buffs and “RP bonuses” should not be used as nominal node effects.

## 5. Planet roles and research sources

### Earth

Earth is the civilisation brain: permanent command, Earth recovery, research chains, launch infrastructure and identity decisions.

Strong Earth research asks should relate to:

- starting the fusion ladder;
- making existing industrial and agricultural systems less wasteful;
- Earth restoration that transfers into Mars and Venus biology;
- dome, megacity and habitat knowledge that makes off-world colonisation cheaper or more humane;
- civilisation identity, not broad population/resource bonuses.

### Moon

The Moon is an inherited staging outpost. It proves life support, construction and biology under low gravity before Mars depends on that knowledge.

Strong Moon nodes should come from the outpost itself: crew evidence, operational exposure, controlled biology and local data. A node should not exist merely because Mars has a future need.

### Mercury

Mercury is the industrial body. It is also the main place where the value of research should become visible as fewer or faster material interventions.

Strong categories are:

- more efficient mine/refinery/fabricator operations;
- routing and logistics unlocks;
- named hardware unlocks;
- operational learning after a strike or successful retrofit;
- power-beaming, relay and outer-system construction;
- planetary component and Dyson-panel queue effects.

CME protection belongs to one useful research project after the first damaging CME. Do not retain obsolete “faster repair” filler. Protection work, costs and research duration are separate and partly unresolved.

### Mars

Mars is the first terraforming target and strongest emotional arc. Its research should attach to live terraforming phases and real decisions:

- warming or atmospheric behaviour;
- nitrogen choice and cross-planet supply;
- magnetic protection and station correction;
- water chemistry and ocean survival;
- bio-projection accuracy and organism availability;
- later colonist health and settlement knowledge.

Mars nodes should appear as real phase insurance or engineering insight, not as passive +X% bonuses detached from the next event or phase.

### Venus

Venus should be harder, longer and culturally stranger. Research should reflect its chemistry and extreme environment:

- cooling and shade-mirror positioning;
- vortex-network operations;
- CO₂ removal and volatile processing;
- cloud settlement and buoyancy engineering;
- terminator rail operations;
- ocean chemistry;
- conversion of cloud or surface habitats.

Venus nodes must distinguish the Wild Venus route, Europa impact route and cloud-settlement choices. Shared effects should be route-sensitive rather than duplicated across two nearly identical nodes.

### Colonies and outer systems

Colonies add research capacity and authored discoveries, not generic research-point bonuses.

Research outposts should be separate establishment decisions with delayed authored discoveries. They are not ordinary settlement economy buildings and do not generate generic RP or upkeep.

Outer-system work should be gated by the Fusion/relay/outer-ring capabilities that justify it. Relays support automated outer-system industrial missions; Fusion Drives add crewed interplanetary access.

## 6. Knowledge transfer and arcs

Research arcs organise narrative threads over nodes and discoveries. They are an additional layer, not a substitute for prerequisite logic.

Each strong arc should have:

- a clear domain and why it matters;
- one or more concrete knowledge-transfer outputs;
- a discoverable next step;
- periodic or concluding culture-event payoff;
- no mandatory RP or abstract completion filler.

Known core transfer patterns:

- Deep ocean biology informs outer-moon life detection.
- Mars biosphere knowledge informs Venus biosphere projections.
- Venus atmospheric knowledge informs gas-giant operations.
- Titan cryogenic operations inform Uranus and Neptune station setup.
- Earth CO₂ and soil recovery inform Venus/Mars operations.
- Moon life support and construction inform Mars and Venus colonisation.

Knowledge transfer should be visible in the node prerequisite screen as dotted links from prior work and explained in one plain-language tooltip.

Current closed/open arc families:

- Closed: Hunt for Life, Deep Ocean Exploration.
- Open: Solar Gravitational Lens, Understanding the Universe.
- Planet-and-phase arcs: Mars terraforming, Venus terraforming and colonisation.

Arcs need a player-facing payoff: new CEs, improved predictions, unlock knowledge, lower costs or a genuine conclusion. “Participates in arc” is not an effect unless the actual benefit is visible.

## 7. Major progression gates

The research hub should follow the civilisation timeline rather than form a disconnected tech mall:

- Mercury launch: first industrial foothold and Moon research.
- Mercury operational phases: Mars/Venus opening and deep logistics capability.
- Dome/life-support knowledge: authorised colonist transport and initial habitats.
- Fusion ladder: reliable Earth power, deuterium, fusion ignition and then fusion transport.
- Dyson 15%–50%: enabling infrastructure and First Era Complete.
- First Era Complete: Dyson 50%, plus independent permanent civilization and canonical terraforming-completion achievements on Mars and/or Venus.
- Outer system: Fusion Drives, relays, probes and stations.
- Type 2: full Dyson/Second-Era civilisational questions.
- Seed ships and Stellar Engine: true late/civilisational endpoints.

The Second Era may use Insight only after First Era Complete. It must not create early-game UI, hints or currency behaviour.

## 8. What feels weak in the current catalog

The redesign should avoid:

- many nodes with similar 20–40-year durations and no compelling opportunity cost;
- identity nodes that reduce to “adds tag” with no later consequence;
- duplicate nodes for nearly identical planetary problems;
- nodes that sound important but have only marginal or invisible effects;
- a prerequisite chain that does not visibly shorten, enable or reshape the next meaningful problem;
- back-filled “reactive” nodes that existed to fill categories rather than after a real failure or discovery;
- post-V1 shopping-list displays that reveal every future node too early;
- generic percentage buffs, generic RP rewards or generic colony research capacity;
- multiple distinct effects hidden behind one narrative label.

A good node should make the next 20–100 game years feel more knowable, less risky, more possible or more personally meaningful.

## 9. Recommended brainstorming method

Treat research as a portfolio of recurring player decisions, not a 43-node feature list.

Start from each major pressure point:

- Mars phase starts and environmental surprise;
- Venus route lock and long cooling/removal/settlement loop;
- Mercury industrial bottlenecks and launch priority;
- Earth fusion and off-world capability;
- Moon life-support/biology proof;
- outer-system access and knowledge;
- colony and outpost revisits;
- civilisational identity and late-horizon choices;
- CME/protection and orbital infrastructure; and
- cross-planet knowledge transfer.

For every candidate node, write:

1. What happens before the player researches it?
2. Why is it available now?
3. Why is it worth a slot against the alternatives?
4. What exact state, interface or queue changes?
5. What visible future problem does it prevent, reduce or enable?
6. How does it connect to prior knowledge or another planet?
7. What culture event or history payoff makes it memorable?
8. What happens if the player skips it?
9. Is it in V1 or post-V1?
10. Does it replace, merge or make obsolete a current node?

## 10. Open questions to resolve during redesign

- Which nodes truly require fixed slot time, and which should become one-time physical/biological choices?
- Which current nodes have no meaningful payoff and should be removed or merged?
- Which cross-planet effects are strong enough to justify their own knowledge-transfer links?
- Which Earth identity branches should remain V1 versus become late Civilisational nodes?
- What is the minimum valuable node set for the early game from Mercury launch to Mars/Venus unlock?
- How does research compete fairly with Mercury production and colony growth during long terraforming phases?
- Which phase nodes will visibly notify the player at exactly the right game moment?
- What should the late-game player choose instead of merely more +time/-time nodes?
- How should Insight be balanced without replacing slots, consuming a resource or becoming a snowball race?
- How much of the future-horizon tree belongs in V1 visibility versus being progressively revealed?

## 11. Items outside scope for current catalog redesign

Do not add as generic current nodes without a separate approved mechanic:

- RP currency or RP capacity growth;
- ordinary recurring upkeep or repair chores;
- generic colony science points;
- faster-than-light communication claims;
- new trade/export systems;
- mining or population stat sticks;
- tourism economies;
- “Theory of Everything” completions;
- a separate unrelated communications branch unless it has explicit HFL/Fermi/seed-ship payoffs.

The last civilisational tier should remain rare, visible, expensive and meaningful. It should not convert the entire Research Hub into a late-game idle optimization screen.
