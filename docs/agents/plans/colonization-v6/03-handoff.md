# Plan 03 handoff — 2026-11-22

Read this handoff **plus source**, not previous chat transcripts. Prior scope:
[01-handoff.md](01-handoff.md), [02-handoff.md](02-handoff.md). The original work implemented isolated
Slice 1/2 preparation; the funded annual continuation below records subsequent runtime activation. No commit created.

## Current acceptance status — 2026-12-17

Approved Plan03 population behavior is complete across annual growth, funded arrivals, secondary
allocation, tier readers, debug overrides, milestone history and exact save/hydration. Full tests
passed **529 files / 4,260 tests** and the production build passed. Zero-star capacity and tier rules
are implemented. Ordinary zero-star founding uses standard reach/site/funding rules; shared imports
and the D2 resident-shortage rule apply. The approved growth curve and the intended role of allocated
settlers are confirmed in [the economy decision record](../../decisions/colonization-economy.md).

## Funded annual continuation — 2026-12-15

Natural-growth proposals, funded development and target-bearing arrivals now share the allocation
kernel; eligible ordinary secondary-focus activation uses a root-revalidated quote. Debug population
overrides preserve the activation baseline. Annual state now passes full serialized-state equivalence
for stepped years with reset/hydrate after each year versus coalesced catch-up, including persisted
secondary population allocation; save timestamp metadata is normalized. Ordinary panel/debug tier
consumers use shared v6 thresholds, the panel growth quote uses the annual kernel, and the obsolete
Venus Established descent floor is removed under partial D7. Later work completed the broader exact
state/save cutover; see the current acceptance status above.

## Live tier adapter boundary coverage — 2026-12-16

Added [runtime integration coverage](../../../../src/app/features/planet-panel/colonization/colonization-current-tier-runtime.integration.spec.ts)
for exact tier transitions across Mars surface and Venus surface, coastal and Europa-path underwater
projections, every legal primary focus, and the 0.7/1/1.5 mock region-size multipliers. Each tier is
checked below, at and above its population threshold. Combined focused validation also exercises the
shared threshold through debug controls and panel detail/hydration: **4 files / 18 tests passed**.
This closes the adapter's projection/focus/size boundary cross-product and local consumer contracts;
later annual integration closed skipped-year and cross-system equivalence for approved runtime paths.

## Live Highly Developed persistence — 2026-12-15

The annual root now commits each ordinary settlement's first Highly Developed year to its planet's
exact `milestoneHistory.highlyDevelopedSettlementYears` map and enqueues the stable authored
occurrence in the same mutation boundary. Two settlements sharing a template retain separate
occurrence IDs. Hydration preserves both facts and pending events; removing a pending event cannot
cause an achievement replay. The existing culture queue/history remains the display and resolution
contract; the milestone map is the durable achievement fact.

- Exact save shape and all state fixtures require the new map; no compatibility fallback or migration.
- Focused persistence/occurrence validation passed **10 suites / 103 tests**; annual equivalence
  passed **2 tests**, including exact serialized-state comparison; production build passed.
- Full suite: **464/465 files passed; 3,845/3,846 tests passed**. Sole failure remains the unrelated
  `terraforming-debug-timing-events.spec.ts` weighted-event expectation.
- Current files: [milestone model](../../../../src/app/core/models/colonization-milestone.model.ts),
  [validation](../../../../src/app/core/models/colonization-milestone.validation.ts),
  [commit adapter](../../../../src/app/core/systems/colonization/colonization-highly-developed-commit.ts),
  [root facade](../../../../src/app/core/services/game-state/colonization-state.facade.ts), and
  [live integration spec](../../../../src/app/core/services/game-state/colonization-highly-developed-live.integration.spec.ts).

## Population allocation follow-up — 2026-12-14

- Paid ordinary development commitments now route completed resident increments through
  `allocatePopulationIncrement()`; unsupported/missing targets remain pending rather than being
  silently retired. This does not add another debit.
- Focused implementation and full-suite validation passed: **440 files / 3,750 tests**; production build
  passed.
- Coordinated tier/state/save/UI cutover was completed in later work. Venus milestone activation uses
  completed Europa impact and operational mirrors under Plan09. Funded ordinary growth, secondary-focus
  activation and Mars/Highly Developed annual history run through root-owned commits.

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
  and this handoff. Later funded runtime changes are documented above; this original file list describes
  the isolated preparation slice.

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
- Prepared population kernels add no separate signal, timer or population store. Later funded command
  adapters and annual root commits use the existing state facade.

## Save schema / approvals / failures

- Exact saved state now carries population allocation and milestone history through current root
  commits; reset/hydrate and stepped/catch-up equivalence are covered for current annual owners.
  No versions, migrations, aliases or old-save defaults.
- Approved Plan03 population, funding and persistence paths are active. Venus cloud tiers and the
  fixed 3-star, hard-cap growth curve use approved values; clouds remain single-focus aloft.
- Zero-Habitability capacity is fixed at 250,000 with normal thresholds. Ordinary founding follows
  standard reach/site/funding rules; shared imports cover shortfalls where funded, and the D2 shortage
  rule preserves residents and reports unmet demand.
- Historical initial verification: 15 focused suites / 320 tests; full
  **287 suites / 2,225 tests**; production build passed, editor diagnostics clean. All 25 new files
  satisfy 200-line limit; Plan03 patch hygiene clean. Browser interaction/screenshots unavailable.
- Latest focused annual equivalence: **2 tests passed** with complete serialized-state comparison.
  An earlier full run had one unrelated weighted-event failure in
  `terraforming-debug-timing-events.spec.ts`; the current full run is recorded above.
- Inherited nonfunctional loader EOF blank-line diff warning remains documented in
  [02-handoff.md](02-handoff.md) and TODO; not a Plan03 compile/test defect.

## Resolved gameplay clarification

No separate zero-star founding or mortality rule is needed. The fixed capacity, thresholds, zero output,
shared import policy and D2 shortage behavior are recorded in the economy decision. The current natural-
growth curve remains intentional; percentage growth slows with population while absolute annual
additions may rise.