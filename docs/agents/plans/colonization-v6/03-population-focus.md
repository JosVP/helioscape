# 03 — population progression, tiers and secondary focus

**Owner:** developer; tester owns conservation/rounding cases. **Depends on:** [01](01-contracts-state.md), characteristic resolver from [02](02-geography-reach.md). **Gate:** D3 for output cap, D7 for landing-tier treatment, D2 for live growth funding, D10 for zero-star/cloud development.

## Implementation status — 2026-11-22

- **Prepared Slice 1:** new strict tier/growth query contracts and isolated positive-star kernels consume
	supplied tuning. Tier thresholds use exact shortest-decimal products before inclusive ceiling; finite
	positive fractional soft capacity is valid, resident counts remain safe integers. Growth uses latest
	population with explicit base/ease/exponent/focus/role parameters; no live rates or role policy invented.
- **Prepared Slice 2:** activation preserves primary residents and fixes target `ceil(P/2)` once; funded
	supplied increments fill then use BigInt carry thirds. Readonly eligibility/allocation views, exact-reference
	rejection, precision/conservation and JSON checkpoint specs match Plan01's complete-history validator.
	`fundingConfirmed` is a pure precondition, not a resource quote/debit or live authorization.
- **Slice 3 not activated:** current prototype growth/investment tiers, simulation, root state, debug,
	UI and exact saves remain unchanged under the programme cutover rule. No Highly Developed event fact,
	free secondary action, cloud tier or zero-star policy added. Deferred work stays in [TODO](../../TODO.md).
- **Verification:** 15 focused suites / 320 tests; full 287 suites / 2,225 tests; production build passed;
	editor diagnostics and Plan03 source hygiene/200-line checks clean. Browser checks unavailable.
- Durable scope/API/schema/next-plan record: [03-handoff.md](03-handoff.md).

## Goal

One deterministic population-increment kernel serves natural growth and arriving allocated settlers. Primary focus is permanent; a single different secondary focus adds capacity without moving existing residents.

## Slice 1 — tiers and growth

- Refactor [colonization-growth.ts](../../../../src/app/core/systems/colonization/colonization-growth.ts) into focused growth and tier modules. Derive soft capacity = Habitability stars × 750,000, with authored 15/40/75% tier thresholds. Pioneer/Established/Developed/Highly Developed output modifiers are 0.6/0.8/1/1.2.
- **Addendum 2 reconciliation planned, not implemented:** [10-C](10-c-population-production-scale.md)
	replaces the baseline-only ordinary capacity contract above with Habitability × editable baseline ×
	[10-B](10-b-region-size-catalog.md)'s area multiplier, sharing exact thresholds across consumers.
	Zero-Habitability sealed-capacity size treatment is narrowly gated there; no implicit multiplier default.
- Replace absolute 100k/450k/1.5m **plus investment-count** tier gates; do not retain paid investment count as a hidden v6 requirement. Population injections can still be investment actions, but reaching a tier is not another separate upgrade purchase.
- Use soft capacity only for diminishing efficiency, never a hard growth cap. Handle eligible zero-Habitability regions without divide-by-zero; exact early domed growth tuning is configurable, not a new breathable-air gate.
- Do not treat zero soft capacity as zero thresholds satisfied for every tier. D10 must define those regions' sealed-pioneer tier/capacity behaviour before activation; test no automatic Highly Developed, secondary unlock or culture achievement from zero thresholds.
- Retain the existing positive diminishing-return curve where suitable, but parameterize it against new soft capacity and approved base natural growth. City focus and Habitability's growth contribution must be explicit, not inferred from any settlement having the old `surface` type.
- Pure `getNaturalGrowthIncrement()` returns a proposed increment; funding application belongs to 05. Do not add free unfunded live growth while claiming founding/growth costs are enforced.
- Keep growth anchors/checkpoints consistent with the last processed year. Avoid recalculating the entire founding-to-current population loop at every annual economy tick.

## Slice 2 — exact secondary accounting

- New colonization-secondary-focus.ts pure module: `activateSecondaryFocus()` validates Developed+, no existing secondary, different valid focus and funded activation. Preserve all current primary residents.
- Store activation-time primary population P, secondary population S=0 and split remainder; target = P/2. Never recompute target from later total population.
- `allocatePopulationIncrement()` fills secondary to activation target first. Any remainder after crossing target follows two primary shares to one secondary share; return new total/secondary/remainder with no loss or creation.
- Recommended integer convention: round odd activation target **up** once (`ceil(P/2)`); after fill, use remainder-carry thirds (`secondary = floor((increment + priorRemainder)/3)`, remainder modulo 3). This is an implementation rounding choice, document it in tests; cumulative secondary deviation from exact thirds stays <1 resident. Primary = total − secondary.
- Route incoming settlers and natural growth through this exact function. No separate UI population slider, third slot or primary respec. Underwater restrictions apply; cloud secondary eligibility is disabled pending D10, not inferred from its permitted primary roles. Never enable Mining where Minerals is zero.
- Output cap belongs to 04 and D3. The 2:1 split is population assignment, never a second 50% penalty.

## Slice 3 — state integration and events

- Update [simulation](../../../../src/app/core/systems/colonization/colonization-simulation.ts), [root reducer](../../../../src/app/core/services/game-state/colonization-state.reducer.ts), action requests and debug setters to use the same total/secondary mutation function.
- New secondary activation request/evaluation/result must use the shared funding quote in 05. Until available, expose explanation/read eligibility but not a free activation action.
- Remove tier purchase assumptions from [next-stage action rules](../../../../src/app/core/systems/colonization/colonization-economy.ts); replace development requests with population investment where appropriate.
- Ordinary/cloud distinctions must be exhaustive; Terminator is capacity-limited and tierless, outposts fixed-size. Large derived-tier changes from characteristics/descent must follow D7, not arbitrary demotion/promotion.
- Persist first Highly Developed achievement per settlement for 09; record on the first qualifying transition even when multiple years are processed together.

## Tests / acceptance

- Extend [growth specs](../../../../src/app/core/systems/colonization/colonization-growth.spec.ts), [simulation specs](../../../../src/app/core/systems/colonization/colonization-simulation.spec.ts) and add secondary-focus specs.
- Threshold below/exact/above each percentage, multiple stars, soft-capacity overflow and zero-star early case. No hard cap or population loss.
- Activation preserves existing residents; exactly one different role; tier/permission/funding failures mutate nothing.
- Below/at/crossing activation target, odd P, zero increments and repeated single residents; total conserved and thirds remainder survives save/load.
- Natural and arrival increments yield identical allocations for equal funded increments. Tier/identity events recorded once across skipped years/reset/hydrate.
- Pure growth equivalence tests use fixed environmental boundaries; economic equivalence waits for 05. Do not claim final-phase replay equals history without those boundaries.
- Run shared verification; update core/model maps when public modules/APIs change.

## Out of scope

Natural-loss events, focus conversion, manual primary/secondary allocation, third focus, finite ordinary population caps, unapproved secondary potential formula and unpaid activation/growth.