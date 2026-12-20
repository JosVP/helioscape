# Plan 05 handoff — Mercury 05A chronology — 2026-12-12

Read this handoff **plus source**, not previous chat transcripts. Prior preparation:
[04-handoff.md](04-handoff.md). **05A chronology is complete under the user-selected command-barrier
contract.** The original annual reserve/import/founding-support slice was partial; later 05B budget,
claim and Plan06 transport work is recorded in the continuation below. No commit created.

## Current acceptance status — 2026-12-17

Approved Plan05 chronology and funding paths are implemented, including proportional routine-import
sharing, alternating whole-unit ties, import-before-Dyson ordering, saved target protection, atomic
claims, annual actuals, replay rejection, paid queue controls and stepped/catch-up/hydration coverage.
Fractional Mercury extraction from overdrive carries across years in exact saves, with only whole
units credited to stock and annual actuals. Real annual integrations compare scarce imports, overdrive
and Dyson claims with normal and reversed system initialization; a separate case preserves prepaid
fabrication, which pauses Dyson while the queue is active. Plan07/08 own their cloud and Terminator
facility claims. Full tests passed **529 files / 4,260 tests**
and the production build passed. The annual order remains the approved provisional order. Zero-star
settlements use standard eligibility/funding and shared import/shortage rules; the existing D2 growth
curve remains intentional. These are not missing Plan05 funding code.

## Annual budget and claim continuation — 2026-12-15

Annual Mercury production, colony imports and Dyson material claims now run through the coordinated
owner and match stepped versus coalesced catch-up across reset/hydration. Funded target transport,
secondary activation and support receipts are active; Venus transition one-time claims now revalidate
capability, cost, path and duration at root. Direct development/cloud project creation fail closed,
and Terminator commissioning remains gated. The handoff below records the earlier chronology work;
current acceptance and open items live in [05](05-mercury-allocation.md) and [TODO](../../TODO.md).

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
- Added the hidden-month accrual helper and tests; updated the loop, root state, exact save schema,
  hydration/serialization, save flush and clock/save regressions. Real-time task callbacks advance a
  lone already-due month first so the callback receives its actual boundary year.
- Updated [05 plan](05-mercury-allocation.md), [index](README.md), [TODO](../../TODO.md),
  [Mercury map](../../../code-map/mercury.md), [core map](../../../code-map/core-state-and-data.md)
  and this handoff. Prior Plan01–04 work preserved.

## Public APIs / signals / models

- `MercuryBuildYearProcessorService.processMonth(Y, month)`, `processYear(Y)` and
  `reconcileArrivals(Y, month)`; root-provided collaborator, no effect/timer or dependency on build owner.
  Existing `MercuryBuildService` delegates explicit month and year work.
- `mercuryBuildTimelineEffect(StateTimeline, processYear, reconcileArrivals)`; injection-context effect
  with transient revision/cursor bookkeeping. Shared `timelineYearEffect()` remains unchanged.
- `GameStateService.updateBuildingStatus(id, status, commissionedYear?)`; supplied date flows through
  existing reducer. Default is current command year, not an old-save compatibility fallback.
- Root clock signals `simulationMonthOfYear`, `simulationMonthProgress` and
  `pendingSimulationMonths`; `recordSimulationClock()` and `advanceSimulationMonth()` are the clock
  mutations. Persisted `gameYear` is the processed-year baseline under the command barrier;
  `PlanetTerraformingState.completedPhaseYears` remains required persisted state. No separate input
  history field or resource policy is added.

## Runtime semantics / schema / decisions / failures

- Monthly order: reconcile arrivals due at the boundary, progress surface construction and the active
  fabrication head, then commission/retire completed work before notifications. A successor starts at
  the next month boundary and receives no earlier progress. On the twelfth month, monthly work finishes
  before annual processors credit resources. Building output is not prorated: a mid-year completion
  contributes its full output at that interval's next annual settlement.
- Component duration converts to whole transit months from its actual launch boundary. `launchedMonth`
  and `arrivalMonth` are persisted; arrivals, cloud-settlement estimates and orrery shipment progress use
  the month dates. Mercury work progress stays month-aligned in existing year-valued fields.
