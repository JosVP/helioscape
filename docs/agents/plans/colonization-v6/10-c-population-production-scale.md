# 10-C — shared population capacity and production reconciliation

## Goal and dependencies

Prepared implementation complete on 2026-12-11; [source handoff](10-c-handoff.md).
128 focused suites / 1,722 tests, full 393 suites / 3,385 tests and production build pass.
Zero-star area treatment remains explicitly gated; no live runtime or save-schema cutover.

Make prepared ordinary tier, growth, production, secondary cap, economy and Highly Developed reads
consume one area-adjusted capacity contract. Execute **10-A → 10-B → 10-C → 10-D → 10-E → 11**;
require A/B source and executor-created handoffs. Do not activate coordinated runtime or paid actions.

Read [Plans03](03-population-focus.md), [04](04-economy-reserves.md), [09](09-milestones-culture.md),
[Plan10 handoff](10-handoff.md), [population decisions](../../decisions/colonization-economy.md),
[Addendum2](../../../GDD/Helioscape%20-%20Colonization%20GDD%20-%20Addendum%202%20-%20Region%20Size%20%28Revised%29.md),
[TODO](../../TODO.md) and [open questions](../../OPEN-QUESTIONS.md). Latest approvals override stale
prepared comments: D3 is approved; secondary potential is not final authored caller policy.

## Architecture and contract decisions

- Habitability determines capacity for **every** ordinary focus: baseline × Habitability × size
  multiplier. Fertility/Minerals determine matching-role productivity; City retains existing rules.
- `getOrdinarySoftCapacity(stars, tuning)` currently returns stars × baseline. Replace the exact
  prepared contract with required size facts; no optional multiplier parameter/default `1` overload.
- Use one shared capacity resolution carrying capacity plus the original positive calculation
  factors needed for exact thresholds. Extend shortest-decimal BigInt ceiling to include area once;
  never round capacity first, add an epsilon or ceil each factor independently.
- Approved D3: full role potential = shared capacity × base role rate × matching-star modifier ×
  current tier modifier. Secondary output = `min(assigned-role output, 0.5 * full potential)`.
  Current supplied `SecondaryRegionalPotential.fullRoleProductionPerYear` is a preparation seam,
  not a final authored balance source. Derive potential internally; remove that input from ordinary
  settlement/economy queries. Keep the low-level dimensioned cap helper for isolated arithmetic tests.
- Size never directly multiplies per-resident output, growth costs, founding price, consumption
  rates or reach. Primary output may change indirectly when its population-derived tier changes.
- No new state signals/effects; pure queries consume caller facts. No root mutation, funded receipt,
  imports, chronology coordinator, save schema or runtime activation. All code/spec files ≤200 lines.

## Milestone C1 — shared capacity and exact tier contracts

- [x] Update [tier model](../../../../src/app/core/models/colonization-tier.model.ts),
  [tier validator](../../../../src/app/core/models/colonization-tier.validation.ts),
  [tier kernel](../../../../src/app/core/systems/colonization/colonization-tier.ts) and
  [population math](../../../../src/app/core/systems/colonization/colonization-population-math.ts).
  Required `regionSize` read includes identity/unavailable status, not a freely supplied bare multiplier.
- [x] Proposed new **src/app/core/systems/colonization/colonization-population-capacity.ts** and
  matching proposed spec own `resolveOrdinaryPopulationCapacity()` and exact-factor capacity reads.
  Existing tier helper may delegate; avoid independently implemented capacity formulas.
- [x] Replace query shapes/fixtures directly, including required explicit unavailable dependencies
  where authority truly is absent. Malformed data rejects before availability gates; unsupported
  special environments do not borrow ordinary capacity. No legacy aliases/old optional query escape.
- [x] D10 sealed 250,000 is approved but not implemented in the starting positive-star kernel.
  A's narrow proposal is to keep it unchanged by area pending clarification. If authorized for this
  executor, use explicit JSON exceptional tuning and thresholds 37,500/100,000/187,500, not zero-star
  multiplication. Otherwise return a specific zero-star-size-policy gate only for that edge.
  No claim that keeping/scaling it is newly approved; positive-star work must not stall.
- [x] Extend existing [tier specs](../../../../src/app/core/systems/colonization/colonization-tier.spec.ts),
  [capacity specs](../../../../src/app/core/systems/colonization/colonization-population-capacity.spec.ts),
  [math specs](../../../../src/app/core/systems/colonization/colonization-population-math.spec.ts) and
  [tier guard specs](../../../../src/app/core/models/colonization-tier.validation.spec.ts).

## Milestone C2 — growth and approved secondary potential

- [x] Update [growth query](../../../../src/app/core/models/colonization-natural-growth.model.ts),
  [growth guard](../../../../src/app/core/models/colonization-natural-growth.validation.ts) and
  [growth kernel](../../../../src/app/core/systems/colonization/colonization-natural-growth.ts) to reuse
  shared capacity for pressure. Remove stale City/role birth bonuses from the prepared contract;
  use approved focus-neutral 0.005 base and `(0.65 + 0.10 * stars)/(1 + sqrt(population/capacity))`
  through explicit tuning. Preserve fractional proposal precision; no birth fee/funding gate or hard cap.
