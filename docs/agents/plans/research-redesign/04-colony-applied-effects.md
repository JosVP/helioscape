# Plan 04 — Ordinary colony growth and production

**Depends on:** Plan 02. **Exit:** forecast, annual settlement and player-facing outcomes use
the same researched modifiers. 04A can ship on its own with the Dense Living Earth endpoint
from [Plan 06](06-culture-and-science-arcs.md). Do not release 04B's catalogue without
the matching Mercury quote changes in [03B](03-mercury-applied-effects.md).

**Status:** implemented with Plan 03B; focused and full regression checks and production build pass.
The 30 December mining-output
clarification is interpreted as the same +5% bonus for ordinary Minerals, alongside Components.

## 04A — Dense Living

- [Natural growth](../../../../src/app/core/systems/colonization/colonization-natural-growth.ts)
  and [annual growth input](../../../../src/app/core/systems/colonization/colonization-annual-growth-input.ts):
  derive a `1.05×` multiplier on the calculated ordinary Mars/Venus base growth rate before
  existing modifiers. Thread typed, validated JSON tuning and the researched capability from
  root state; do not add five percentage points or a new population stat. Reuse completion
  facts rather than adding a second unlock flag. Preserve capacity pressure, whole resident
  credits and the saved fractional remainder; leave cloud, Terminator and outpost paths unchanged.
- [Current growth](../../../../src/app/core/systems/colonization/colonization-current-growth.ts),
  [panel state](../../../../src/app/features/planet-panel/colonization/colonization-panel-state.service.ts)
  and [debug snapshot](../../../../src/app/core/systems/colonization-debug.service.ts):
  use the same inputs/formula as annual growth. Keep existing whole percentage formatting
  and “less than 1%” handling; whole increases still carry the unseen fraction. Do not
  read today's tech state for a historical annual result.
- [Research tracks](../../../../public/data/research-tracks.json): one Dense Living node after
  Habitat Architecture. Add the Earth event/compact-city outcome in the same playable slice.
  No faction exclusion. Check baseline vs benefit at 100 and 300 years and years-to-development
  thresholds with representative capacity/pressure profiles; document the measured deltas before
  approving balance, not just a single-year multiplication.

## 04B — Molecular Fabrication and Food Synthesis

- [Colony economy tuning](../../../../public/data/colonization/economy.json) and its typed
  contract: author and validate the three `1.05×` research coefficients independently. Molecular
  Fabrication affects Minerals from ordinary Mining and Components from ordinary City production; Food Synthesis affects Food
  from ordinary Agriculture. Apply to the matching role's production, following the existing
  primary and capped-secondary policy; preserve the cap and use one calculation in both cases.
  No imported-tonnage, cloud-output, Terminator or isolated-outpost-demand bonus. Mercury invoice
  savings are separate from this local-output benefit.
- [Ordinary production](../../../../src/app/core/systems/colonization/colonization-production.ts),
  [annual input](../../../../src/app/core/systems/colonization/colonization-annual-input.ts),
  [year processor](../../../../src/app/core/systems/colonization/colonization-year-processor.ts),
  [root colonization facade](../../../../src/app/core/services/game-state/colonization-state.facade.ts)
  and [economy snapshot](../../../../src/app/core/systems/colonization/colonization-economy-snapshot.ts):
  share researched inputs for growth and production, including the root's commit-time
  recomputation. Modify yield before existing whole-unit credit/carry; leave
  [annual import settlement](../../../../src/app/core/systems/colonization/colonization-annual-economy.ts),
  reserves, funding order, 120% capacity rule, and annual demand aggregation unchanged.
  Research finishing in the annual research step applies at that year's later annual economy
  step, not to earlier years in catch-up. Verify this with real research, not seeded final flags.
- Release Atomic Sorting with authored scientific outcome and its two real applications:
  Circular Earth ([Plan 06](06-culture-and-science-arcs.md)) and Molecular Fabrication
  with 03B + 04B. Then Food Synthesis (also needs Automated Food Systems) with its Earth
  event and actual local output. Leave autonomous habitat equipment to its project consumers.

## Verification

Growth, matching-role production, capped secondary output, ordinary-vs-cloud boundaries,
current coverage, real timed research completion, fractional carry and stepped/hydrated/coalesced
annual processing are covered. Earth outcome visibility is tested from completed research facts,
independent of event acknowledgement. Placeholder artwork was inspected directly. Full in-game
manual playthrough was not part of this verification; no implementation blocker remains.

### Measured Dense Living balance

Starting with 100,000 ordinary Agriculture residents, medium region size, sufficient yearly
support and unchanged 1/3/5-star capacity/pressure, whole-resident carry gives:

- 1 star: year 100, 130,905 versus 132,641 (+1.3%); year 300, 217,499 versus 225,555
  (+3.7%). Developed at year 436 versus 416; Highly Developed at 729 versus 694.
- 3 stars: year 100, 146,922 versus 149,715 (+1.9%); year 300, 303,395 versus 319,514
  (+5.3%). Developed at 642 versus 611; Highly Developed at 872 versus 831.
- 5 stars: year 100, 162,294 versus 166,181 (+2.4%); year 300, 402,564 versus 429,360
  (+6.7%). Developed at 636 versus 606; Highly Developed at 827 versus 787.

These are growth-only comparisons, not guaranteed campaign dates: food/material funding and
terraforming can change actual outcomes. The +5% rate stays modest under all three pressure
profiles; no coefficient reduction is indicated by these measurements.

- Extend `colonization-natural-growth.spec.ts`, `colonization-production.spec.ts` and
  `colonization-secondary-production.spec.ts` for matching-role/capped-secondary boundaries,
  exact unrounded rate changes and unaffected populations/outputs. Add focused production
  carry, research completion boundary, and stepped vs hydrated/coalesced assertions to
  `colonization-annual-equivalence.integration.spec.ts`.
- Run `npm test -- --watch=false --include='**/colonization-natural-growth*.spec.ts' --include='**/colonization-*production*.spec.ts' --include='**/colonization-annual-equivalence.integration.spec.ts'`
  and build. In playtest compare annual local coverage and funded imports for the same colony
  before/after completions; no effect before completion or hidden backfill. Inspect Dense
  Living's growth and Earth outcome without requiring a particular land-use decision.