- Initial observation and revision changes reconcile captured/load origin **before** retained ticks.
  No final-year pre-reconciliation exposing future arrivals to earlier work. Initial/same/older-year
  load/reset does no elapsed credit/fabrication. Normal zero-transit launch remains pending at end of Y,
  then delivers at Y+1 opening pass; loaded due-at-Y delivery reconciles at Y. Overdue loads stamp observed
  origin, not reconstructed historical founding dates.
- Facts apply and completed work retires before event/audio. Private execution guard blocks reentry;
  callback hydrate/reset stops stale snapshots/year work and skips old audio. Audio failure may escape,
  but retired completions cannot regrant. No transactional rollback guarantee added.
- Save schema now requires `completedPhaseYears` to retain supplied phase completion dates. Saves missing
  that field fail exact current-schema validation; no migration/version/alias/default was added.
- Save schema also requires hidden-month position, fractional progress, pending-month backlog and
  delivery launch/arrival month fields. Mercury building and fabrication progress must be month-aligned.
  Saving flushes elapsed loop time first; hydration/save round-trip preserves partial work and delivery dates.
- At the 2026-12-12 preparation checkpoint, D1/D2 included approved first-year support for
  founding/settler-arrival cohorts and an approved annual claim order, but runtime funding was not yet
  active. Later runtime work is summarized in the current acceptance status above.
- Mercury extraction verification: 19 focused suites / 115 tests; full
  **315 suites / 2,609 tests**; production build passed; editor diagnostics/scoped whitespace clean.
  Chronology follow-up (2026-12-12): focused regressions passed; full **423 files / 3,607 tests**,
  production build and `git diff --check HEAD` passed. Hidden-month follow-up: 10 focused suites /
  88 tests passed; production build passed. The full-suite run reports an unrelated
  `orrery-region-mask-controller.spec.ts` (`document is not defined`), outside the clock changes. No
  other failing clock specs known. All new/extracted
  modules and touched Mercury specs <=200 lines. Root facade retains its inherited 790-line issue;
  existing date delegation replaced without line-count increase. No claim that global file-size debt is fixed.
- Browser interaction/screenshots unavailable; no external harness. Inherited loader EOF whitespace remains
  outside this unchanged source scope; Git line-ending conversion warnings are not test/build failures.

## Chronology boundary audit — 2026-12-12

- Research, terraforming, bio, Mercury, Dyson, colonization, unlocks, Kardashev and culture year
  triggers now register explicit annual processors with the shared coordinator. Bio, research and
  terraforming specs use explicit processing years; independent same-year reconciliation remains
  for colonization and unlock state.
- [GameStartupService](../../../../src/app/core/systems/game-startup.service.ts) activates chronology
  only after its full owner list is constructed. This avoids marking elapsed years processed before
  collaborators register. [GameLoopService](../../../../src/app/core/services/game-loop.service.ts)
  drains month boundaries and invokes annual work at year rollover.
- [SimulationCommandBoundaryService](../../../../src/app/core/systems/simulation-command-boundary.service.ts)
  flushes elapsed loop time and drains pending months before participating input-changing commands
  and saves. Save serialization now follows that synchronous catch-up. Reentrant calls from processor
  callbacks do not recursively enter the clock.
- The exact save already persists phase start/duration, terraforming choice `startedYear`, phase
  completion years, research completion years, bio start/completion years, transport unlock dates,
  and hidden-month position/backlog. The persisted `gameYear` is the processed-year baseline because
  command/save barriers synchronously reconcile current revisions/years and drain pending months.
  Per user decision, this command-barrier contract replaces a general stamped-boundary queue; no
  duplicate cursor or input-history field is required.
- Input commands in the major terraforming, bio, research/tech, Mercury, Dyson, colonization and debug
  owners synchronize first. The current direct component mutation audit found Mercury starting-zone
  selection, now synchronized before slot unlocks. Resource reservations and selected destinations do
  not feed annual processors. Mercury work now uses the shared monthly coordinator.
- Hydration/reset rebases through timeline revisions. Mercury arrival reconciliation is origin-only;
  annual producers do not run at the loaded origin. Debug year forcing still hydrates directly.

