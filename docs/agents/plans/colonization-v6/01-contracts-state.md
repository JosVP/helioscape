# 01 — typed contracts, root state and exact persistence

**Owner:** developer; reviewer checks schema/state invariants. **Depends on:** [architecture review](README.md). No approval needed to remove legacy save compatibility; it is forbidden already.

## Current status — 2026-12-17

The coordinated state and exact-save cutover is complete for approved POC paths. See the latest
verification in the [programme index](README.md) and remaining work in [TODO](../../TODO.md).
The following dated checkpoints describe earlier implementation stages.

## Implementation history — 2026-12-14 to 2026-12-17

- Typed contracts, discriminated resident state, exact save/hydration validation and loaded-catalog reference checks are active. Explicit ordinary focus selection, POC cloud-site selection, and cloud/descent reach revalidation now use those current records.
- Full suite: **439 suites / 3,731 tests passed**; optimized production build and the AI/POC data preflight passed.
- Plan01's coordinated runtime cutover is **not complete**: population progression/secondary focus and production/reserve activation remain owned by Plans03–04, with funding/transport and broader Venus/UI adapters still dependent on later plans. Keep the exact state cutover tracked in [TODO.md](../../TODO.md); do not claim Plan01 complete from passing tests alone.
- Latest shared verification after subsequent colonization work: full **443 files / 3,786 tests**
  and production build passed (2026-12-14). The derived tier read adapter and analytical settler
  dispatch timing do not satisfy Plan01's coordinated save/runtime cutover.
- **Annual runtime follow-up — 2026-12-14:** annual ordinary production, demand, reserve settlement,
  paid routine imports, support offsets and funded natural-growth population updates now run through
  the colonization owner and root state commit. Current fractional production/growth remains in the
  exact settlement progress fields; funded founding completions create required support receipts.
  Natural births retain the approved no-upfront-charge/no-affordability-gate rule; unpaid annual
  import needs remain visible and do not block births. This does not complete Plan01: focus progression,
  secondary activation funding, target-bearing transport, broader debug/UI adapters and hydrate/
  skipped-year/reset acceptance remain open. Latest suite: **447 files / 3,802 tests passed**;
  production build and POC-data validation passed.
- Human-authored production geography remains a release replacement and does not block the POC implementation.
- **Funded transport continuation — 2026-12-15:** shared-pool target allocations, paid flights,
  arrival/support receipts, save ownership checks and the target-selection UI are active. Unfunded
  direct founding/development and cloud-project mutations are rejected at root boundaries. This
  closes the Plan06 transport dependency, not Plan01: population/tier activation, secondary-focus
  controls, annual funding equivalence and exact skipped-year/hydrate/reset acceptance remain tracked
  in [TODO.md](../../TODO.md).
- **Resident discriminant round-trip — 2026-12-16:** one live root save/reset/hydration regression
  now preserves ordinary, cloud, Terminator and research-outpost records together with their loaded
  region/site/route/project owners. Focused test passed; broader coordinated annual and reset
  equivalence remains open.
- **Plan01 coordinated runtime cutover complete — 2026-12-17:** save-schema validation rejects
  mismatched root population totals; reset and hydration synchronize ordinary/cloud settlements,
  Terminator cities and research outposts without mutating input. Focused Plan01 coverage passed
  **9 files / 80 tests**, plus the all-discriminant aggregate regression (**1 file / 1 test**).
  Full suite passed **528 files / 4,258 tests** and production build passed. Direct
  `GameStateService.hydrate()` preserves synchronization for in-memory/debug callers, while the
  persisted save boundary remains strict. Remaining Plans02–04 gameplay gates and human-authored
  release geography remain tracked in [TODO.md](../../TODO.md).

## Implementation handoff — 2026-11-22

