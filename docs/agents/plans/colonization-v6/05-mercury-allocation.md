# 05 — Mercury allocation, ordered annual work and atomic funding

**Owner:** developer; tester/reviewer required. **Depends on:** [04](04-economy-reserves.md). **Hard gates:** D1 resource/throughput mapping in [04 economy reserves](04-economy-reserves.md) and D2 scarcity/funding semantics in [Plan05](README.md#gate-ownership).

## Latest acceptance reconciliation — 2026-12-17

The approved provisional annual order and command barrier are active. Routine imports use one shared
funding share across Mars and Venus, preserve the year-based remainder tie, debit Mercury once, and
run before Dyson funding. Dyson respects all saved replenishment targets. Root-owned claims, paid
queues/cancellation, saved annual actuals, stale/replay rejection, support receipts and real Mercury
production/import/Dyson stepped-versus-catch-up coverage are implemented. Cloud and Terminator facility
claims remain owned by Plans07/08; unsupported commands stay fail-closed.

Verification: `npm test -- --no-watch` passed **529 files / 4,260 tests**; `npm run build` passed.
Build output includes the known AI/POC geography release notice and a 66-byte SCSS budget overage.
The approved Plan05 funding implementation passes. Zero-star settlements use standard reach/site/funding
rules, shared imports and the D2 shortage policy. The approved D2 growth curve remains intentional;
neither is an open Plan05 decision.
Fractional Mercury mining output from overdrive now carries across years in exact saved state; only
whole units enter spendable stock and annual actuals. Real annual integrations compare scarce imports,
overdrive and Dyson material claims with normal and reversed system initialization; a separate case
preserves prepaid fabrication, which pauses Dyson while the queue is active.

The dated implementation log below records earlier checkpoints; older "prepared," "inactive" or
"remaining" status text is historical unless the latest reconciliation above says otherwise.

## Implementation status — 2026-12-15

- **Mercury paid-order controls — 2026-12-15:** placed construction now persists the exact cost paid
  and debits unreserved Mercury stock atomically through root state. Waiting fabrication groups move
  without disturbing the active head; unstarted standalone fabrication/buildings refund their captured
  costs and release the placement record. Queue IDs and cost snapshots are required by the exact save
  schema. The Mercury queue exposes the approved controls. Normal multi-package orders now carry a
  separate persisted identity and cannot be confused with major projects that retain their own contracts.
  Focused queue/funding verification: **3 files / 28 tests passed**.
- **Persisted annual actuals:** the exact colonization save state stores one last-processed-year
  Mercury ledger. Mercury production, per-planet routine-import payments, funded transport launches,
  Dyson material debits and one-time purchases record through root-owned mutations. Resource tooltips
  distinguish projected flows from actuals; planet detail shows its actual import bill. Ledger shape,
  save/hydrate/reset, whole-unit accumulation and year rollover have focused coverage. Focused
  verification: **10 files / 82 tests passed**; production build passed. Full suite: **457 files passed /
  1 failed, 3,865 tests passed / 1 failed**; this earlier full-suite result is superseded by the latest
  verification below. The sole failure is the unrelated
  `terraforming-debug-timing-events.spec.ts` weighted-event expectation. Plan05 remains open for
  gated facility claims and remaining integration acceptance.
- **Annual claim acceptance — 2026-12-15:** root integration verifies imports are committed before
  Dyson material funding and rejects a repeated stale annual commit without changing resources or
  the ledger. A processed-year marker also rejects a repeated annual import after save hydration.
  Three processed years across reset/hydration verify each annual claim is debited once and Dyson sees
  only post-import resources. Focused persistence/claim verification: **2 files / 15 tests passed**.
  Remaining acceptance: plan-owned facility claims; the direct real-budget/catch-up regression below
  now covers Mercury income and annual claim order.
- **Real budget and catch-up acceptance — 2026-12-15:** the annual integration now uses operational
  Mercury mining/factory buildings plus the live Mercury, colonization and Dyson processors. It checks
  mining actuals against production rates, imports before Dyson material claims, nonnegative balances
  above all JSON replenishment targets, and natural population growth. Three stepped years with reset
  and hydration after each year match coalesced catch-up across resources, colony state and Dyson
  output. The equivalence scenario also persists non-default Dyson replenishment targets through every
  reset/hydration boundary. A one-year ledger assertion reconciles starting stock, mining, imports and
  Dyson costs. Region sizing uses explicitly sample-purpose POC facts; this is not production-map
  approval.
- **Funded-arrival support acceptance — 2026-12-15:** a paid fusion arrival creates a persisted
  support receipt; reset/hydration preserves it, and the next annual input excludes exactly that
  cohort's first-full-year Food/Minerals/Components demand. The stepped hydrated scenario matches
  coalesced catch-up with the same arrival. Focused annual-equivalence verification: **2 files / 3 tests
  passed**.
- **Transition claim audit — 2026-12-15:** cloud transition plans now require a current authored
  capability and exact cost. Root commit rechecks the planned path, destination, cost, current year
  and duration before the one-time debit; root execution also rechecks current research, choices,
  development, projection eligibility and affordability. Stale, gated, tampered, underfunded and
  repeated commits are rejected. Focused transition-policy verification: **6 files / 10 tests passed**.
  Cloud project creation and direct development remain fail-closed; Terminator commissioning is still gated.
- **Annual Dyson replay guard — 2026-12-15:** the exact annual ledger persists whether its Dyson
  materials claim has been processed. The root requires a matching annual ledger and rejects a second
  claim in the same year, including after hydration; the next processed year resets the marker.
  Focused funding, annual-equivalence, save and state verification: **5 files / 63 tests passed**.
- **Borrowed-panel coverage ceiling — 2026-12-15:** annual previews and root claims extend the panel
  ceiling by active Venus shade/mirror allocations. Coverage, output power and 100% ETA use only
  non-allocated panels; paid launch backlog survives a reduced ceiling. Shade and mirror paths reach
  100% net coverage without exceeding that ceiling. Focused verification: **7 files / 28 tests passed**.
- **Editable replenishment targets — 2026-12-15:** player targets initialize from authored economy
  tuning, persist in the exact save schema, and reject fractional or below-minimum values. The Dyson
  ledger edits targets through the synchronized root command; annual preview and claim share the saved
  target values. Focused verification: **7 files / 64 tests passed**; production build passed. Full
  suite: **468 files passed / 1 failed, 3,880 tests passed / 1 failed**; the known weighted Venus
  event expectation remains unrelated. Annual routine-import/Dyson budget progression is verified;
  later owner-specific cloud/Terminator facility claims are now active under Plans07/08; coordinated
  01–04 state/save acceptance remains open.
- **Cross-plan funding audit — 2026-12-16:** cloud project funding and Terminator base/module
  payments now commit through their owner-specific atomic root claims, with queue, delivery, replay
  and hydration coverage in [Plan07](07-venus-environments.md) and
  [Plan08](08-terminator-project.md). Full validation passed **524 files / 4,193 tests** and the
  production build passed. Multi-package major projects retain their own contracts; do not expose
  generic package cancellation for them. Remaining 05 acceptance is the coordinated 01–04
  state/save gate.
- **Whole-order cancellation acceptance — 2026-12-16:** normal multi-package Mercury orders are grouped
  by persisted `orderId`, distinct from special-project identities. The queue offers one cancellation
  control only for an unstarted whole order; root cancellation refunds the captured package costs,
  rejects unsafe/duplicate queue identities and malformed or started groups, and preserves special
  project non-cancellability. Starting any package permanently marks queued siblings as started. Exact
  saves validate group contiguity and consistent start state; reset/hydration preserves captured costs
  and irreversible start locks. Focused verification: **5 files / 62 tests passed**; production build
  passed with the expected POC geography and pre-existing SCSS budget warnings.
- **Mercury overview and debit audit — 2026-12-15:** resource hover shows next-year mining/import/
  Dyson projections and persisted mining/import/transport/Dyson/one-time actuals; planet detail shows
  actual import costs. All negative `updateMercuryResources()` writes are recorded as one-time sinks;
  annual production and the root-owned import, transport and Dyson claims record through their
  dedicated ledger paths. This closes the overview/audit slice, not the remaining budget/facility work.
- Earlier full verification: **456 files passed / 1 failed; 3,838 tests passed / 1 failed**. The sole
  failure is the unrelated `terraforming-debug-timing-events.spec.ts` weighted-event expectation.
  Production build passed with the expected AI/POC geography release warning.

- **Mercury chronology prerequisite remains complete, but is not full 05A:** live Mercury timed processing
	is extracted into `MercuryBuildYearProcessorService`; commissioning, component launch/transit and cloud
	founding use supplied historical Y without changing the root clock. Existing queues/costs/output preserved.
- Mercury-only timeline driver reconciles captured/load origin before retained ticks. Initial/load/reset
	reconciliation applies due arrivals only, not mining/construction/fabrication. Zero-transit launches remain
	pending until next normal arrival pass; loaded due-at-origin deliveries can reconcile at origin.
- Completed head/delivery retires before notification/audio. Public reentry cannot double-grant/credit;
	callback hydrate/reset aborts stale delivery snapshots and remaining old-year work. Effect cleans up on destroy.
- **05A chronology is complete under the user-selected command-barrier contract.** Startup registers annual
	owners before activating origin reconciliation and chronological
	catch-up. Participating commands and saves flush elapsed time, synchronously reconcile revision/year
	changes, and drain pending months. The required persisted `gameYear` is the processed-year baseline
	under this barrier; no duplicate cursor field is needed. Research, planet unlock, terraforming, bio,
	Mercury, Dyson, colonization, Kardashev and culture year triggers register with the coordinator.
	Mercury monthly arrivals/construction/fabrication run before year-end annual processors. Current service
	and direct component command paths have been audited; Mercury starting-zone selection synchronizes too.
	No production `timelineYearEffect()` consumers remain. Current internal mutations either run inside an
	explicit-year annual processor or behind a synchronized command; therefore no separate stamped-input
	queue is needed. Reset/hydration rebase through timeline revisions, with Mercury arrivals reconciled at
	the loaded origin only.
- Research completion dates, terraforming phase/choice dates, bio start/completion years and transport
	unlock years are persisted and supplied to chronology owners. This is not a complete stamped-boundary
	history; the baseline contract instead requires all time-changing commands to synchronize before mutation.
- Annual routine imports, Dyson material claims, funded support receipts, target transport, secondary
  activation and Venus transition one-time purchases now pass root-owned funding boundaries. Direct
  development and cloud-project creation fail closed; cloud-to-Terminator conversion is removed and
  Terminator commissioning remains gated. Mercury-local fixed-input equivalence is not whole-game
  determinism. Remaining paid-command acceptance stays in [TODO](../../TODO.md).
- **Latest verification — 2026-12-12:** focused chronology/command coverage: **7 files / 63 tests passed**;
	phase-event/debug-deadline tests: **2 files / 7 tests passed**; culture-event dismissal tests:
	**2 files / 20 tests passed**; real skipped-year chronology: **3 files / 20 tests passed**.
	Real-state annual equivalence and approved-owner-order regressions: **2 files / 2 tests passed**.
	Production build passed. Latest full suite: **430/431 files and 3,670/3,671 tests passed**. The sole failure
	is `venus-europa-interaction.spec.ts`, whose population assertion
	expects more than 300,000 but receives exactly 300,000; this is in the already-modified Plan11/
	colonization UI worktree, outside the focused Plan05 selection. Browser checks unavailable.
- Pure import-mapping follow-up: **5 focused files / 91 tests passed** and production build passed.
	Runtime funding remains disabled.
- Prepared whole-invoice funding follow-up: **1 focused file / 6 tests passed** and production build
	passed. It returns funded/unmet whole-tonne imports and whole-unit payments under the approved common
	invoice share and year-alternating tie rule; it does not derive Mercury budgets, debit resources or
	register an annual caller.
- Prepared Dyson material budget follow-up: **1 focused file / 5 tests passed**. It caps newly produced
	panels against commonOre/rareMetals above the approved targets and blocks production below any of the
	three targets. It excludes already-funded backlog and has no DysonService caller or annual debit.
- **Funding-tuning continuation — 2026-12-14:** approved replenishment targets and basic/mid/hardened
	panel costs now live in strict required `economy.json` data, with immutable `DataService` lookup.
	Malformed/missing targets or panel tiers fail loading; annual budget derivation, owner integration,
	and resource debits remain inactive.
- First-year founding support's approved per-resident tonne rates and settlement-tier cost multipliers
	now also live in strict required `economy.json` data, with immutable `DataService` lookup. This is
	tuning plus a pure `getFirstYearSupportCost()` kernel: it scales one cohort's whole-year tonnes by
	tier, then uses the approved import conversion and Fusion Drives surcharge rules. It is still a
	proposal only: founding quotes do not include it, and no paid cohort receipt, offset, or annual
	funding caller exists.
- Support-invoice kernel validation: **1 file / 9 tests passed**.
- Dyson tuning verification: focused contract/catalog/loading tests **5 files / 117 tests**.
- Founding-support tuning verification: focused contract/catalog/loading tests **3 files / 101 tests**;
	full suite **443 files / 3,786 tests**; production build and POC-data preflight passed. The build
	retains the release-only AI/POC geography warning.
- **Annual/founding runtime continuation — 2026-12-14:** the colonization annual owner now derives
	ordinary production and resident demand from the current prepared region projection/size inputs,
	applies retained local reserves and first-year founding/arrival support offsets, allocates routine
	imports across Mars/Venus with the prepared common-invoice policy, and atomically debits actual
	available Mercury resources with reserve/progress updates. Natural births remain free of upfront
	charges and affordability gates; annual import shortfalls stay explicit while paid imports debit
	Mercury atomically. Founding
	quotes now use the authored first-year support invoice without adjacency/Industry discounts;
	root commit revalidates the current invoice and a completed founding creates its exact receipt.
	The annual root rebuilds inputs from current state/resource snapshots and rejects forged invoice
	results. Full suite **447 files / 3,802 tests passed**, production build and POC-data validation passed.
	At this 2026-12-14 checkpoint, Mercury budget derivation, Dyson target protection, other funding
	commands, target transport and live UI accounting remained open. Later continuations close annual
	claim ordering and funded target transport; cross-year acceptance remains open.
- **05C ordinary command continuation — 2026-12-14:** ordinary development commitments and eligible
	secondary-focus activation now use one reserve-first population-material quote and a one-shot root
	revalidation/atomic debit. Development commits reserve settlers, debit only imported shortfalls
	from available Mercury resources, and consume local colony reserves; secondary activation charges
	the approved half-primary Minerals/Components benchmark, consumes matching local reserves first,
	and adds no residents. Paid population investments receive no founding/arrival support offset.
	No additional authored JSON was needed; existing required economy tuning supplies rates and tier
	multipliers. **Provisional:** the legacy development target stage selects its price multiplier until
	Plan03 replaces tier-action assumptions; an odd secondary benchmark rounds up to match Plan03's
	`ceil(P / 2)` allocation-target convention. Neither choice is gameplay approval.
- **Current expansion boundary — 2026-12-15:** direct `startDevelopment()` and
  `commitColonizationAction()` fail closed; the retained population-investment kernel is not an active
  command. Ordinary resident expansion currently uses funded Plan06 target transport. Secondary-focus
  activation and first-year support receipts remain funded at their root boundaries. Cloud project
  creation remains blocked pending Plan07/D10, and Terminator facility work remains Plan08-gated; do not
  describe those gated paths as live claims.
- **Phase-choice pause fence implemented.** Catch-up stops after completing the annual
	processor cycle that creates a configured phase choice, retaining later months. Command synchronization
	returns false when blocked; participating commands abort. The phase response/expiry path bypasses that
	barrier, and saves remain possible. A no-choice culture notice tied to the phase event can be dismissed
	without releasing the phase pause. Coordinator, debug-deadline and notice regressions pass.
- Real skipped-year acceptance covers actual phase completion, command-before-effect-flush ordering,
	Fusion Drives completion dating and intermediate infrastructure arrival. A fixed-randomness real-state
	test confirms phase/resource/production outcomes match one-year flushes and coalesced catch-up. Service
	registration uses the pinned provisional owner order, and all current time-sensitive input paths pass
	the command barrier. 05A and annual 05B budget/import/Dyson integration are active. Target-bearing
	transport, first-year support and secondary-focus claims use funded root commits; direct development
	remains disabled. Dyson replay protection persists across hydration. Focused active-paid-command
	audit passed **7 files / 27 tests**; plan-gated facility claims remain disabled. Do not
	activate unpaid expansion or change the approved no-charge natural-birth rule.
- Command audit regression: Mercury starting-zone selection synchronizes elapsed work before unlocking
	slots; its focused test passes. Selected destination and resource reservation inputs do not feed
	annual processors.
- **Mercury overview read model — 2026-12-14, completed 2026-12-15:** the shared resource-bar hover
  projects next-year mining, canonical colony import costs, Dyson panel-material costs, and net flow;
  it now also shows persisted last-processed-year actuals with one-time purchases distinct.
- Durable scope/API/schema/next-slice record: [05-handoff.md](05-handoff.md).

## Goal

Colony imports and supported funded founding, transport and secondary claims compete with existing
Mercury priorities for real output. No duplicate debit, imaginary currency or selector-only subtraction.
Direct population-investment/local-development commands are unsupported in the current v6 record and
remain fail-closed.

**Queue clarification, 2026-11-24:** use one shared base-wide Mercury queue for building/component
work; factory count and factory upgrades determine speed. Normal buildings/terraforming requests
append; settlement-establishment work inserts behind the active head without preemption.
The proposed import-cost-to-factory-year ratio was not approved. Routine imports/extra-settler
representation and same-priority ordering still need clarification. Source remains separate
surface construction/component fabrication until coordinated placement/queue/save integration.

**Later exemption supersedes settlement insertion, 2026-11-24:** founding and extra settlers
bypass Mercury fabrication/queue, not costs/reservations, Earth launch windows or travel.
Remove settlement-priority insertion/order from implementation scope. Special-project fabrication
exemption scope remains to clarify; do not infer waived cloud-settlement/Terminator construction.

## 05A — narrow annual coordination seam

### Normal queue priority — approved 10 December 2026

Players may reorder waiting jobs in the normal shared Mercury building/equipment fabrication
queue. Newly accepted orders still append to the tail. The active job cannot be preempted or
moved; preserve its funded work and uninterrupted queue priority. Reordering changes neither
paid materials nor completed progress and never charges again. Cancellation follows the separate
unstarted-order approval below; reordering does not split complete projects into purchases or alter
the independent repair/protection/efficiency work system. Internal complete-project package
ordering/dependencies must remain valid; package-level editing is not implicitly approved.

### Normal order cancellation — approved 10 December 2026

Allow cancellation of normal Mercury construction/fabrication orders only before any work
has started. Refund the exact materials originally paid, not a recalculated current price,
and release that order's placement claim. A complete multi-package project cancels as one
whole order only before its first package starts; individual package cancellation is not
allowed. Once any work starts, no cancellation, partial refund or scrapping contract is
authorized. Waiting-job reordering remains available under the priority decision above.
This settles normal-order cancellation/refunds, superseding the earlier absence of approval;
repair/protection/efficiency orders remain non-cancellable after confirmation. The separate
mid-phase event remedy contract now uses instant deployment under the
[10 December supersession](README.md), so queued-remedy cancellation and
late-delivery power cases do not arise. Other major projects retain their own contracts.

### Resident accounting boundary — approved 10 December 2026

Settle the elapsed year's ordinary production and consumption before applying births and settler
arrivals occurring at its closing boundary. Those residents appear in population and forward
forecasts immediately, but begin ordinary production and consumption in the following year.
For example, arrivals at year 301 contribute neither output nor demand retroactively to 300–301;
both begin during 301–302. Apply earlier arrivals at their actual dates during chronological
catch-up, not at the final displayed year. This decision does not approve partial-year proration
or change existing upfront settlement charges, reservations, paid arrivals or the no-birth-fee/
no-birth-affordability-gate contract. Other-producer sequencing remained under investigation at this
2026-12-10 checkpoint; the later approved annual order is recorded below and now owns sequencing.

### Monthly completion clock — approved 10 December 2026

The [hidden-month clock contract](../../architecture/state-and-loop.md#approved-hidden-month-clock--10-december-2026-full-contract-incomplete)
supersedes annual-only job completion assumptions. Use 12 hidden months/year for construction,
repairs and timed upgrades; round completion upward to a monthly boundary, start the next normal
job at completion, and persist month/work/partial-month position. Do not lose research, build,
repair or other due events at possible 20x speed or across slow frames/save-load. Annual economic
payments remain annual; population proration is not approved. Close the monthly/annual chronology
design before runtime activation. Mercury work now advances monthly: due deliveries reconcile first,
then surface construction and one active fabrication head progress; completion retires the head before
notifications, and its successor begins at the next month boundary. Annual Mercury output remains
unprorated: a building completed during an interval contributes its full output at that interval's next
annual settlement. Component transit rounds authored duration up to whole months from its actual launch
boundary; launch and arrival months are persisted and used by arrival processing, cloud completion
estimates and orrery shipment progress. Existing progress fields store whole-month fractions and current
save validation enforces that alignment. Repairs and timed upgrades have no active implementation to
wire yet; do not invent those systems in this slice.

### Provisional annual order — approved 12 December 2026

Use the ordered pipeline below as a clearly provisional chronology contract for 05A. At approval time,
the D1/D2 funding decisions recorded below were prepared rather than active; annual funding and import/
Dyson claims now use the approved order and pass the live integrations recorded above. Keep the
approved year-end resident boundary: settle the elapsed interval before births and arrivals;
those residents enter ordinary production and consumption in the following year.

- Inspect [Mercury yearly processing](../../../../src/app/core/systems/mercury-build.service.ts), [Mercury overdrive](../../../../src/app/core/systems/mercury-upgrade.service.ts), [Dyson yearly processing](../../../../src/app/core/systems/dyson.service.ts), [colonization effect](../../../../src/app/core/systems/colonization.service.ts), [TerraformingService](../../../../src/app/core/systems/terraforming.service.ts) and [timeline helper](../../../../src/app/core/services/game-state/timeline-year-effect.ts) together.
- Introduce a focused annual allocation coordinator under core/systems. It owns one `timelineYearEffect()` callback for these participating annual consumers; expose explicit processing collaborators and remove their competing annual effects **in the same slice**. Do not introduce a second game timer or whole-game engine rewrite.
- Keep pure same-year reconciliation distinct from elapsed-year simulation. Terraforming choice/phase changes can reconcile read models/unlocks at the current year without repeating economic settlement. Watch timeline revision as well as year; same/older-year load/reset cannot reuse previous-campaign work.
- Follow the provisional annual order: resolve due facts, credit output, settle interval demand/reserves/imports, fund increments, process arrivals/allocations, recompute population/tier/coverage, finish remaining output work and record events. 05A must not add funding side effects; pin the actual participating-owner order with tests.
- Fix callbacks using final `gameYear()` instead of the supplied historical processing year: component launch/delivery/project completion timestamps must use Y when skipped years are stepped. Separate arrival-only reconciliation to avoid replaying prepaid work after hydrate.
- Do not depend on root-service constructor order. Wire coordinator via the existing shell/system bootstrap owner; use collaborator composition that avoids circular coordinator/ColonizationService/MercuryBuildService injection.
- No import charges enabled yet; prove existing Mercury/colonization/Dyson behaviour and timeline tests survive the seam first. Existing Dyson randomness is unrelated; control it in tests.

### Historical input boundaries — command-barrier contract approved 12 December 2026

- The user selected synchronous pre-mutation catch-up instead of persisted stamped-input history. Each
  command that can change an elapsed-work input flushes the clock, catches up timeline revisions/years,
  and drains pending months before mutation. The exact persisted `gameYear` is the processed-year
  baseline; no duplicate cursor or event-history save fields are required.
- Research, terraforming/choice, bio progression/composition, colonization, Mercury, Dyson, tech effects,
  and relevant debug commands use the shared boundary. Internal effects raised during annual processing
  stay within that coordinator cycle and retain the supplied historical year. Hydration/reset rebase
  from timeline revisions; origin-only reconciliation does not replay annual work.
- Audit covered production callers of the state APIs that mutate phase starts/choices, research
  completion, bio progression/composition and relevant unlocks. Direct component mutations are limited
  to reservations/destination selection that do not feed annual processors. No production code uses
  the legacy `timelineYearEffect()` helper.
- The real skipped-year phase/input/research/delivery tests and fixed-randomness unit-versus-catch-up
  equivalence test exercise the resulting contract. Repairs/timed upgrades do not yet exist and remain
  outside this slice. No automatic choice selection or funding side effects are introduced.

## 05B — approved import conversion and output budgets

- **Latest approval 2026-11-25:** routine imports cost resources only, no extra fabrication or
  launch-capacity claim/queue item. Resource competition supplies the opportunity cost. This
  supersedes earlier import-throughput proposals, not explicit project fabrication/delivery.
- **Annual funding claim order approved 2026-12-12:** settle existing residents' demand, reserves and
  routine imports first; then resolve new funded expansion/settler arrivals; Dyson work may use only
  output above all three Mercury targets. Preserve D2's approved proportional sharing and alternating
  equal-remainder rule for scarce routine-import funding. The user selected one common funded share
  for each complete planetary import invoice, including its required resource vector; do not prorate
  invoice currencies independently. Retain unused less-scarce resources. Alternate equal whole-unit
  invoice-rounding remainders between Mars and Venus by game year (Mars first in even years, Venus
  first in odd years). Apply the common share to each invoice's uncovered whole-tonne quantities,
  recalculate each invoice's aggregated currency cost, then distribute fractional tonne remainders
  only when their complete resource vector still fits the shared budget.
- New colonization-imports.ts pure module maps tonne deficits into approved `ResourceStore`
  vectors only. JSON owns rates; no `Ore` field added.
- Prepared `colonization-dyson-funding.ts` pure kernel caps newly produced panels using approved
  commonOre/rareMetals costs above all three replenishment targets. It does not derive the annual
  shared budget, alter Dyson production, charge backlog or run from `DysonService`.
- Extend [resource selectors](../../../../src/app/core/services/game-state/mercury-state.selectors.ts) only for readable available/claimed budgets. Readonly selectors never settle costs; reservations must not be subtracted twice.
- Add a small annual allocation snapshot consumed by Mercury/Dyson owners. Distinguish prepaid queue items, existing construction reservations, current output allocations and stock consumption. Keep existing queued terraforming work valid.
- Ordinary Food imports are supplied from Earth but their approved charge reduces Mercury output; Minerals/Components are Mercury imports. A source label is not an additional inventory or route simulation.
- Stock debit alone is insufficient: prove actual Dyson/other production capacity changes under approved competing claims. Do not invent per-panel ore costs or universal capacity ratios to fake this result.
- Apply D2's mandatory-shortfall contract: preserve residents, expose unmet demand and block unfunded
  expansion/arrivals; share scarce routine-import funding proportionally across planetary bills using
  a common invoice share and year-alternating equal-remainder ties. Array iteration order cannot starve
  Venus; keep resources nonnegative.

## 05C — atomic command funding

- Replace old preset/Industry discount quotes in [colonization-economy.ts](../../../../src/app/core/systems/colonization/colonization-economy.ts) with `quoteColonyPopulationCost()` showing total tonnes, usable local supply/reserves and uncovered imports.
- Authored starting per resident costs: Food 0.4, Minerals 1, Components 0.3; tier cost multipliers 1/1.3/1.7/2.2. The approved upfront founding/extra-settler charge covers only those funded cohorts' first full active year, so routine imports must not bill them twice for those needs. Paid population investments receive no offset and keep ordinary recurring demand. Natural births have no upfront charge or affordability gate; annual demand still applies, and unmet imports remain explicit. `getFirstYearSupportOffset()` applies the source/year rule to annual funding; founding and funded target-transport arrivals create receipts, and transport quotes include the first-year support invoice. Stepped-versus-catch-up coverage now includes a funded arrival receipt through reset/hydration, with an explicit next-year consumption assertion in [support equivalence specs](../../../../src/app/core/systems/colonization/colonization-annual-support-equivalence.integration.spec.ts).
- Extend [root facade](../../../../src/app/core/services/game-state/colonization-state.facade.ts) with one atomic funding reducer returning updated colony reserves/settler reservation/Mercury claims or no change with typed blocker. Costs settle once for supported founding, target-bearing transport and secondary activation. Direct population-investment/local-development commands remain unsupported in the current v6 record and fail closed.
- Every submit revalidates target, focus, current settlers, reach, timeline/quote identity and approved available resources. Stale displayed costs never authorize spending. An action immediately before annual effects flush cannot draw funds twice.
- Natural growth is proposed by 03 and funded through the same resource policy; do not bypass it as “free natural growth”. Tier changes themselves are not a second paid upgrade action.
- Secondary facility activation has a distinct authored nonzero cost/quote under D2; it adds no residents. Test its approved cheaper-than-equivalent-founding benchmark and atomic affordability, rather than multiplying zero settlers by growth cost and making activation free.
- Editable prelaunch reservations/launch-time payment belong to 06 using this reducer. No cancellation/refund policy beyond D2's explicitly approved editable-allocation rules.

## Tests and stop conditions

- Extend [timeline integration tests](../../../../src/app/core/systems/timeline-reconciliation.integration.spec.ts), [colonization service tests](../../../../src/app/core/systems/colonization.service.spec.ts) and Mercury/Dyson tests; add a real-state allocation integration suite.
- Exact/zero/insufficient funding; same-frame duplicate/stale commands; reserved construction funds; both planets' imports; surplus/reserve-first handling; no double-local-supply use.
- Unit-year vs skipped-year processing agrees with fixed phase boundaries/randomness; delivery timestamps retain original intermediate years.
- Real-service skipped-year cases include actual phase completion, incoming infrastructure, transport-tech completion and input-changing command before effect flush. Scarce output plus overdrive/imports/prepaid fabrication gives the same result with reversed service initialization.
- Same-year/older-year hydrate, reset and paused resume perform no duplicate debit/grant/output; a tick before first effect flush is retained.
- Increased colony claims measurably reduce approved remaining Mercury/Dyson output; colonies cannot keep free growth/production when the approved budget is exhausted.
- Live integration gate — passed for approved Plan05 scope: annual reserve/production/consumption,
  funded imports, founding support receipts and Mercury/Dyson claims run through the coordinated
  root/save path. Real annual tests cover imports before Dyson, scarce output, overdrive, fractional
  mining carry and reversed system initialization; a prepaid active fabrication order pauses Dyson
  output and remains persisted in the queue. Stepped/reset/hydration matches coalesced catch-up.
  Plan07/08 facility claims remain with their owning plans; unsupported commands stay fail-closed.
- Run focused tests, full one-shot tests and build after each slice. Update core/mercury maps; preserve unrelated moon/terraforming integrations.