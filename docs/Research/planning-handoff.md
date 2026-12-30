# Research Redesign — Planning Handoff

Updated 29 December 2026. Design discussion is approved. The
[staged implementation plans](../agents/plans/research-redesign/README.md) are ready for review;
this handoff remains the design and source context. No gameplay, assets, public APIs, signals,
models or save schema changed in the planning pass. Establish a fresh validation baseline
before coding; this plan makes no claim about current test results.

## Read first

1. [AGENTS.md](../../AGENTS.md), [code-map index](../CODE_MAP.md) and relevant domain maps.
2. [Reconciled research proposal](research-tree-and-gameplay-proposal.md): owns catalogue,
   prerequisites, initial effects, constellation direction and remaining design questions.
3. [Additional Gameplay Changes](additional-changes.md): owns fusion dispatch, shipment icons
   and recurring supply presentation. No second import economy.
4. [Decision index](../agents/DECISIONS.md) and [TODO](../agents/TODO.md): exact record routing
   and unfinished work. Older research GDDs/brainstorming are context, not current conflicting rules.
5. [Infrastructure health](../GDD/economy-logistics.md#infrastructure-health): read the latest
   timed-work/cutover/price paragraphs, not superseded instant-work or shared-research paragraphs.

## First source entry points

### Catalogue, gates and presentation

- [Research tracks](../../public/data/research-tracks.json),
  [layout](../../public/data/research-layout.json), [arcs](../../public/data/research-arcs.json).
- [ResearchService](../../src/app/core/systems/research.service.ts),
  [unlock rules](../../src/app/core/systems/tech-unlock.rules.ts),
  [effect dispatch](../../src/app/core/systems/tech-effect.service.ts).
- [Research node model](../../src/app/core/models/research-track.model.ts) and
  [slot selectors](../../src/app/core/services/game-state/research-state.selectors.ts).
- [Research domain map](../code-map/research-and-culture.md): map/presenter/fork/slot UI routing.

### Applied production and protection

- [Overdrive purchase](../../src/app/core/systems/mercury-overdrive-purchase.ts),
  [state facade](../../src/app/core/services/game-state/mercury-overdrive-state.facade.ts),
  [upgrade data](../../public/data/mercury-upgrades.json).
- [Natural growth](../../src/app/core/systems/colonization/colonization-natural-growth.ts),
  [growth inputs](../../src/app/core/systems/colonization/colonization-annual-growth-input.ts),
  [current-growth display](../../src/app/core/systems/colonization/colonization-current-growth.ts).
- [Colony production](../../src/app/core/systems/colonization/colonization-production.ts),
  [Mercury build service](../../src/app/core/systems/mercury-build.service.ts),
  [placement](../../src/app/core/systems/mercury-placement.service.ts).
- [DysonService](../../src/app/core/systems/dyson.service.ts): current annual basic-tier panel
  destruction is not the approved shared scheduled damage/repair simulation.

### Dispatch, imports and shipment icons

- [Settler controls](../../src/app/features/planet-panel/colonization/settler-transport.component.html),
  [transport facade](../../src/app/core/services/game-state/settler-transport-state.facade.ts),
  [transport reducer](../../src/app/core/services/game-state/settler-transport.reducer.ts).
- [Cloud transaction](../../src/app/core/services/game-state/cloud-settlement-state.transaction.ts),
  [component arrivals](../../src/app/core/systems/mercury-build-year-processor.service.ts).
- [Annual economy](../../src/app/core/systems/colonization/colonization-annual-economy.ts),
  [shipment scheduler](../../src/app/core/systems/orrery-shipment-scheduler.ts),
  [orrery domain map](../code-map/orrery-and-planet-panel.md).

## Planning requirements

Produce small file-by-file milestones with dependency order, source/data/model ownership,
tests, validation commands and explicit design blockers. Do not write implementation yet.

- Separate catalogue/map work, applied effects, shared CME simulation, dispatch/ship visuals
  and future mega-projects. A node promising a project is not evidence that project exists.
- Audit every renamed/removed tech reference: reactor palette, outpost gates, milestones,
  culture events, arcs, forks, saved completion state and tests. Preserve current-schema saves
  directly; no versions, legacy aliases, migrations or old-save fallback defaults.
- Model Active Radiation Shielding as mandatory Fusion Science/First Era Complete plus either
  hardening completion. Do not turn the alternative subset into OR across every prerequisite.
- Preserve one research slot across root state, UI, slot selection and collaborative nodes.
  Planet achievements/findings never occupy it; ordinary terraforming remains independently usable.
- Keep whole resource debits, quote/purchase equality, per-payment aggregate rounding,
  fractional production/growth carry and existing capacity/reservation rules.
- Expose the missing overdrive research gate coherently; after research, Tier 1 has no old 25%
  wait. Preserve per-building tiers and the Tier 2 milestone, not a base-wide free upgrade.
- Treat two hardening durations as unresolved; preserve paid independent maintenance capacity
  and progressive benefits. No instant universal armour or essential planetary failures.
- Fusion confirmation must launch only a funded eligible flight. Cloud readiness triggers an
  exactly-once automatic departure, including catch-up/load; invalid departures remain visibly pending.
- Supply dots represent funded annual imports without changing payments, reserves or consumption.
  Five-year route schedules, at least one-year Mars/Venus offset, actual settler flights and cargo
  icons must remain distinct. Define anchoring/transit/mixed-cargo display before implementation.
- Constellation clusters show real cross-group dependencies. No filler nodes, fake gates or
  numerical knowledge-transfer bonuses for visual symmetry.
- Use existing tasks/simple visible validation, and built-in browser checks if available.
  Do not add an external browser harness or report historical test counts as current evidence.

## Remaining scope boundaries

Molecular Fabrication's material scope is resolved by the 30 December approval: every Mercury-resource
payment is 10% cheaper, including protection; 100 + 20 costs 108. Ordinary Mining receives the same
5% output improvement as City production. No eligibility list remains.

Hardening durations, shipment art/transit/aggregation and
new project budgets are not settled. He-3 extraction, lens, stellar engine, seed ships and resort
need separate project scope before their research payoff can be implemented honestly. Composer
alternatives remain a later refinement; the base palette must already solve required phases.

Tension discussion is design guidance, not approval for additional features: favour readable
material/queue opportunity costs and visible consequences. No famine, new upkeep, compulsory
deadlines, extra damage systems or new currencies to manufacture tension.

Implementation backlog stays in [TODO](../agents/TODO.md), not in a second checklist here.