- [x] Update [production model](../../../../src/app/core/models/colonization-production.model.ts),
  [production guards](../../../../src/app/core/models/colonization-production.validation.ts),
  [settlement production](../../../../src/app/core/systems/colonization/colonization-production.ts) and
  [secondary production](../../../../src/app/core/systems/colonization/colonization-secondary-production.ts).
  Proposed new **src/app/core/systems/colonization/colonization-regional-role-potential.ts** and
  matching proposed spec derive D3 potential from the shared capacity/tier and matching role.
- [x] Reuse [role production](../../../../src/app/core/systems/colonization/colonization-role-production.ts)
  and existing guarded economy arithmetic. Zero matching stars produce zero under approved D10;
  no one-star fallback/focus change. Underwater stays single-focus and cannot mine; cloud/Terminator
  fixed capacity/development rules remain separate and unchanged by area.
- [x] Preserve [secondary allocation](../../../../src/app/core/systems/colonization/colonization-secondary-focus.ts)
  activation-time target/2:1 remainder, residents and history. Area/tier changes never reassign workers.
- [x] Extend existing growth kernel/validation specs and
  [production](../../../../src/app/core/systems/colonization/colonization-production.spec.ts),
  [secondary production](../../../../src/app/core/systems/colonization/colonization-secondary-production.spec.ts),
  [role production](../../../../src/app/core/systems/colonization/colonization-role-production.spec.ts) and
  [production validation](../../../../src/app/core/models/colonization-production.validation.spec.ts) specs.

## Milestone C3 — all consumer and annual-contract audit

- [x] Update [economy query model](../../../../src/app/core/models/colonization-economy-query.model.ts),
  [query guards](../../../../src/app/core/models/colonization-economy-query.validation.ts),
  [snapshot](../../../../src/app/core/systems/colonization/colonization-economy-snapshot.ts) and
  [Highly Developed proposals](../../../../src/app/core/systems/colonization/colonization-highly-developed.ts).
  Each ordinary row forwards matching size identity; observations use the same scaled threshold.
- [x] Audit ALL callers/imports of capacity/tier/growth/production/potential and annual row builders,
  including milestone economy queries, UI preparation and production/result validators. Search source,
  not just listed files; record changed callers and unchanged live prototype owners in handoff.
- [x] Inspect annual contracts including [reserve interval model](../../../../src/app/core/models/colonization-reserves.model.ts),
  [simulation](../../../../src/app/core/systems/colonization/colonization-simulation.ts) and
  [year processor](../../../../src/app/core/systems/colonization/colonization-year-processor.ts).
  No funded annual economy query exists in current source. Any later introduced funded query must
  carry identical size/capacity row facts; record that future contract intention, do not fabricate an
  existing file or add an unused funded scaffold. Leave live prototype arithmetic unchanged here.
- [x] Update [population fixtures](../../../../src/app/core/systems/colonization/colonization-population-test-fixtures.ts),
  [production fixtures](../../../../src/app/core/systems/colonization/colonization-production-consumption-test-fixtures.ts),
  [economy fixtures](../../../../src/app/core/systems/colonization/colonization-economy-test-fixtures.ts) and
  [UI preparation fixtures](../../../../src/app/features/planet-panel/colonization/colonization-preparation.spec-helpers.ts)
  directly. Reconcile tests that previously injected arbitrary authored potential.
- [x] Extend existing economy snapshot/service/query/result, Highly Developed and milestone specs.
  Preserve interval versus closing-boundary facts: arrivals/births affect forecasts now, not prior
  output/need. Fractional production/growth carry belongs to eventual exact runtime integration;
  do not discard proposal fractions or add persisted remainders in this preparation plan.

## Acceptance, blockers and non-goals

- [x] Below/exact/above all scaled thresholds, fractional factors/unsafe range, all ordinary focuses,
  poor Habitability with strong Fertility, growth beyond capacity and current/forecast trait changes.
- [x] Equal population/stars/tier means equal per-resident primary output regardless of size.
  Secondary cap changes only through D3 shared capacity; test binding/nonbinding/zero roles once.
- [x] Economy/UI/Highly Developed agree; missing/foreign/incomplete size facts cannot award a tier
  or event. Existing occurrence history remains permanent; this plan only prepares proposals.
- [x] Focused/full Vitest and separate `npm run build` pass when executor changes source.
  No final maps, chronology prerequisite, renderer, broad a11y, paid action or save migration.

## Durable handoff

Executor creates **docs/agents/plans/colonization-v6/10-c-handoff.md**: exact changed APIs/validators,
all-caller/annual audit, D3 derivation, precision/fraction contract, zero-star edge, tests/failures,
approvals and **no persisted size facts/save changes/live cutover**. Update smallest core/model maps
and unfinished TODO for actual work, retaining funding/geography blockers. Next fresh chat reads
handoff plus [10-D](10-d-region-scale-ui.md), preparation model/guard and actual prepared-detail component.