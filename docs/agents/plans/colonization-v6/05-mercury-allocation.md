# 05 — Mercury allocation, ordered annual work and atomic funding

**Owner:** developer; tester/reviewer required. **Depends on:** [04](04-economy-reserves.md). **Hard gates:** D1 resource/throughput mapping in [04 economy reserves](04-economy-reserves.md) and D2 scarcity/funding semantics in [Plan05](README.md#gate-ownership).

## Implementation status — 2026-11-22

- **First 05A prerequisite slice complete, not full 05A:** live Mercury timed processing extracted into
	`MercuryBuildYearProcessorService`; construction commissioning, component launch/transit and cloud founding
	use supplied historical Y without changing the root clock. Existing queues/costs/output amounts preserved.
- Mercury-only timeline driver reconciles captured/load origin before retained ticks. Initial/load/reset
	reconciliation applies due arrivals only, not mining/construction/fabrication. Zero-transit launches remain
	pending until next normal arrival pass; loaded due-at-origin deliveries can reconcile at origin.
- Completed head/delivery retires before notification/audio. Public reentry cannot double-grant/credit;
	callback hydrate/reset aborts stale delivery snapshots and remaining old-year work. Effect cleans up on destroy.
- **Coordinator not created or activated.** Inspection found undated research/tech, bio and terraforming
	producers and missing persisted input baseline/command catch-up. Moving effects now would reuse future
	inputs in past intervals; mandatory producer/chronology closure remains in [TODO](../../TODO.md).
- No other annual owner replaced, shared timeline helper unchanged, no new signals/save fields, imports,
	funding rules or v6 settlement conversion. Mercury-local fixed-input equivalence is not whole-game determinism.
- **Verification:** 19 focused suites / 115 tests; full 315 suites / 2,609 tests; production build passed;
	diagnostics/scoped whitespace checks clean. New/extracted modules and touched Mercury specs <=200 lines;
	existing oversized root facade changed only its date delegation, with no line-count increase. Browser checks unavailable.
- Durable scope/API/schema/next-slice record: [05-handoff.md](05-handoff.md).

## Goal

Colony imports and population investments compete with existing Mercury priorities for real output. No duplicate debit, imaginary currency or selector-only subtraction. This is the riskiest integration; complete one slice per agent chat.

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
no-birth-affordability-gate contract. Exact technical sub-order for other producers remains open.

### Monthly completion clock — approved 10 December 2026

The [hidden-month clock contract](../../architecture/state-and-loop.md#approved-hidden-month-clock--10-december-2026-not-implemented)
supersedes annual-only job completion assumptions. Use 12 hidden months/year for construction,
repairs and timed upgrades; round completion upward to a monthly boundary, start the next normal
job at completion, and persist month/work/partial-month position. Do not lose research, build,
repair or other due events at possible 20x speed or across slow frames/save-load. Annual economic
payments remain annual; population proration is not approved. Close the monthly/annual chronology
design before runtime activation; current whole-year processors are not the approved final clock.

- Inspect [Mercury yearly processing](../../../../src/app/core/systems/mercury-build.service.ts), [Mercury overdrive](../../../../src/app/core/systems/mercury-upgrade.service.ts), [Dyson yearly processing](../../../../src/app/core/systems/dyson.service.ts), [colonization effect](../../../../src/app/core/systems/colonization.service.ts), [TerraformingService](../../../../src/app/core/systems/terraforming.service.ts) and [timeline helper](../../../../src/app/core/services/game-state/timeline-year-effect.ts) together.
- Introduce a focused annual allocation coordinator under core/systems. It owns one `timelineYearEffect()` callback for these participating annual consumers; expose explicit processing collaborators and remove their competing annual effects **in the same slice**. Do not introduce a second game timer or whole-game engine rewrite.
- Keep pure same-year reconciliation distinct from elapsed-year simulation. Terraforming choice/phase changes can reconcile read models/unlocks at the current year without repeating economic settlement. Watch timeline revision as well as year; same/older-year load/reset cannot reuse previous-campaign work.
- Follow the review's annual order: resolve due facts, credit output, settle interval demand/reserves/imports, fund increments, process arrivals/allocations, recompute population/tier/coverage, finish remaining output work and record events. Final sub-order must reflect approved D1/D2 and be pinned by tests.
- Fix callbacks using final `gameYear()` instead of the supplied historical processing year: component launch/delivery/project completion timestamps must use Y when skipped years are stepped. Separate arrival-only reconciliation to avoid replaying prepaid work after hydrate.
- Do not depend on root-service constructor order. Wire coordinator via the existing shell/system bootstrap owner; use collaborator composition that avoids circular coordinator/ColonizationService/MercuryBuildService injection.
- No import charges enabled yet; prove existing Mercury/colonization/Dyson behaviour and timeline tests survive the seam first. Existing Dyson randomness is unrelated; control it in tests.

### Mandatory chronology adapter before activation

- New focused colonization-simulation-boundaries.ts and matching processed-input contract own phase/choice/characteristic/transport-availability input boundaries. Integrate with [terraforming progression](../../../../src/app/core/systems/terraforming/terraforming-progression.service.ts), [environment owner](../../../../src/app/core/systems/terraforming/terraforming-environment.service.ts) and actual tech-completion mutations; do not infer an earlier phase/tech year from final state.
- Expose canonical per-year progression/reconciliation entry points from TerraformingService's collaborators and synchronize them before consuming Y inputs. Remove its competing elapsed progression effect or retain only a clearly non-mutating/same-year reconcile path; there cannot be two owners advancing the same phase.
- Persist a minimal last-processed input baseline and only unconsumed stamped changes necessary across save/load. Phase start/duration, completion/choice and transport unlock mutations stamp actual game year. Command owners catch the allocation pipeline up through the current year **before** changing those inputs; consume/prune processed boundaries. This is not full-game event sourcing.
- Include bio/progression notifications that change colonization eligibility/characteristics in this boundary contract. Preserve canonical debug real-time phase completion and pending decision pauses; no retrospective automatic choice selection.
- No annual overdrive debit remains after the 2026-11-24 no-upkeep decision. Date throughput-changing
  upgrade commands under the chronology contract; do not restore penalties or shortage auto-disable.
- If any relevant earlier input cannot be reconstructed, stop activation and repair that producer boundary. Tests with hand-injected fixed phase arrays are not sufficient evidence for the real pipeline.

## 05B — approved import conversion and output budgets

- **Latest approval 2026-11-25:** routine imports cost resources only, no extra fabrication or
  launch-capacity claim/queue item. Resource competition supplies the opportunity cost. This
  supersedes earlier import-throughput proposals, not explicit project fabrication/delivery.
- New colonization-imports.ts pure module maps tonne deficits into approved `ResourceStore`
  vectors only. JSON owns rates; no `Ore` field added.
- Extend [resource selectors](../../../../src/app/core/services/game-state/mercury-state.selectors.ts) only for readable available/claimed budgets. Readonly selectors never settle costs; reservations must not be subtracted twice.
- Add a small annual allocation snapshot consumed by Mercury/Dyson owners. Distinguish prepaid queue items, existing construction reservations, current output allocations and stock consumption. Keep existing queued terraforming work valid.
- Ordinary Food imports are supplied from Earth but their approved charge reduces Mercury output; Minerals/Components are Mercury imports. A source label is not an additional inventory or route simulation.
- Stock debit alone is insufficient: prove actual Dyson/other production capacity changes under approved competing claims. Do not invent per-panel ore costs or universal capacity ratios to fake this result.
- D2 governs mandatory shortfall and Mars/Venus competition. Adopt deterministic priority/tie handling only after approval; array iteration order cannot arbitrarily starve Venus. Preserve residents and nonnegative resources.

## 05C — atomic command funding

- Replace old preset/Industry discount quotes in [colonization-economy.ts](../../../../src/app/core/systems/colonization/colonization-economy.ts) with `quoteColonyPopulationCost()` showing total tonnes, usable local supply/reserves and uncovered imports.
- Authored starting per resident costs: Food 0.4, Minerals 1, Components 0.3; tier cost multipliers 1/1.3/1.7/2.2. Distinguish first-year settlement support from ordinary recurrent consumption; D2 decides overlap/payment moment.
- Extend [root facade](../../../../src/app/core/services/game-state/colonization-state.facade.ts) with one atomic funding reducer returning updated colony reserves/settler reservation/Mercury claims or no change with typed blocker. Costs settle once for founding, population investment and secondary activation.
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
- Gate unavailable: finish only 05A or pure mapping contracts/tests. **Do not enable an unpaid economy or guessed resource/capacity conversion.** Record unresolved approval in TODO only if implementation work has begun and is genuinely deferred.
- Run focused tests, full one-shot tests and build after each slice. Update core/mercury maps; preserve unrelated moon/terraforming integrations.