- Slice 1 contract preparation implemented: focused ordinary/cloud, economy, milestone, site and optional special-project contracts with pure unknown-input validators. Secondary records validate `ceil(P/2)` fill followed by cumulative remainder-carry thirds, matching the documented rounding convention in [03](03-population-focus.md).
- Slice 2 **data preparation only** implemented: required [contract manifest](../../../../public/data/colonization/contracts.json), split economy/profile/focus definitions and immutable typed lookup APIs. Manifest is separate from active shared tuning so no prototype values or config/save shapes change.
- No schema/runtime activation: current state initialization, save validation, simulation, cloud/descent factories, debug and founding UI remain on the existing exact contract. New definitions are not gameplay unlocks or funded v6 coverage.
- Verification: focused colonization/data suites **39/39, 332/332 tests**; full one-shot suite **259/259, 1,644/1,644 tests**; production build passed. Editor diagnostics and patch whitespace checks are clean. No visual changes or browser verification in this preparation slice.
- Remaining activation and dependent gates are tracked solely in [TODO.md](../../TODO.md#colonization-v6--coordinated-contract-and-runtime-activation). This plan's slice 2 state/UI changes and slice 3 must land with their owning runtime adapters, never as command stubs or a partial save cutover.

## Goal and approach

Separate focus from location and special projects without replacing the root signal store. Define the contracts used by later plans; implement in small compile-green slices, not one large model rewrite. Proposed module paths below are new files, not existing APIs.

**Preparation vs activation:** slices 1/2 may add unused new contracts/catalogs and pure tests. Keep active types/config/save/runtime unchanged until every simulation, cloud project, Venus transition, debug factory and UI consumer is ready. Slice 3 is one atomic active-schema/runtime cutover coordinated with 02/03 and the minimum 07/10 adapters; merge it with 05/06 if no usable paid intermediate runtime exists. This is not a dual save-format or migration strategy.

## Slice 1 — definitions and read contracts

- Prepare focused state, request and definition modules beside [colonization.model.ts](../../../../src/app/core/models/colonization.model.ts). Keep unused new contracts separate until activation; then split/replace the active model and retain a named-export routing barrel, not legacy serialized aliases.
- New model modules under the same directory: colonization-settlement.model.ts, colonization-economy.model.ts, colonization-milestone.model.ts, colonization-site.model.ts. Each <200 lines.
- Define `SettlementFocus`, ordinary/cloud discriminated records, `SecondaryFocusAllocation`, `ColonyResourceAmounts`, `PlanetEconomySnapshot`, `CivilizationCondition` and a nullable achievement record. Food/Minerals/Components are domain quantities measured in tonnes, **not added Mercury streams**.
- Ordinary records have required region ID and primary focus; cloud records have required authored site ID and Agriculture/City focus. Keep common identity/population metadata small. Terminator/outposts have separate planet-owned records; do not let optional ordinary fields make them tiered.
- `SecondaryFocusAllocation` stores secondary role, assigned secondary population, activation-time primary population and deterministic split remainder. Derive primary = total − secondary. No population allocation setting.
- Cloud tier/secondary permissions and the separate survival treatment remain explicit D10 gates.
  Ordinary zero-Habitability regions use the approved fixed sealed-pioneer capacity of 250,000 and
  normal tier thresholds, independent of region area; ordinary regional secondary fields must not
  become required cloud state by accident.
- Persist reserve amounts, nullable civilization/terraforming achievements with year/profile, and first Highly Developed years keyed by ordinary settlement ID. No redundant annual balances or current eligibility booleans. Store only project/operation facts needed to resume.
- Split [colonization-config.model.ts](../../../../src/app/core/models/colonization-config.model.ts); replace the old score configuration with resource rates/star multipliers, tier thresholds and independently authored profile targets.

## Slice 2 — data validation and authoritative initialization

- Extend [shared tuning](../../../../public/data/colonization/shared.json) through smaller manifest-loaded files: economy.json, profiles.json, settlement-focuses.json. Preserve existing starting grants/unlock IDs; do not insert speculative approved values for D1–D9.
- Update [colonization catalog](../../../../src/app/core/services/data/colonization-data.catalog.ts), [loader](../../../../src/app/core/services/data/game-data-loader.ts) and [DataService](../../../../src/app/core/services/data.service.ts) only with typed immutable lookup APIs. Load all required definitions before state creation.
- Split [colonization.validation.ts](../../../../src/app/core/models/colonization.validation.ts) into focused definition/site/economy/reference validators. Validate finite nonnegative quantities, unique IDs, required profile targets, role permissions and special-record invariants. Optional approval-dependent content may be absent; malformed content must not silently default.
- Update [state reducer](../../../../src/app/core/services/game-state/colonization-state.reducer.ts): exact initial objects, explicit authored focuses on seeds/new commitments, zero initial stocks unless approved authored starting supply says otherwise.
- Expand [state facade](../../../../src/app/core/services/game-state/colonization-state.facade.ts) through focused reducer composition, not another deep inheritance layer. Suggested command contracts: `commitColonyFunding()`, `applyColonizationAnnualResult()`, `setSettlementLaunchAllocation()`; add only when the owning plan implements them.
- Include the minimal processed-input baseline/pending timestamped boundaries required by 05A in the exact state contract at activation; don't copy derived annual display values or create an unlimited action journal.
- Keep existing panel usable: founding request/draft needs explicit selected focus in this slice, not an automatically selected “balanced” focus. A required unselected draft may block submit until player picks. Retire the obsolete score display rather than label it as coverage.

## Slice 3 — exact save cutover

- Update [save-colonization-schema.ts](../../../../src/app/core/services/save-colonization-schema.ts) with strict discriminated shape validators and finite/count constraints; split nested validators if necessary. No missing-field defaults, versions, migrations or old-type fallbacks.
- Update [serialization](../../../../src/app/core/services/game-state/game-state-serialization.ts), [hydration](../../../../src/app/core/services/game-state/game-state-hydration.ts), [factory](../../../../src/app/core/services/game-state/game-state.factory.ts) and state fixtures together. Static definitions/adjacency/geometry are not serialized.
- Cut over all active constructors together: [simulation](../../../../src/app/core/systems/colonization/colonization-simulation.ts), [cloud reducer](../../../../src/app/core/services/game-state/cloud-settlement-state.reducer.ts), [Venus transition reducer](../../../../src/app/core/services/game-state/venus-transition-state.reducer.ts), cloud service/request factories, debug controls and panel actions. No old `SettlementState` producer may survive with missing focus/site/discriminant fields.
- Aggregate population sums ordinary/cloud settlements plus commissioned Terminator residents and outposts; excludes unborn projects, Earth reserve, queued settlers and in-flight settlers. Sync through one root mutation boundary, including debug actions/reset/hydrate.
- Revalidate referenced IDs against loaded current catalogs at the persistence/domain boundary. Distinguish valid pending target reservations from occupied settlement regions.

## Tests and acceptance

- Extend [persistence tests](../../../../src/app/core/services/game-state/colonization-state-persistence.spec.ts), [save-schema tests](../../../../src/app/core/services/save-schema.spec.ts) and new model/data validation specs.
- Exact round-trip of every discriminant; malformed focus/region/site, secondary >total, negative stock, invalid module count and duplicate reserved target are rejected.
- Reset creates exact new shape; serialize/hydrate does not mutate the input or replay a funded operation. Cross-system Mercury/moon/terraforming state remains unchanged.
- Population synchronization covers every record type; research still reads aggregate population.
- Each slice updates all affected fixtures and compiles; never weaken strict types to keep old tests passing.
- Run focused specs, full one-shot tests and build per [shared verification contract](README.md#verification).

## Scope guard / handoff

No economy runtime, new transport rules, Terminator mechanics or outpost unlocks here. Contract scaffolding for approval-dependent records must not make those features available. Handoff: exact API/model inventory, changed schema fields, fixture updates and remaining approval gates. Update core/models domain maps when public files move.