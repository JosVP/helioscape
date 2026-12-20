# 10-C handoff — shared capacity and production reconciliation

## Status and authority

Prepared implementation complete **2026-12-11**; zero-star capacity decision and follow-up validation
completed **2026-12-12**. Read [10-C plan](10-c-population-production-scale.md),
[10-A handoff](10-a-handoff.md), [10-B handoff](10-b-handoff.md) and source below; not old transcripts.
Approved D3 derives ordinary secondary potential internally. Positive-star Habitability determines
every ordinary focus's capacity. Size changes capacity, not direct per-resident productivity.

**No persisted size facts/save changes/live cutover.** No new signals, timers, effects, root mutations,
paid commands, funded annual scaffold, migrations, renderer changes or assets. Sample facts remain
preparation, never geography/founding permission. Existing prototype gameplay remains unchanged.

2026-12-12 follow-up: user approved fixed zero-star capacity; 18 focused specs / 313 tests passed,
production build passed, and `git diff --check HEAD` passed. Full suite and browser visual review were
not rerun.

## C1 — sole capacity and exact thresholds

New [capacity model](../../../../src/app/core/models/colonization-population-capacity.model.ts),
[guard](../../../../src/app/core/models/colonization-population-capacity.validation.ts) and
[kernel](../../../../src/app/core/systems/colonization/colonization-population-capacity.ts):

- `OrdinaryPopulationCapacityQuery` requires `planetId`, `regionId`, `habitabilityStars` and
  `regionSize: PreparedRegionSizeRead`; optional nullable `populationTuning` explicitly gates absence.
- `resolveOrdinaryPopulationCapacity(input: unknown)` returns shared positive `softCapacity` and
  original `{ habitabilityStars, perStarCapacity, sizeMultiplier }`, or explicit failure.
- [Size envelope guard](../../../../src/app/core/models/colonization-region-size-read.validation.ts)
  owns `isPreparedRegionSizeRead()` and matching owning-query identity checks. Strict descriptors,
  purpose and inner read validate before availability; foreign/malformed input rejects `invalid_input`.
  Unavailable size yields `region_size`, never multiplier one or Medium. Ready real-unavailable rejects.
- Capacity is guarded multiplication of all three original factors, allowing fractional capacity and
  recovering representable extreme products; actual residents remain safe whole integers.
- [Tier model](../../../../src/app/core/models/colonization-tier.model.ts),
  [guard](../../../../src/app/core/models/colonization-tier.validation.ts) and
  [kernel](../../../../src/app/core/systems/colonization/colonization-tier.ts) require size facts.
  `getOrdinarySoftCapacity(query)` delegates; old `(stars, tuning)` signature removed. Ordinary ready
  tier retains `capacityFactors`; settlement identity supplies planet/region for the shared resolver.
- [Population math](../../../../src/app/core/systems/colonization/colonization-population-math.ts)
  requires `ceilPopulationThreshold(stars, perStarCapacity, ratio, sizeMultiplier)`. Multiply four
  original shortest-decimal factors with BigInt, then ceil once; do not pre-round derived capacity.

**Zero-star edge, resolved 2026-12-12:** user approved fixed sealed-pioneer capacity **250,000**
regardless of region size, with normal 15%/40%/75% thresholds. Authored JSON supplies this capacity;
the resolver still validates region identity, but unavailable size does not gate zero-star capacity.
Positive-star size remains required. Cloud development and Terminator fixed/special capacity remain
separate.

## C2 — fractional growth, production and assignment

- [Growth model](../../../../src/app/core/models/colonization-natural-growth.model.ts),
  [guard](../../../../src/app/core/models/colonization-natural-growth.validation.ts) and
  [kernel](../../../../src/app/core/systems/colonization/colonization-natural-growth.ts) require identity
  and size. `getNaturalGrowthIncrement()` uses latest whole population and the same shared capacity.
- [Authored tuning](../../../../public/data/colonization/natural-growth.json) has exactly
  `baseAnnualGrowthRate: 0.005`, `baseGrowthEase: 0.65`, `habitabilityEasePerStar: 0.1`.
  Explicit caller tuning, validated in tests; no startup/manifest registration or live replacement.
  Removed `growthByFocus`, `diminishingExponent`, `roleModifier`; no legacy aliases.
- Annual rate is `baseRate * (baseEase + stars * perStarEase) / (1 + sqrt(population / capacity))`.
  Focus-neutral, no birth fee, funding gate or hard cap. Recover square-root pressure when quotient
  overflows but pressure is representable. Dimensionless denominator permits normal IEEE rounding;
  genuine economic product underflow/overflow still rejects explicitly.
- Growth proposal and production retain fractional progress. Checkpoint stress tests carry fractions
  across JSON snapshots and credit only completed whole residents. This is test-only carry, not a new
  runtime persisted remainder; eventual coordinated integration owns real carry and exact chronology.
- [Production model](../../../../src/app/core/models/colonization-production.model.ts),
  [query guard](../../../../src/app/core/models/colonization-production.validation.ts), result guards and
  [settlement production](../../../../src/app/core/systems/colonization/colonization-production.ts)
  require matching size and remove supplied settlement-level `secondaryRegionalPotential`.
- New [role-potential model](../../../../src/app/core/models/colonization-regional-role-potential.model.ts),
  [guard](../../../../src/app/core/models/colonization-regional-role-potential.validation.ts) and
  [kernel](../../../../src/app/core/systems/colonization/colonization-regional-role-potential.ts) own
  `getRegionalRolePotential()`: shared capacity × base role rate × matching-star modifier × current
  tier modifier. Settlement production derives it; secondary cap applies `min(assigned, 0.5 * full)`
  once. No second size factor. Low-level dimensioned role/cap seam remains for arithmetic tests.