## Shared chronology coordinator follow-up — 2026-12-12

- Added coordinator, processor contracts and command-boundary service; updated startup and annual
  owners. Test-only no-op providers isolate service unit tests; real timeline/Mercury fixtures
  explicitly activate the coordinator after registering participating owners.
- Corrected visible-window startup so it cannot clear an unrelated hydrated/manual pause.
- Updated annual service tests to call `processYear(year)` rather than depend on a hidden effect.
  Saving now drains a pending twelve-month backlog through an annual processor before serialization.
- Follow-up validation: production build passed. Latest full suite: **430/431 files and 3,670/3,671
  tests passed**; the single failure is the existing `venus-europa-interaction.spec.ts` population
  assertion (300,000 expected to exceed 300,000), outside the focused chronology selection.

At the 2026-12-12 checkpoint, Plan 05A's listed annual pipeline had been approved as a **provisional**
deterministic order, and the user selected the **command-barrier** contract over persisted
stamped-input history. Chronology coordination was complete at that checkpoint: current annual owners register in the approved order, command
paths synchronize before time-sensitive mutation, and one-year versus skipped-year real-state phase
results match under fixed randomness. The real skipped-year regressions also cover phase dates,
pre-flush command ordering, Fusion Drives completion dating and intermediate infrastructure arrival.
The production mutation audit found no remaining independent annual-effect consumers or unguarded
time-sensitive player-command paths. Repairs/timed upgrades do not exist and remain outside this
slice. This closed **05A only** at that checkpoint; later work activated the approved 05B/05C funding
paths after the state/save cutover. See the current acceptance status above.
[Plan 05A](05-mercury-allocation.md#05a--narrow-annual-coordination-seam) for chronology context.

At that checkpoint, fixed-input equivalence covered the annual pipeline and phase boundary but did
not prove funded economic determinism. Later funded equivalence coverage is summarized above.

## Pure import conversion and invoice allocation continuation

The approved routine-import prices are authored in `public/data/colonization/economy.json` and loaded
as required prepared contract data. The pure `colonization-imports.ts` kernel maps caller-supplied
uncovered Food/Minerals/Components tonne deficits to a whole-unit `ResourceStore` cost. CommonOre
charges aggregate before rounding; Polar Volatiles surcharge is calculated from Food's commonOre
charge only, using the user-clarified `ore_charge` basis and Fusion Drives rate. This does not apply
local supply/reserves, choose annual payment order, debit Mercury or enable any runtime imports.

The pure `colonization-import-funding.ts` kernel applies one common funded share to Mars/Venus whole-tonne
import invoices, recalculates each invoice's aggregate payment vector, and returns funded/unmet tonnes
without exceeding the supplied shared budget. Fractional tonne remainders use largest-remainder order;
equal ties favor Mars in even years and Venus in odd years. This follows the user's whole-invoice choice
and keeps Food's commonOre/Polar Volatiles charges aligned. The kernel remains pure; the annual owner
now supplies the available budget and the root revalidates and commits its result once.

The pure `colonization-dyson-funding.ts` kernel limits newly produced panels to resource stock above all
three replenishment targets, applies the approved per-four-trillion material costs with whole-unit
rounding and leaves already-funded launch backlog untouched. The annual owner invokes it only after
routine imports and target protection.

The user-approved first-year support rule applies only to founding/settler-arrival cohorts, not paid
population investments or unfunded natural births. Root-funded founding and transport arrivals now
create exact saved receipts, and annual imports apply the one-year offset. The whole-invoice allocator,
Dyson material cap and support selector are integrated into their annual/root owners; stale and
hydrated replays are rejected. The current acceptance status above records the latest full verification.

Import mapping validation: **5 files / 91 tests passed**; invoice/Dyson funding: **2 files / 11 tests passed**;
production build passed.
Full suite: **430/431 files and 3,670/3,671 tests passed**. The sole failure remains
`venus-europa-interaction.spec.ts`, whose population assertion expects more than 300,000 but receives
exactly 300,000; outside this prepared funding slice.

## Historical verification and gates — 2026-12-12

- **Verification update — 2026-12-14:** full suite now passes (**443 files / 3,786 tests**) and
  production build passes. This supersedes the older full-suite failure noted below; 05B budget-source
  and 05C atomic funded-runtime integration remain incomplete.

## Annual and founding runtime continuation — 2026-12-14

- Added `colonization-annual-input.ts` and `colonization-annual-growth-input.ts` to derive ordinary
  production, resident demand, support offsets and fractional growth proposals from current region
  projection/size inputs. `colonization-annual-economy.ts` settles local reserves and allocates whole
  routine-import invoices across Mars/Venus.
- `colonization-annual-settlement.reducer.ts` and `ColonizationStateFacade.commitColonizationAnnualSettlement()`
  compare state/resource snapshots, commit reserve and progress changes, and credit whole natural growth
  without an upfront charge or affordability gate. Unpaid annual import needs remain visible; only
  funded imports debit available Mercury resources atomically.
- Founding evaluation now replaces legacy adjacency/Industry discounts with the authored first-year
  support invoice. Root commit revalidates the live quote against current tuning/Fusion state; completed
  founding commitments create one exact support receipt used by annual offsets. The unused public
  queue-only commitment path was removed.
- Focused implementation coverage is part of the full suite: **447 files / 3,802 tests passed**;
  production build and POC-data validation pass. No browser check was requested or performed.
- Not complete: deriving annual Mercury output budgets, protecting Dyson targets, atomic secondary/
  population/facility costs, funded target allocations/arrival, and live UI resource feedback.
- Focused chronology/command validation: **7 files / 63 tests passed**; phase-event/debug-deadline
  validation: **2 files / 7 tests passed**; culture-event dismissal validation: **2 files / 20 tests passed**;
  real skipped-year chronology validation: **3 files / 20 tests passed**; owner-order and annual
  equivalence validation: **2 files / 2 tests passed**.
- Exact support-cohort save validation: **37 focused tests passed**; save/reference suites passed
  (**43 tests**); full **443 files / 3,786 tests**; production build and AI/POC data preflight passed.
  Cohort receipt generation, payment and annual billing remain inactive.
- Production build passed. Latest full suite: **430/431 files and 3,670/3,671 tests passed**. The remaining
  failure is `venus-europa-interaction.spec.ts`: population is exactly 300,000, while the assertion
  expects more. This is in the already-modified colonization UI worktree, not the focused chronology
  selection; preserve it for the Plan11/colonization owner to resolve.
- The `phase-choice` pause fence is implemented: monthly catch-up finishes the annual processor cycle,
  retains later backlog, and rejects the command that reached the choice. The response and saving stay
  available; a linked no-choice culture notice can close without clearing the pause. Regression tests
  cover the coordinator stop, synchronous pause creation, response/resume, debug deadline and notice close.
- **05A complete:** owner registration, pre-mutation command synchronization, origin rebase, phase-choice
  pause fencing and real skipped-year equivalence are covered. Import conversion, first-year support and
  annual claim order are approved/prepared; runtime 05B/05C funding remains gated on exact state/save
  cutover and live cohort accounting.

## Replaceable mock geography preparation

The user authorized temporary region polygons and stars to unblock development. The split
[mock geography manifests](../../../../public/data/ai/colonization/mock-geography) and their regional
files contain 50 Mars and two Venus regions, with names, polygon geometry, adjacency, stable
normalization group and phase projections. They are seeded from the existing POC geometry and
regional values, not final authored geography. Venus basin and highland use provisional underwater
and surface/coastal groups respectively. Each manifest explicitly labels its data as mock.

The focused integrity spec validates graph/geometry identities, phase references and star ranges,
whole-sphere area totals and complete-group size calculations. The split mock maps load through a
strict `DataService` loader into a separate immutable, purpose-preserving size catalog. Runtime POC
calculations can read the complete mock polygon sizes, while `purpose: "mock"` prevents them from
becoming production authority; `colonization-mock-geography.catalog.spec.ts` covers loading,
immutability, purpose and malformed-data rejection. Continue with the coordinated exact state/save
cutover and live cohort tracking before closing the remaining Plan05 funding gates. Do not treat
mock data as release approval or claim Plan01/05 complete.