# HELIOSCAPE — INSIGHT ECONOMY
## Sub-GDD v1.2
## Companion to research-hub-gdd.md, research-hub-gdd-addendum.md, research-arcs-gdd.md. Does not supersede — extends. Also touches main-gdd.md (Dyson %, Kardashev milestones, post-V1 list).

*Caveman-compressed. Precise. No phantom mechanics.*

---

## WHY THIS EXISTS

Two problems this system solves, both surfaced in design discussion:

1. **Time-reduction has a floor.** Architect branch + collaborative nodes already stack flat year-reductions on research. Stack enough and either the floor gets hit (0-year research feels broken) or base times must keep escalating just to keep reductions meaningful. Late-game civilisational tech needs a *second currency* that doesn't flatten.

2. **Most late-game content is Identity/CE with "no numeric effect, honest about this."** That's correct design — not every node should be a stat stick. But it means arcs, capstones, and civilisational milestones currently contribute nothing to *each other*. Completing Hunt for Life doesn't make the Stellar Engine easier. It should.

Insight is the resource that connects them, without touching the existing 2-slot/time system for early or mid game.

**Where it lives in the game's own structure:** main-gdd.md already names the boundary this system needs — **First Era Complete** (independent Mars/Venus civilization and canonical terraforming-completion achievements + Dyson 50%, ~yr 400-700) is the existing V1/Second Era split. Insight is the Second Era's defining mechanic. Before First Era Complete, it doesn't exist in the UI at all — matches Quiet Failure's minimalism and the existing dead-zone-prevention principle (main-gdd.md, TIME & PACING) rather than inventing a new phase boundary.

---

## CORE CONCEPT

**Insight** = accumulated civilisational understanding + raw computation, banked as a single global counter. Spent, not consumed on a timer. Represents: Dyson-scale power feeding datacenters, decades of accumulated research, and the sheer knowledge weight of everything already discovered.

