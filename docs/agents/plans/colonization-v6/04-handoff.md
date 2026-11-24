# Plan 04 handoff — 2026-11-22

Read this handoff **plus source**, not previous chat transcripts. Prior scope:
[03-handoff.md](03-handoff.md), [programme cutover](README.md#5-small-implementation-plans-and-dependencies).
Independent economy preparation implemented; **no active v6 runtime/save replacement**. No commit created.

## Files changed

43 new TypeScript files; earlier Plan01–03 work preserved:

- [Production model](../../../../src/app/core/models/colonization-production.model.ts),
  [query guards](../../../../src/app/core/models/colonization-production.validation.ts),
  [result guards](../../../../src/app/core/models/colonization-production-result.validation.ts);
  [consumption model](../../../../src/app/core/models/colonization-consumption.model.ts),
  [query guards](../../../../src/app/core/models/colonization-consumption.validation.ts),
  [result guards](../../../../src/app/core/models/colonization-consumption-result.validation.ts).
- [Reserve model](../../../../src/app/core/models/colonization-reserves.model.ts),
  [query guards](../../../../src/app/core/models/colonization-reserves.validation.ts),
  [result guards](../../../../src/app/core/models/colonization-reserves-result.validation.ts);
  [planet query](../../../../src/app/core/models/colonization-economy-query.model.ts),
  [query guards](../../../../src/app/core/models/colonization-economy-query.validation.ts),
  [coherence helpers](../../../../src/app/core/models/colonization-economy-query-helpers.ts),
  [derived result guards](../../../../src/app/core/models/colonization-economy-query-result.validation.ts),
  [arithmetic helper](../../../../src/app/core/models/colonization-economy-arithmetic.ts).
- Kernels: [settlement production](../../../../src/app/core/systems/colonization/colonization-production.ts),
  [role production](../../../../src/app/core/systems/colonization/colonization-role-production.ts),
  [secondary cap](../../../../src/app/core/systems/colonization/colonization-secondary-production.ts),
  [consumption](../../../../src/app/core/systems/colonization/colonization-consumption.ts),
  [reserve settlement](../../../../src/app/core/systems/colonization/colonization-reserves.ts),
  [current snapshot](../../../../src/app/core/systems/colonization/colonization-economy-snapshot.ts),
  [stateless facade](../../../../src/app/core/systems/colonization-economy.service.ts).
- Co-located specs for kernels/facade/arithmetic and production/consumption/reserve/planet query guards;
  [combined result specs](../../../../src/app/core/models/colonization-production-consumption-results.validation.spec.ts),
  [snapshot gate specs](../../../../src/app/core/systems/colonization/colonization-economy-snapshot-gates.spec.ts),
  [range regressions](../../../../src/app/core/systems/colonization/colonization-economy-range-regressions.spec.ts),
  [review regressions](../../../../src/app/core/systems/colonization/colonization-economy-review-regressions.spec.ts),
  [reserve stress](../../../../src/app/core/systems/colonization/colonization-reserves-arithmetic-stress.spec.ts),
  [dimensions stress](../../../../src/app/core/systems/colonization/colonization-economy-dimensions-stress.spec.ts),
  [boundary stress](../../../../src/app/core/systems/colonization/colonization-economy-boundaries-stress.spec.ts).
  Shared [production fixtures](../../../../src/app/core/systems/colonization/colonization-production-consumption-test-fixtures.ts)
  and [economy fixtures](../../../../src/app/core/systems/colonization/colonization-economy-test-fixtures.ts).
- Updated [04 plan](04-economy-reserves.md), [programme index](README.md), [TODO](../../TODO.md),
  [core map](../../../code-map/core-state-and-data.md), [model map](../../../code-map/models-and-static-data.md)
  and this handoff. No active runtime, content JSON or existing schema file edited.

## Public APIs / signals / models

- `getSettlementProduction()`, `getRoleProduction()`, `getSecondaryRoleProduction()`,
  `applySecondaryPotentialCap()`, `FOCUS_RESOURCE`; strict role/settlement queries and ready/gated/rejected
  results. Primary assigned population only; matching resource/stars and supplied tuning, derived tier.
  `SecondaryRegionalPotential` supplies matching focus/full role tonnes/year; cap is
  `min(raw assigned output, full potential × 0.5)`, never a second 0.5 output multiplier.
- `getPopulationConsumption()`, `getSettlementConsumption()`, `getOutpostConsumption()`;
  population/settlement/outpost query/result contracts and explicit `OutpostImportRates`. Ordinary/cloud
  residents consume identically. Outpost Food/Components rates supplied separately; Minerals always zero.
- `settleResourceInterval()`; `ResourceIntervalQuery/Ready/Failure/Result`. Requires starting stock,
  annual production/consumption, elapsed years, explicit total `additionalCosts` and capacity ratio.
  Running deficit draws reserves then imports; end costs use surplus then remaining stock/imports;
  residual surplus fills storage, excess wastes. Returns signed net, ending stock, imports, waste and
  `localSupplyConsumedByCosts`. One call consumes that supply once; result is not a live budget token.
- `getPlanetEconomy()` and `ColonizationEconomyService.getPlanetEconomy(input)`; `PlanetEconomyQuery`,
  settlement row and result contracts. Caller supplies year, planet, complete current rows, tuning, one
  `reserveStock` and explicit outpost array. Immutable snapshot/copied stock/isolated imports returned;
  no implicit old-root conversion, cache, computed writable state or year processing.
- Arithmetic helpers `multiplyEconomyAmounts()`, `addEconomyAmounts()`, `subtractEconomyAmounts()`,
  `divideEconomyAmounts()`, `withEconomyArithmetic()`; dedicated overflow/precision result boundary.
  Normal IEEE rounding accepted; extreme products binary-scaled when recoverable. Complete operand
  absorption or unrepresentable positive-to-zero output rejects `arithmetic_precision`, not epsilon/ceil.
- Strict own enumerable data/array, identity/ownership/date/characteristic and derived surplus/coverage
  guards. Rejections precede provisional approvals for independently evaluable facts; no partial snapshot.
- **No new signals, mutations, timers, reserve ledger or economic command authorization.**

## Save schema / approvals / failures

- **Save schema unchanged; existing `PlanetEconomySnapshot` shape unchanged.** No persisted annual values,
  migrations, versions, legacy aliases or old-save defaults. Current snapshot never mutates supplied stock.
- **No new approvals.** D1–D10 remain unresolved in [programme gates](README.md#3-document-gaps-and-decision-gates).
  Plan04 specifically gates missing D3 regional-potential definition, D4 stock handling on capacity shrink,
  D10 zero-Fertility/cloud development. Zero Minerals is zero, never a one-star factor. Zero-Habitability
  tier remains Plan03's separate gate. D6 Terminator production and D9 outpost content still unapproved.
  Supplied potential/import-rate test inputs do not approve live policies or authorize special sites.
- Above-capacity **display** stock is valid; interval **settlement** gates D4 without retaining/destroying
  it implicitly. End-of-interval costs are this pure query's explicit convention—not approved live payment
  timing or multi-year economic equivalence. Actual annual priorities/payment/conversions belong to 05.
- Old opaque output/discounts/threshold events remain until all live consumers can switch atomically;
  no automatic imports or funded natural growth enabled. Deferred work stays solely in [TODO](../../TODO.md).
- **Known failing specs: none.** Main final verification: 22 focused suites / 353 tests; full
  **307 suites / 2,560 tests**, production build passed, diagnostics and scoped hygiene clean. All 43 new
  files <=200 lines. Browser interaction/screenshots unavailable; no external harness used.
- Review fixed absorbed tiny costs, recoverable/genuine underflow, arithmetic failures hidden by gates
  and contradictory result surplus/coverage. Inherited loader EOF whitespace issue remains tracked in TODO,
  outside Plan04's unchanged loader; no compile/test defect.

## Exact next plan / first files to inspect

**[05 — Mercury allocation, ordered annual work and atomic funding](05-mercury-allocation.md), start with
05A's narrow coordination/chronology seam.** D1/D2 remain hard gates for imports, scarcity and funding;
one slice per chat. Inspect this handoff, plan and [programme annual order](README.md#annual-integration-contract),
then [Mercury processing](../../../../src/app/core/systems/mercury-build.service.ts),
[overdrive](../../../../src/app/core/systems/mercury-upgrade.service.ts),
[Dyson](../../../../src/app/core/systems/dyson.service.ts),
[colonization owner](../../../../src/app/core/systems/colonization.service.ts),
[TerraformingService](../../../../src/app/core/systems/terraforming.service.ts),
[timeline helper](../../../../src/app/core/services/game-state/timeline-year-effect.ts),
[terraforming progression](../../../../src/app/core/systems/terraforming/terraforming-progression.service.ts),
[environment owner](../../../../src/app/core/systems/terraforming/terraforming-environment.service.ts),
[root facade](../../../../src/app/core/services/game-state/colonization-state.facade.ts),
[reserve kernel](../../../../src/app/core/systems/colonization/colonization-reserves.ts) and
[snapshot query](../../../../src/app/core/systems/colonization/colonization-economy-snapshot.ts).

Coordinate participating owners atomically; supplied historical Y must stamp deliveries/projects, and
real input-changing producers must preserve chronology. Same-year hydrate/reset is reconciliation, not
paid elapsed work. No guessed resource/throughput mapping, selector-only debits, duplicate effects or
claim that net×elapsed/end-cost unit tests establish real skipped-year funding equivalence.