- [Role production](../../../../src/app/core/systems/colonization/colonization-role-production.ts)
  returns zero for zero matching stars; no one-star fallback or focus change. Equal population,
  traits and tier give identical primary per-resident output across sizes.
- [Secondary activation](../../../../src/app/core/systems/colonization/colonization-secondary-focus.ts)
  and its model/guard forward size to tier. Underwater explicitly rejects `underwater_single_focus`;
  Mining separately remains unavailable. No activation-time split/history/2:1 remainder changes,
  no area/tier-driven worker reassignment. Allocator still accepts whole completed increments only.

## C3 — consumer and annual audit

Non-spec source search confirmed all callers, not just the plan's suggested paths:

- Shared capacity: tier's soft-capacity helper and ordinary tier; growth kernel delegates directly.
  `getOrdinarySoftCapacity()` and `getNaturalGrowthIncrement()` have no live production callers.
- `getOrdinarySettlementTier()` is called by settlement-tier dispatch. Its four-factor exact ceiling
  is the sole non-spec `ceilPopulationThreshold()` caller.
- `getSettlementTier()` callers are secondary activation, settlement production,
  [milestone evaluation](../../../../src/app/core/systems/colonization/colonization-milestone.ts) and
  [Highly Developed proposal](../../../../src/app/core/systems/colonization/colonization-highly-developed.ts).
  Every ordinary call forwards matching `regionSize` and the same tuning/trait facts.
- [Economy snapshot](../../../../src/app/core/systems/colonization/colonization-economy-snapshot.ts)
  is the sole non-spec settlement-production caller; each row forwards its required envelope.
  [Economy query model](../../../../src/app/core/models/colonization-economy-query.model.ts) and guards
  reject foreign size/removed potential; result guards and snapshot/service specs reconciled directly.
- Settlement production is the sole non-spec `getRegionalRolePotential()` caller. Derived potential
  enters low-level secondary production internally; no authored settlement/economy potential remains.
- Economy/milestone service facades remain stateless supplied-query readers. UI preparation validates
  nested economy/milestone queries; it does not synthesize capacity or authoritative size. Updated
  [UI fixtures](../../../../src/app/features/planet-panel/colonization/colonization-preparation.spec-helpers.ts)
  carry explicit matching envelopes; actual region-scale presentation belongs to 10-D.
- [Reserve interval model](../../../../src/app/core/models/colonization-reserves.model.ts) consumes
  already-snapshotted interval rates, not a missing funded annual row builder. No contract change needed.
- [Live simulation](../../../../src/app/core/systems/colonization/colonization-simulation.ts),
  [year processor](../../../../src/app/core/systems/colonization/colonization-year-processor.ts) and
  prototype service/output/growth owners remain unchanged. They do not invoke this prepared economy.
  **No funded annual economy query exists.** A future funded query must carry identical size/capacity
  row facts; no unused scaffold added here. Opening interval output/need stays distinct from closing
  births/arrivals and future forecasts.

Fixtures updated directly in population, production/consumption, secondary-focus and economy helper
modules; kernel/model/result/service/UI preparation and Venus stress specs updated, not compatibility
adapters. [Model barrel](../../../../src/app/core/models/index.ts) exports new capacity/potential models.
Owning [core map](../../../code-map/core-state-and-data.md) and
[model/data map](../../../code-map/models-and-static-data.md) route public changes.

## Review corrections and verification

Reviewer found four source bugs; all corrected with targeted regressions, re-review clear:

1. Recover original-factor capacity multiplication instead of losing a recoverable subnormal term.
2. Recover square-root growth pressure from overflowing ratio; avoid false denominator absorption gate.
3. Milestone spin must be primitive string; hostile coercion/accessors never invoked.
4. Highly Developed history records `__proto__` as own permanent property, preserving no-replay behavior.

Verification on 2026-12-11, separate direct visible commands:

- Focused models/kernels/economy/UI preparation: **128 suites / 1,722 tests passed**.
- `npm test -- --watch=false`: **393 suites / 3,385 tests passed**.
- `npm run build`: **passed**.
- Editor diagnostics: no errors in changed model/kernel/colonization UI domains.
- `git diff --check`: passed. Reviewer counted all 102 changed/new code/spec files ≤200 lines,
  maximum 167. Existing staged earlier work preserved; no staging, commit or reset requested/performed.
- No known failing specs. Browser visual verification not performed; no UI rendering changed here.

## Remaining approvals and exact next chat

Zero-star area treatment is resolved; chronology/funding/real geography/runtime gates remain in
[TODO](../../TODO.md) and owning decision documents. D3 is implemented, not a remaining potential
approval gate. No live runtime or save-schema cutover was performed.

Next **[10-D — prepared region-scale UI](10-d-region-scale-ui.md)**, then 10-E, then Plan11 preparation.
First read this handoff, B catalog/C capacity source, the
[preparation model](../../../../src/app/features/planet-panel/colonization/colonization-preparation.model.ts),
[preparation guard](../../../../src/app/features/planet-panel/colonization/colonization-preparation-guard.ts),
[detail model](../../../../src/app/features/planet-panel/colonization/colonization-panel-detail.model.ts) and
[actual prepared-detail component](../../../../src/app/features/planet-panel/colonization/colonization-prepared-detail.component.ts).
10-D adds required discriminated scale facts and pure current/projected shared-capacity reads, honest
Small/Medium/Large and whole-resident estimates; no prototype adapter, paid action or save cutover.