**Two halves of one number:** infrastructure provides *capacity* (Dyson swarm, stations, colonies — the ability to think at civilisational scale); discoveries provide *knowledge* (arcs, identity nodes, findings — what's actually been learned). Insight is the accumulated consequence of both together, which is also why GENERATION below is split into passive and event sources rather than one flat rate — the split isn't a UI convenience, it's the concept.

It does **not** replace RP/slots/time. The 2 fixed research slots keep working exactly as specified in the core GDD for every T1/T2/T3 node. Insight is an **additional prerequisite layer**, same pattern as "Unlocks: Dyson 20%" — just a new condition type, checked alongside existing ones.

**What Insight is not:** not spent to skip research time, not a percentage buff, not a currency for early/mid-game nodes. It only gates the new **CIVILISATIONAL** tier (below) and the true capstones.

---

## ACTIVATION

- Insight counter and all Insight-generating effects switch on at **First Era Complete**. Nothing before this point references Insight — no node, no UI element, no counter.
- Rationale: Second Era is explicitly "game continues but this is narrative climax" per main-gdd.md. Insight is what makes the Second Era mechanically distinct rather than "same loop, bigger numbers."
- HUD: Insight meter appears in the persistent HUD only once unlocked, same treatment as the Dyson swarm wattage readout. Before that: does not exist, not greyed out, not hinted. Consistent with "quiet failure" — no UI debt from a system the player hasn't reached.

---

## GENERATION

### Passive sources (infrastructure — the "unlimited power" side)
Background trickle, no player action required beyond having built the thing. Represents raw computational substrate.

| Source | Rate pattern | Notes |
|---|---|---|
| Dyson swarm % beyond 50 | Small flat rate per % point, TBD balance | Starts at First Era Complete by definition |
| Outer Ring Research Stations | Flat small rate, per station, stacks | Same stations already generate "research contribution" per core GDD — Insight is a second output on the same building, not a new one |
| Solar Gravitational Lens (operational) | Flat small rate, ongoing | Matches its existing "in ongoing operation from completion onward" framing |
| He-3 / Hardened panel tier at scale | Flat small rate | Premium fuel tier → premium compute tier, same narrative logic |
| Colony research slots (post-V1 future consideration, core GDD) | Small trickle per active colony slot | Extends the existing "flat time reduction" concept into Second Era without changing what the slot does pre-First-Era-Complete |
| **Distributed Simulation Clusters** node (below) | **Multiplies** the above rates | The one node that makes Insight generation itself the reward — see SNOWBALL LOOP |

### Event sources (identity/arc — the "most of this is flair" fix)
One-time lump on trigger. This is the direct mechanical answer to "arcs are mainly flair, story, identity" — completing them now visibly fuels something.

| Trigger | Lump size pattern | Example |
|---|---|---|
| IDENTITY node completion | Medium, TBD balance | Advanced Circular Economy, Planetary Coordination Network, Neural-Digital Integration, any Naturalist/Architect capstone |
| Closed arc conclusion CE | Large | Hunt for Life conclusion (life found *or* confirmed absence — both valid, both pay out), Deep Ocean Exploration conclusion |
| Open arc named finding CE | Small, repeatable | Solar Gravitational Lens: First Light, Exoplanet Characterisation, Deep Space Object Detection; Understanding the Universe per-station discoveries |
| Knowledge transfer link firing | Small | Any row in research-arcs-gdd.md's transfer table — e.g. Deep Ocean → Hunt for Life positive-conclusion gate |

**Design note:** open arcs are described in research-arcs-gdd.md as rewarding the player with "the history book filling with things humanity learned." Insight generation *is* that reward, made mechanical instead of purely textual. No new writing burden — same CEs, one new numeric side-effect each.

---

## SPENDING — CIVILISATIONAL TIER

New flag on T3 nodes: **CIVILISATIONAL**. Same node-block format as core GDD, with an added `Insight cost:` line. Still occupies a research slot, still takes years — Insight is a *gate*, not a shortcut. A player who ignores arcs and identity nodes can eventually grind enough passive Insight to unlock these; a player who chased every arc gets there faster. Neither path is required — same design spirit as PHASE RESEARCH's "never blocking."

**v1.0 note this section corrects:** the original draft listed all four Civilisational nodes fully-named in one flat table, visible together as soon as Insight activated. That recreates exactly the "player knows the whole future in advance" problem this design conversation started with. Replaced below with field grouping — the four nodes are still fully specified here for implementation, but the player only ever encounters them one field at a time, in-game.

---

## PROGRESSIVE REVEAL — CIVILISATIONAL TIER VISIBILITY

**Terminology note:** this reuses First Era / Second Era, the terms every other doc already uses — it does not add a third era or a parallel numbering scheme. **Known Horizon** = First Era: full tree visibility, same as research-hub-gdd.md already specifies for T1-T3. **Emerging Horizon** = Second Era: the Civilisational tier, staggered visibility, described below. No "Era 3."

### The mechanic
Civilisational nodes are grouped into **fields**. A field starts **hidden** — not silhouetted, not greyed, not present in the tree at all, same as any node whose prerequisite tree hasn't been reached. A **field reveal CE** fires when its trigger condition is met ("New field identified: [name]"), same notification treatment as any other CE (toast + history book entry). Only after that CE fires do the field's node(s) appear in the tree, using the tree's existing locked/unlocked visual treatment — no new UI state invented, no revival of the old muted/silhouette staging from main-gdd.md.

Critically: **the field reveal trigger is always earlier and looser than the node's own unlock condition.** The player learns a domain exists before they can act on it — "we now understand enough to know there's something here," not "here's exactly what you'll build in 40 years." This is the direct fix for the prediction problem: the *field* is known ahead of time by design (that's the CE payoff), the *node* is not.

### Field groupings and reveal triggers

**v1.1 note this section corrects:** both Civilisational Computation nodes reveal at First Era Complete. That means the moment the Second Era begins, the player sees both of that field's technologies waiting — which reads as "here's your shopping list" for the one field with the earliest reveal. Fixed below by splitting the field's reveal into two separate triggers, one per node.

| Field | Node | Reveal trigger | Node's own unlock condition (unchanged from below) |
|---|---|---|---|
| Civilisational Computation | Programmable Matter | First Era Complete (same moment Insight activates) | Dyson 80%+ |
| Civilisational Computation | Distributed Simulation Clusters | Dyson swarm 90%+ (a later, separate CE under the same field — "we can now see further within this field") | Dyson 100% + 3+ Outer Ring Stations |
| Human Adaptation | Designed Human Speciation | First colony reaches self-sustaining status (Mars step 9, existing milestone) | Population threshold on 2+ colonies |
| Frontier Physics | Frontier Physics Programme | Solar Gravitational Lens "First Light" CE (already-existing named finding, research-arcs-gdd.md) | Lens fully operational + Insight ≥ Medium |

A field can therefore reveal in stages — Civilisational Computation opens with one visible node at First Era Complete, then a second CE ("Civilisational Computation: new avenue identified") adds Distributed Simulation Clusters once Dyson hits 90%. Same event pipeline as the original field-reveal CE, just fired twice for that one field instead of once. Human Adaptation and Frontier Physics stay single-node fields for now — no need to force every field into the same two-stage shape.

All triggers reuse conditions the game already tracks — no new state required to know *when* to reveal, only a new CE and a visibility flag per node (not per field, now that a field can reveal in stages — see DESIGN NOTES).

**Frontier Physics stays unnamed even after reveal.** The field CE reads "New field identified: Frontier Physics" — no hint at findings. This is the node whose own design note already says "never names what's found." Revealing the field early doesn't compromise that; the field is a domain, not a spoiler.

### Node entries

---

**Programmable matter / matter compilers** [CAPABILITY] [T3] — CIVILISATIONAL
Field: Civilisational Computation
Time: 40yr
Unlocks: Dyson swarm 80%+
Insight cost: High (TBD balancing)
Effect: One-time, civilisation-wide reduction to remaining Mercury build queue items — post-scarcity fabrication. Deliberately a single Capability unlock, not a stacking modifier, so it doesn't inherit the time-reduction ceiling problem.
Note: This is the one Civilisational node allowed to touch build economy directly. Everything else in this tier is gated by Insight but doesn't spend it on speed.

---

**Designed human speciation** [IDENTITY] [T3] — CIVILISATIONAL
Field: Human Adaptation
Time: 35yr
Unlocks: population threshold met on 2+ colonies (Mars + Venus, exact number TBD)
Insight cost: Medium
Effect: No numeric effect. Fork CE on completion — Naturalist ("we adapt to worlds, not the other way around") vs Architect ("responsible long-term planning for permanent habitation"), same pattern as Automated Food Systems / Hadal Exploration forks. Generates a large Insight lump on completion — this node pays for itself.
CE: Philosophical fork, tone matches existing Mars low-gravity genetic-adaptation CE chain (research-hub-gdd-addendum.md, Addendum C, Layer 2) but at civilisational scale rather than single-colony.
Note: This is the "population grows research capacity" idea done as identity rather than a stat — colonists adapted to their worlds are a statement about what humanity chose to become, not a buff.

---

**Distributed simulation clusters** [CAPABILITY] [T3] — CIVILISATIONAL
Field: Civilisational Computation
Reveal: Dyson 90%+ (separate, later CE than Programmable Matter — see PROGRESSIVE REVEAL)
Time: 45yr
Unlocks: Dyson swarm 100% (Type 2) + 3+ Outer Ring Research Stations built
Insight cost: Very high
Effect: Multiplies civilisation-wide passive Insight generation rate (exact multiplier TBD balancing). Represents repurposing swarm-scale collection into a computation substrate — informal "Matrioshka Brain" concept.
Note: This is the reward for reaching Type 2, and it's the node that makes the whole system snowball rather than flatten. See SNOWBALL LOOP below.

---

**Frontier physics programme** [CAPABILITY] [T3] — CIVILISATIONAL
Field: Frontier Physics
Time: 30yr
Unlocks: Solar Gravitational Lens operational
Insight cost: Medium
Effect: Opens a new **open arc** (Frontier Physics), same structural pattern as Solar Gravitational Lens / Understanding the Universe. Generates periodic small Insight lumps indefinitely via discovery CEs.
Note: Deliberately never names what's found — "something bigger than expected" beats "we solved physics." This is the honest answer to whether Helioscape should claim a Theory of Everything by year 3500: it shouldn't. Framing stays in the register of routine reports containing something unexpected, same as the Solar Gravitational Lens design note.

---

## CAPSTONE INTEGRATION

Existing COLLABORATIVE mega-nodes (research-hub-gdd-addendum.md, Addendum A) gain an added prerequisite layer: a **checklist**, not a stack. This is deliberate — checklists don't have a diminishing-returns ceiling the way time-reduction stacks do.

- **Stellar Engine** — existing COLLABORATIVE mechanic (all slots) unchanged. New added prereq: Programmable Matter done + Distributed Simulation Clusters done.
- **Seed Ship Programme** — existing COLLABORATIVE mechanic unchanged. New added prereq: Designed Human Speciation done.

**v1.1 note this section corrects:** Seed Ship Programme originally added "+ Insight ≥ [TBD threshold]" on top of the Designed Human Speciation checklist item. That double-gates — the player already had to bank Insight to unlock Designed Human Speciation itself, so a second threshold after the node is already complete just means the capstone can sit finished-on-paper while a number keeps climbing. Dropped. Both capstones now use the same rule: completed prerequisite nodes are the only gate, no loose Insight number on the capstone itself. The Insight requirement lives entirely in what it took to unlock the prerequisite — it doesn't need to reappear at the finish line.

**Beyond V1's stated capstones:** main-gdd.md's own POST-V1/DLC list already names star-lifting and black hole energy harvesting as concepts with no mechanical home yet. This system gives them one — a further capstone tier, same checklist-gate pattern, unlocked only after Stellar Engine. Not designing these in full here; flagging that the Insight economy is the connective tissue that was missing for content already on the roadmap.

---

## THE SNOWBALL LOOP

Direct answer to the pacing worry from design discussion: does a slow capstone timer just bore the player?

Insight generation runs in the background regardless of which 2 nodes currently occupy the research slots — passive sources tick every year once unlocked, independent of active research. A player waiting out a 45-year Distributed Simulation Clusters research isn't looking at a dead counter; Dyson %, Outer Ring stations, and Solar Gravitational Lens findings are still paying into Insight the whole time. That satisfies Dead Zone Prevention (main-gdd.md, TIME & PACING) without adding new dead-zone-specific content.

The "bored player checks around the game more" instinct from discussion is also directly served: Insight sources are spread across every planet and system (Dyson swarm, outer ring, lens, arcs, colonies) — a player hunting for more Insight has a concrete reason to revisit systems they might otherwise consider "done."

Distributed Simulation Clusters is the loop's payoff: spend a lot of Insight once, generation rate goes up permanently. That's escalating, not flattening — the opposite shape from a time-reduction stack.

**Guardrail — keep the multiplier modest.** An uncapped "more Insight → faster Insight → more Insight" loop risks turning the second half of the game into an idle-game optimization exercise, where the interesting question becomes "how efficiently did I build the Insight factory" instead of "what has humanity learned." Two constraints to hold at balancing time:
- Cap the Distributed Simulation Clusters multiplier modestly (a flat +30-50% over baseline passive rate, TBD exact number — not a doubling, not stackable with future copies of itself).
- Passive infrastructure sources (Dyson %, stations, lens, colonies) should supply a minority of total Insight over a full Second Era playthrough. Event sources — arcs, identity completions, discoveries — should remain the majority contributor by design. If playtesting shows infrastructure out-earning discovery, that's a balance bug, not an acceptable build order.

---

## EFFECTS TAXONOMY ADDENDUM

Two additions to the 7-item taxonomy in research-hub-gdd.md CORE SYSTEM section:

8. **Insight generation** — passive rate increase or one-time lump added to the global Insight counter. Always stated as a concrete source and rate, never abstract.
9. **Insight cost** — a gate condition, same status as a milestone or population prerequisite. Node is locked (not merely more expensive) below threshold.

---

## UI

- **Insight meter:** HUD element, appears only post-First-Era-Complete. Same visual treatment as Dyson wattage readout — a number, not a bar with unclear max (Insight has no ceiling).
- **Node cards (CIVILISATIONAL nodes only):** existing "Unlocks:" line gains a paired "Insight required:" line. Below threshold = locked exactly like any other unmet prerequisite, greyed per existing Tree Visibility rules.
- **Arc view (research-arcs-gdd.md UI section):** add one line per arc — "Insight generated: [source list]." Read-only, no new interaction, consistent with arc view's existing "does not add mechanics" principle.

---

## DESIGN NOTES FOR AI CODING TOOLS

- **Data model:** single global counter, `insightPoints: number`. No per-planet or per-colony Insight — it's civilisational, one pool.
- **Generation events:** each passive source registers a `insightPerYear` contribution; sum all active contributions each simulated year. Each event source (IDENTITY completion, arc CE, transfer link) fires a one-time `addInsight(amount)` call at the moment the existing CE/completion event already fires — no new trigger plumbing, hook into events that already exist.
- **Spend/gate check:** identical pattern to existing milestone-prerequisite checks (e.g. `dysonPercent >= 80`). Add `insightPoints >= threshold` as one more AND condition in the same unlock-check function. Not a deduction on start — Insight is never spent down, only gates. (Open question below: confirm this non-consuming design before implementation — see OPEN QUESTIONS.)
- **Distributed Simulation Clusters multiplier:** stored as a flat multiplier applied to the summed passive rate, e.g. `totalInsightPerYear * multiplier`. Stack additively if more multiplier nodes are added later — same rule as Architect branch time-reduction stacking, for consistency.
- **Activation flag:** single boolean `insightSystemActive`, set true at First Era Complete. All Insight UI and generation logic checks this flag first. Before it's true, none of this code path runs — cheap to gate, avoids any early-game performance or UI cost.
- **Field reveal state:** each field is a small container object — `{ id, name, nodeIds: [] }`. Reveal state lives on the *node*, not the field: `{ nodeId, revealed: boolean, revealTrigger }`. On a node's trigger condition becoming true, set `revealed = true` and fire its CE ("New field identified: [name]" for a field's first node, "[Field]: new avenue identified" for any later node in an already-revealed field — same event pipeline, no new notification type). Node tree rendering: a Civilisational node only renders (in any state, including locked/greyed) if its own `revealed` flag is true. This supports the Civilisational Computation split (one field, staged node reveals) without needing per-field special-casing.
- **Frontier Physics arc CE content:** deliberately open-ended per design note above. Do not pre-generate specific "discoveries" — this is a content bucket for whatever writing time allows late in development, same treatment as Solar Gravitational Lens's open-ended findings.

