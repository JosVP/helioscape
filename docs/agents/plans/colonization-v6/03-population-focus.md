# 03 — population progression, tiers and secondary focus

**Owner:** developer; tester owns conservation/rounding cases. **Depends on:** [01](01-contracts-state.md), characteristic resolver from [02](02-geography-reach.md). **Gate:** D3 for secondary output cap and D7 for landing-tier treatment; D2 governs funding and resident shortages. Cloud population rules and fixed zero-star capacity are approved.

## Latest acceptance reconciliation — 2026-12-17

Plan03's approved population rules are implemented across live annual growth, funded arrivals,
secondary allocation, current tier readers, debug overrides, milestone history and exact save/hydration.
Annual state matches across stepped years with reset/hydration and coalesced catch-up. Zero-star
capacity and normal tier thresholds use the approved fixed value; zero matching stars still produce
zero output. Ordinary zero-star founding uses the usual reach/site/funding rules; shared imports and
the D2 shortage rule apply. The approved growth curve slows percentage growth as population rises,
while absolute yearly additions may rise; large increases come from allocated settlers.

Verification: `npm test -- --no-watch` passed **529 files / 4,260 tests**; `npm run build` passed.
Build output includes the known AI/POC geography release notice and a 66-byte SCSS budget overage.
The dated implementation bullets below are historical development notes; older "prepared" or
"incomplete" statements are superseded by this latest acceptance reconciliation.

## Implementation status — 2026-11-22

- **Prepared Slice 1:** new strict tier/growth query contracts and isolated positive-star kernels consume
	supplied tuning. Tier thresholds use exact shortest-decimal products before inclusive ceiling; finite
	positive fractional soft capacity is valid, resident counts remain safe integers. Growth uses latest
	population with explicit base/ease/exponent/focus/role parameters; no live rates or role policy invented.
- **Prepared Slice 2:** activation preserves primary residents and fixes target `ceil(P/2)` once; funded
	supplied increments fill then use BigInt carry thirds. Readonly eligibility/allocation views, exact-reference
	rejection, precision/conservation and JSON checkpoint specs match Plan01's complete-history validator.
	`fundingConfirmed` is a pure precondition, not a resource quote/debit or live authorization.
- **Slice 3 partially integrated:** natural growth and funded transport arrivals apply residents
	through `allocatePopulationIncrement()`; direct local development commitments are unsupported and
	no longer part of the v6 record contract. Eligible ordinary secondary activation uses canonical
	reserve-first quotes and atomic root commits. Exact state/save cutover remains incomplete. Ordinary
	panel development targets and debug threshold controls use shared v6 tier thresholds; cloud tiers
	use a separate read-only kernel and do not grant ordinary command permissions.
	Zero-star gameplay activation remains a separate gate; live Highly Developed facts are covered below. Deferred
	work stays in [TODO](../../TODO.md).
- **Read-adapter continuation — 2026-12-14:** ordinary settlement tier labels in the panel, Venus
	transition view and orrery derive from current projection, purpose-tagged mock region size and
	prepared tuning. Cloud tier labels use authored Venus population thresholds; missing size data remains
	an explicit gate for ordinary tiers, with no prototype population fallback. This read path does not
	activate annual tier events, secondary focus actions or save history.
- **Debug population adapter — 2026-12-14:** population overrides now rebuild secondary allocation
  from its fixed activation baseline through the shared increment kernel. Overrides below that
  baseline are rejected; this debug-only path does not activate unfunded natural growth. Focused
  reducer validation: **1 file / 5 tests**; production build passed.
- **Ordinary tier consumers:** panel development targets and debug threshold controls now derive the
  next threshold from the current ordinary v6 tier result and shared capacity factors. Cloud
  development targets remain gated; separate cloud tier reads do not activate annual tier events or
  Venus transition eligibility.
- **Annual growth display:** ordinary settlement detail now quotes the same authored v6 natural-growth
  kernel used by annual settlement; cloud detail uses the approved cloud growth curve and capacity.
- **Descent tier alignment:** Venus transition planning/execution no longer imposes the legacy
  Established population floor; D7-approved population/destination-derived tier treatment remains.
- **Funded runtime continuation — 2026-12-15:** natural-growth proposals, funded development and
  target-bearing arrivals apply through the shared population-increment kernel; population debug
  overrides preserve the secondary activation baseline. Direct unfunded founding/development and
  cloud-project mutation paths fail closed.
