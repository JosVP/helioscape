# Plan 03 handoff — 2026-11-22

Read this handoff **plus source**, not previous chat transcripts. Prior scope:
[01-handoff.md](01-handoff.md), [02-handoff.md](02-handoff.md). This chat implements **isolated
Slice 1/2 preparation**, not live Slice 3 or the coordinated v6 runtime/save cutover. No commit created.

## Files changed

25 new TypeScript files; earlier Plan01/02 work preserved:

- Models [tier](../../../../src/app/core/models/colonization-tier.model.ts),
  [natural growth](../../../../src/app/core/models/colonization-natural-growth.model.ts),
  [secondary focus](../../../../src/app/core/models/colonization-secondary-focus.model.ts);
  matching [tier guards](../../../../src/app/core/models/colonization-tier.validation.ts),
  [growth guards](../../../../src/app/core/models/colonization-natural-growth.validation.ts),
  [secondary guards](../../../../src/app/core/models/colonization-secondary-focus.validation.ts)
  and all three co-located validation specs.
- Kernels [tier](../../../../src/app/core/systems/colonization/colonization-tier.ts),
  [growth](../../../../src/app/core/systems/colonization/colonization-natural-growth.ts),
  [secondary focus](../../../../src/app/core/systems/colonization/colonization-secondary-focus.ts),
  [decimal threshold math](../../../../src/app/core/systems/colonization/colonization-population-math.ts)
  and all four co-located specs.
- Additional specs: [fractional capacity](../../../../src/app/core/systems/colonization/colonization-population-capacity.spec.ts),
  [allocation](../../../../src/app/core/systems/colonization/colonization-secondary-focus-allocation.spec.ts),
  [precision](../../../../src/app/core/systems/colonization/colonization-secondary-focus-precision.spec.ts),
  [rejection identity](../../../../src/app/core/systems/colonization/colonization-secondary-focus-rejection.spec.ts),
  [secondary stress](../../../../src/app/core/systems/colonization/colonization-secondary-focus-stress.spec.ts),
  [growth checkpoints](../../../../src/app/core/systems/colonization/colonization-natural-growth-checkpoint-stress.spec.ts).
- Shared test fixtures: [population](../../../../src/app/core/systems/colonization/colonization-population-test-fixtures.ts),
  [secondary focus](../../../../src/app/core/systems/colonization/colonization-secondary-focus-test-fixtures.ts).
- Updated [03 plan](03-population-focus.md), [programme index](README.md), [TODO](../../TODO.md),
  [core map](../../../code-map/core-state-and-data.md), [model map](../../../code-map/models-and-static-data.md)
  and this handoff. No content JSON or active runtime file changed in Plan03.

## Public APIs / signals / models

- `getOrdinarySoftCapacity()`, `getOrdinarySettlementTier()`, `getSettlementTier()`;
  `OrdinaryTierQuery`, `SettlementTierQuery`, `SettlementTierResult`, `PopulationPreparationGate`.
  Positive-star tiers use supplied 15/40/75% tuning and output modifiers, never investment count.
- `ceilPopulationThreshold()` multiplies original factors using each number's shortest-decimal
  `Number.toString()` semantics, then BigInt rational ceiling. No blanket epsilon or rounded
  intermediate capacity. Positive fractional capacity is valid; actual residents are safe integers.
- `getNaturalGrowthIncrement()`; `ColonyNaturalGrowthTuning`, `NaturalGrowthQuery` and proposal/result.
  One-year diminishing-return proposal from latest population, supplied base/ease/exponent/focus tuning
  and caller-composed `roleModifier`. No hard capacity cap, founding replay or authored growth default.
- `activateSecondaryFocus()`, `allocatePopulationIncrement()`, `getSecondaryFocusEligibility()`,
  `getSecondaryFocusPopulationView()`, `SECONDARY_FOCUS_POPULATION_RULES`; activation/increment queries,
  eligibility/mutation results and readonly population view. Complete records use Plan01's existing
  settlement guard; fixed `ceil(P/2)` fill then BigInt cumulative 2:1 carry. No secondary output penalty/cap.
- Strict unknown-input star/config/query guards accompany all three contracts. Rejected mutations retain
  the exact caller settlement reference without reading getters or freezing/mutating it; funded zero
  increment retains that record too. Funding confirmation is only a simulated precondition, **not a debit**.
- **No new signals, live commands, timers or independent population store.**

## Save schema / approvals / failures

- **Save schema unchanged.** Prepared JSON continuation validates allocation facts, not active
  serialization/hydration or paid-runtime replay. No versions, migrations, aliases or old-save defaults.
- **No new approvals.** D1–D10 remain unresolved in [programme gates](README.md#3-document-gaps-and-decision-gates).
  Plan03 specifically awaits D2 real growth/facility funding and reservations, D3 secondary regional
  potential, D7 landing/environment treatment, D10 zero-Habitability/cloud tiers and secondary permission.
  Base natural-growth tuning and City assignment adjustment must be explicitly authored/approved.
- Current prototype growth, investment tiers and all producers/consumers remain intact. Tier-event
  persistence and funded shared population integration are deferred solely in [TODO](../../TODO.md).
- **Known failing specs: none.** Main final verification: 15 focused suites / 320 tests; full
  **287 suites / 2,225 tests**; production build passed, editor diagnostics clean. All 25 new files
  satisfy 200-line limit; Plan03 patch hygiene clean. Browser interaction/screenshots unavailable.
- Inherited nonfunctional loader EOF blank-line diff warning remains documented in
  [02-handoff.md](02-handoff.md) and TODO; not a Plan03 compile/test defect.

## Exact next plan / first files to inspect

**[04 — population-based production and reserve kernel](04-economy-reserves.md): isolated preparation
first.** Read [programme cutover](README.md#5-small-implementation-plans-and-dependencies),
[economy contracts](../../../../src/app/core/models/colonization-economy.model.ts),
[economy tuning contracts](../../../../src/app/core/models/colonization-economy-tuning.model.ts),
[authored tuning](../../../../public/data/colonization/economy.json),
[secondary population view](../../../../src/app/core/systems/colonization/colonization-secondary-focus.ts),
[tier kernel](../../../../src/app/core/systems/colonization/colonization-tier.ts),
[characteristic resolver](../../../../src/app/core/systems/colonization/colonization-characteristics.ts),
[current output](../../../../src/app/core/systems/colonization/colonization-output.ts),
[simulation transitions](../../../../src/app/core/systems/colonization/colonization-simulation-transitions.ts)
and [prepared catalog](../../../../src/app/core/services/data/colonization-contract.catalog.ts).

Build positive-star production/consumption and valid reserve interval contracts without activating
unpaid imports or removing old live output consumers prematurely. D3 secondary potential, D4 shrinking
reserve capacity and D10 zero-Fertility output remain gated; do not invent those rules, clamp zero to one
star or apply another 0.5 penalty to secondary assigned residents. Production interval uses pre-arrival
population; current snapshot is derived. Funding/ordered annual economic equivalence belongs to 05/05A.