---

## OPEN QUESTIONS / TBD BALANCING

- Exact passive rates per source (Dyson %, per-station, per-colony-slot) — needs a balancing pass once First Era Complete pacing (yr 400-700 window) is tuned.
- Exact Insight lump sizes for IDENTITY completions vs closed-arc conclusions vs open-arc findings — relative sizes matter more than absolute numbers at this stage (conclusion > identity > finding, roughly 4:2:1).
- **Consuming vs non-consuming:** current design treats Insight purely as a gate (never spent down) — the counter keeps climbing forever and nodes check a threshold. Alternative: Insight is *deducted* on unlock, like a real currency. Non-consuming is simpler to implement and avoids "wasted" Insight anxiety; consuming creates real opportunity-cost choices between Civilisational nodes. Recommend non-consuming for V1 of this system — matches the "never blocking, always additive" spirit used everywhere else in the Research Hub — but flagging the alternative since it changes the data model.
- Designed Human Speciation population threshold — needs a number once Mars/Venus colony population pacing is finalised elsewhere.
- Second capstone tier (star-lifting, black hole energy harvesting) — intentionally left undesigned here. Flagging the connective tissue exists; full node specs are a separate pass.
- Distributed Simulation Clusters multiplier — exact cap number (guardrail says modest, +30-50% range proposed, needs playtesting once the system is buildable).
- Field reveal CE copy — "New field identified: [name]" is a placeholder line, not final narrator voice. Needs a pass matching the accumulated-civilisation-record register from main-gdd.md's VOICE section once written for real.
- Whether Frontier Physics needs a second, later field-within-a-field reveal (i.e., the field is known, but does the arc itself get any staged reveal for its findings) — current design says no, findings are simply generated as the arc runs. Flagging in case playtesting shows the field-reveal-to-first-finding gap needs pacing help.
- **Human Adaptation is deliberately a one-node field for now.** It could eventually host siblings alongside Designed Human Speciation — cybernetic augmentation, longevity, neural modification — same shape as Civilisational Computation's two nodes. Not designing those now; symmetry between fields isn't a reason to add scope on its own. Revisit only if there's an actual design reason to expand the field, not just to match the others.
- Dyson 90% as the Distributed Simulation Clusters reveal trigger is a first guess — needs checking against actual playtested pacing between 80% (Programmable Matter's unlock) and 100% (its own unlock) once those numbers exist.