- **Secondary-focus controls — 2026-12-15:** eligible ordinary settlements now show authored focus
  choices and canonical local-reserve/import/Mercury quotes. Activation uses the existing command
  boundary and atomic root revalidation; insufficient Mercury resources disable the action. Cloud
  and ineligible environments remain unavailable. Focused panel validation: **2 files / 12 tests**.
- **Annual Highly Developed activation — 2026-12-15:** the annual root records each ordinary
  settlement's first qualifying year in exact per-planet saved milestone history and atomically
  queues its authored occurrence. Same-template settlements retain distinct identities; hydration
  preserves pending occurrences, and deleting a pending event cannot replay its saved achievement.
  Focused coverage passed **10 suites / 103 tests**; annual equivalence passed **2 tests**.
- **Full-save annual equivalence — 2026-12-15:** stepped years with reset/hydrate after each tick
  now compare the exact serialized state against coalesced catch-up; all persisted state matches
  except volatile save timestamp metadata. Focused equivalence: **2 tests passed**.
- **Cloud population activation — 2026-12-15:** annual cloud growth and the read-only cloud tier now
  use approved Venus thresholds, fixed 3-star growth, the 973,750 hard cap and incoming-bed reservations.
  Stepped years with reset/hydrate match coalesced catch-up, including cloud population and fractional
  progress; growth stops at the remaining capacity after incoming reservations. This does not enable
  cloud founding, descent or secondary focus. Existing cloud production uses its approved fixed traits
  and population tier. Focused annual-equivalence validation: **1 file / 2 tests passed**.
- **Legacy development-record removal — 2026-12-15:** removed the unsupported tier-based
  `DevelopmentCommitment` record and unreachable local funded-command reducer. Existing-settlement
  arrivals use the shared allocation kernel; a regression covers four one-resident arrivals and
  saved secondary split remainder. Focused cutover validation: **9 files / 83 tests**; full suite
  **478 files / 3,910 tests**, production build passed.
- Venus civilization/terraform awards use completed Europa impact and operational mirror state through
  the annual root, as specified by Plan09.
- Remaining: coordinated v6 tier/state cutover and wider skipped-year/hydrate/reset acceptance. Cloud
  remains single-focus while aloft; descent and cloud runtime adapters remain owned by Plan07. Human-authored
  geography remains a release replacement.
- **Verification:** 15 focused suites / 320 tests; full 287 suites / 2,225 tests; production build passed;
	editor diagnostics and Plan03 source hygiene/200-line checks clean. Browser checks unavailable.
- Latest shared verification after the Plan01/03 cutover: full **478 files / 3,910 tests** and
  production build passed (2026-12-15).
- Durable scope/API/schema/next-plan record: [03-handoff.md](03-handoff.md).

## Goal

One deterministic population-increment kernel serves natural growth and arriving allocated settlers. Primary focus is permanent; a single different secondary focus adds capacity without moving existing residents.

## Slice 1 — tiers and growth

- Refactor [colonization-growth.ts](../../../../src/app/core/systems/colonization/colonization-growth.ts) into focused growth and tier modules. Derive soft capacity = Habitability stars × 750,000, with authored 15/40/75% tier thresholds. Pioneer/Established/Developed/Highly Developed output modifiers are 0.6/0.8/1/1.2.
- **Addendum 2 reconciliation prepared:** [10-C](10-c-population-production-scale.md) uses Habitability
	× editable baseline × [10-B](10-b-region-size-catalog.md)'s area multiplier for positive stars and
	the approved fixed 250,000 sealed capacity at zero stars. Shared thresholds use exact area-scaled
	factors or the authored fixed value; the live state/save cutover remains pending.
- Replace absolute 100k/450k/1.5m **plus investment-count** tier gates; do not retain paid investment count as a hidden v6 requirement. Population injections can still be investment actions, but reaching a tier is not another separate upgrade purchase.
- Use soft capacity only for diminishing efficiency, never a hard growth cap. Handle eligible zero-Habitability regions without divide-by-zero; exact early domed growth tuning is configurable, not a new breathable-air gate.
- Do not treat zero soft capacity as zero thresholds satisfied for every tier. D10 defines a fixed
	250,000 sealed-pioneer capacity at zero Habitability with normal 15%/40%/75% thresholds. Test
	below/at/above those positive resident thresholds; reaching them requires actual population, not
	automatic tiers, secondary unlocks or culture achievements.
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
- Secondary activation requests use the shared 05C funding quote and remain unavailable where the prepared eligibility gate rejects them; no free activation action or player UI selector is introduced here.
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