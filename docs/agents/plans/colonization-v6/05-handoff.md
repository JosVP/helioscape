# Plan 05 handoff — Mercury 05A prerequisite — 2026-11-22

Read this handoff **plus source**, not previous chat transcripts. Prior preparation:
[04-handoff.md](04-handoff.md). **First live chronology-repair slice only; full 05A remains incomplete.**
No coordinator activation, imported charges or v6 runtime/schema cutover. No commit created.

## Files changed

- New [year processor](../../../../src/app/core/systems/mercury-build-year-processor.service.ts) and
  [Mercury timeline driver](../../../../src/app/core/systems/mercury-build-timeline.ts).
- Updated [build owner](../../../../src/app/core/systems/mercury-build.service.ts): timed logic extracted,
  commands retained; [root status delegation](../../../../src/app/core/services/game-state.service.ts#L445)
  accepts an explicit commissioning year with unchanged two-argument behavior/adjacent-slot unlocks.
- New [driver specs](../../../../src/app/core/systems/mercury-build-timeline.spec.ts),
  [processor specs](../../../../src/app/core/systems/mercury-build-year-processor.service.spec.ts),
  [year integration](../../../../src/app/core/systems/mercury-build-year.integration.spec.ts),
  [cloud integration](../../../../src/app/core/systems/mercury-build-year-cloud.integration.spec.ts),
  [lifecycle integration](../../../../src/app/core/systems/mercury-build-year-lifecycle.integration.spec.ts),
  [revision stress](../../../../src/app/core/systems/mercury-build-year-revision-stress.spec.ts),
  [callback stress](../../../../src/app/core/systems/mercury-build-year-callback-stress.spec.ts),
  [observer regressions](../../../../src/app/core/systems/mercury-build-year-observer-regression.spec.ts)
  and [real-state fixtures](../../../../src/app/core/systems/mercury-build-year.spec-fixtures.ts).
- Updated [existing build fixture](../../../../src/app/core/systems/mercury-build.service.spec-helpers.ts)
  and [building specs](../../../../src/app/core/systems/mercury-build.service-buildings.spec.ts).
- Updated [05 plan](05-mercury-allocation.md), [index](README.md), [TODO](../../TODO.md),
  [Mercury map](../../../code-map/mercury.md), [core map](../../../code-map/core-state-and-data.md)
  and this handoff. Prior Plan01–04 work preserved.

## Public APIs / signals / models

- `MercuryBuildYearProcessorService.processYear(Y)` and `reconcileArrivals(Y)`; root-provided collaborator,
  no effect/timer or dependency on build owner. Existing `MercuryBuildService.processYear(Y)` delegates.
- `mercuryBuildTimelineEffect(StateTimeline, processYear, reconcileArrivals)`; injection-context effect
  with transient revision/cursor bookkeeping. Shared `timelineYearEffect()` remains unchanged.
- `GameStateService.updateBuildingStatus(id, status, commissionedYear?)`; supplied date flows through
  existing reducer. Default is current command year, not an old-save compatibility fallback.
- **No new signals, persisted models, gameplay state owner or resource policy.**

## Runtime semantics / schema / decisions / failures

- Annual Y order: arrivals due by Y, surface construction/commissioning/included miners, resource credit,
  one prepaid head advance/completion, retire completed head. Successor never advances that year.
  Delivery IDs/launch/arrival and cloud founding/growth-anchor dates use Y; root clock untouched.
- Initial observation and revision changes reconcile captured/load origin **before** retained ticks.
  No final-year pre-reconciliation exposing future arrivals to earlier work. Initial/same/older-year
  load/reset does no elapsed credit/fabrication. Normal zero-transit launch remains pending at end of Y,
  then delivers at Y+1 opening pass; loaded due-at-Y delivery reconciles at Y. Overdue loads stamp observed
  origin, not reconstructed historical founding dates.
- Facts apply and completed work retires before event/audio. Private execution guard blocks reentry;
  callback hydrate/reset stops stale snapshots/year work and skips old audio. Audio failure may escape,
  but retired completions cannot regrant. No transactional rollback guarantee added.
- **Save schema unchanged.** Existing fields round-trip corrected dates; no migration/version/alias/default.
- **No approvals resolved.** D1/D2 still block resource/throughput mapping, scarcity/priority and funding
  in 05B/05C. Remaining D3–D10 gates unchanged. Producer chronology repair itself needs no new gameplay approval.
- **Known failing specs: none.** Main verification: 19 focused suites / 115 tests; full **315 suites /
  2,609 tests**; production build passed; editor diagnostics/scoped whitespace clean. All new/extracted
  modules and touched Mercury specs <=200 lines. Root facade retains its inherited 790-line issue;
  existing date delegation replaced without line-count increase. No claim that global file-size debt is fixed.
- Browser interaction/screenshots unavailable; no external harness. Inherited loader EOF whitespace remains
  outside this unchanged source scope; Git line-ending conversion warnings are not test/build failures.

## Exact next slice / first files to inspect

**Continue [Plan 05A](05-mercury-allocation.md#05a--narrow-annual-coordination-seam), producer/input-boundary
closure first—not 05B/05C or Plan06.** Start with dated real research/transport completion and its tech-effect
mutations. Inspect [research owner](../../../../src/app/core/systems/research.service.ts),
[tech tree](../../../../src/app/core/systems/tech-tree.service.ts),
[tech effects](../../../../src/app/core/systems/tech-effect.service.ts),
[bio progression](../../../../src/app/core/systems/bio-phase/bio-phase-progression.service.ts),
[terraforming owner](../../../../src/app/core/systems/terraforming.service.ts),
[progression](../../../../src/app/core/systems/terraforming/terraforming-progression.service.ts),
[environment](../../../../src/app/core/systems/terraforming/terraforming-environment.service.ts),
[action deliveries](../../../../src/app/core/systems/terraforming/terraforming-action-transit.service.ts),
[colonization year processor](../../../../src/app/core/systems/colonization/colonization-year-processor.ts),
[timeline helper](../../../../src/app/core/services/game-state/timeline-year-effect.ts) and
[startup](../../../../src/app/core/systems/game-startup.service.ts).

Then inspect root processing/save and actual input-changing command/debug owners. Current research/bio/
terraforming paths still expose final-state inputs without complete dated history. Full 05A requires the
minimal exact persisted baseline/unconsumed changes, synchronous catch-up before input command validation,
and atomic removal of participating annual effects, including overdrive and relevant research/bio/unlock
owners. No partial coordinator or final-state history inference. Deferred work lives solely in TODO.

Mercury-only unit/coalesced tests use fixed external inputs; they do **not** prove global chronology,
constructor-order independence, real phase/transport boundary equivalence or funded economic determinism.