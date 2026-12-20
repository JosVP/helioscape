# Plan 04 handoff — 2026-11-22

Read this handoff **plus source**, not previous chat transcripts. Prior scope:
[03-handoff.md](03-handoff.md), [programme cutover](README.md#dependencies-and-delivery).
The original work completed independent economy preparation; annual funded runtime and equivalence
follow-ups are recorded below and in the current Plan04 status. No commit created.

## Current acceptance status — 2026-12-17

Approved Plan04 economy behavior is active through the annual root: population-based production,
whole-unit demand, retained reserves, shared proportional imports, first-year support offsets and
atomic Mercury debits. Canonical inputs and results are rechecked before commit; annual imports run
before Dyson funding, and stepped/hydrated processing matches catch-up for covered state. Full tests
passed **529 files / 4,260 tests** and the production build passed. D6 Terminator production and D9
outpost content remain deferred. Zero-star founding follows the standard reach/site/funding rules;
shared imports and the D2 resident-shortage rule apply.

## Whole-unit snapshot follow-up — 2026-12-14

- `getPlanetEconomy()` now rounds each planet/resource's aggregate annual demand up once, after summing
  settlement demand; reserve capacity floors the configured ratio of that whole-unit demand.
- Focused snapshot, dimension-stress and boundary-stress validation: **3 files / 38 tests passed**.
- This changes only the prepared read kernel. Annual reserve settlement, live funding, and the coordinated
  exact-state/save cutover remain inactive.

## Approved cloud production — 2026-12-15

Annual settlement and the read-only economy snapshot share `getCloudSettlementProduction()`.
Existing cloud settlements use fixed 3/3/0 traits, authored population thresholds/modifiers, one
Agriculture or City role, and persisted fractional output. Cloud founding/funding/descent remain
separate Plan07 work. Focused annual/snapshot validation passed **3 files / 35 tests**; full suite
passed **479 files / 3,964 tests** and production build passed.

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
- **No new approvals.** D1–D10 remain routed through [decision index](../../DECISIONS.md).
  Existing-cloud output uses approved fixed 3/3/0 traits and population tiers; zero matching stars yield
  zero output. Cloud founding/funding/descent remain separate runtime gates. D3 secondary potential
  and D4 capacity-shrink retention are implemented; D6 Terminator production and D9 outpost content
  remain deferred.
  settlement. Zero Minerals is zero, never a one-star factor. Zero-Habitability
  tier remains Plan03's separate gate. D6 Terminator production and D9 outpost content still unapproved.
  Supplied potential/import-rate test inputs do not approve live policies or authorize special sites.
- Above-capacity **display** stock is valid; interval **settlement** retains existing stock above capacity,
  draws it for deficits/costs, and stores no new surplus until headroom opens. Live annual priority,
  payments and conversions are owned by Plan05; the prepared interval query itself never debits Mercury.
- Old opaque output/discounts/threshold events have been removed from active consumers, tuning and
  region data. Funded annual imports and natural growth are active through the root settlement commit.
  The current remaining gameplay gate is listed in [TODO](../../TODO.md).
- **Known failing specs: none.** Main final verification: 22 focused suites / 353 tests; full
  **307 suites / 2,560 tests**, production build passed, diagnostics and scoped hygiene clean. All 43 new
  files <=200 lines. Browser interaction/screenshots unavailable; no external harness used.
- Review fixed absorbed tiny costs, recoverable/genuine underflow, arithmetic failures hidden by gates
  and contradictory result surplus/coverage. Inherited loader EOF whitespace issue remains tracked in TODO,
  outside Plan04's unchanged loader; no compile/test defect.

## Remaining scope boundary

D6 Terminator production and D9 outpost content are not part of Plan04 acceptance. Do not infer either
from current resident totals or annual funding. Zero-star output and funding use the shared policies
recorded in [the economy decision](../../decisions/colonization-economy.md).