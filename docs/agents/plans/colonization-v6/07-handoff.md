# Plan 07 handoff — runtime continuation — 2026-12-16

Read this continuation with [Plan07](07-venus-environments.md) and [TODO](../../TODO.md). The
preparation details and next-plan instructions below are historical snapshots, not current runtime status.

## Current status — 2026-12-17

Plan07 is blind-approved for POC plan closure, including eligible-founding UI visual acceptance.
The eligible landing was not visually exercised; this is approval without visual inspection, not a
claim that a visual test passed. The user plans one full colonization playthrough and will provide
feedback; that feedback may reopen any item.

Human-authored Venus geography remains release content. Surface/coastal settlements use ordinary
secondary-focus rules; cloud and underwater settlements remain single-focus. The latest recorded
full validation passed **529 test files / 4,260 tests** and the production build on 2026-12-17.

## Runtime evidence — 2026-12-16

- Ordinary founding now uses the funded target-bearing transport record and current first-year
  support quote. Funds remain reserved on Earth until explicit launch; actual arrival creates the
  ordinary city and founding receipt. Focused integration: **8 tests passed**, including insufficient
  settlers/funding denial.
- Wild-path underwater descent now has live save/arrival/catch-up coverage. The integration reserves
  one destination against a competing descent, charges once, preserves identity/focus/capital, and
  compares stepped years with coalesced catch-up across committed and completed save round-trips.
- Both physical paths now complete surface, coastal and underwater descent through live transition
  planning, committed-save hydration, annual arrival, completed-save hydration and stepped/catch-up
  equality.
- Direct funded Venus founding now covers safe surface, coastal and underwater targets through
  unlock, landing, Earth allocation hydration, paid launch, arrival support receipt and exact save
  round-trip.
- Cloud founding/fabrication/arrival/catch-up integration is active as recorded in
  [Plan07](07-venus-environments.md). Existing-cloud funded arrival and the shared landing gate are
  also live.
- At this checkpoint, eligible-founding visual acceptance and final human-authored Venus sites/graph
  remained open. The visual item is now blind-approved for POC plan closure; authored geography stays
  release-only. Do not treat the original preparation-only status or its old “next plan” section as
  current runtime status.
- Current live-path validation: **2 focused descent files / 6 tests passed**; full suite **522 files /
  4,183 tests passed**; production build passed with expected POC-geography and settlement-detail
  style-budget warnings. Interactive browser inspection confirmed region selection and the live
  colonization panel; no settlements existed to inspect markers, links or local lights, and eligible
  founding was not visually exercised.
- Continue from [TODO](../../TODO.md), not the historical next-plan instruction below. No commit,
  push, deployment or history change.

## Historical preparation — 2026-11-22

## Files changed

30 new TypeScript files, grouped by responsibility:

- [Atmospheric wrapper](../../../../src/app/core/models/colonization-prepared-atmospheric-site.model.ts),
  [guards](../../../../src/app/core/models/colonization-prepared-atmospheric-site.validation.ts) and co-located spec.
- [Cloud claim](../../../../src/app/core/models/colonization-prepared-cloud-claim.model.ts) and
  [guards](../../../../src/app/core/models/colonization-prepared-cloud-claim.validation.ts);
  [build/arrival/completion model](../../../../src/app/core/models/colonization-prepared-cloud-build.model.ts),
  [guards](../../../../src/app/core/models/colonization-prepared-cloud-build.validation.ts),
  [provenance facts](../../../../src/app/core/models/colonization-prepared-cloud-build-facts.ts) and guard spec.
- [Cloud site kernel](../../../../src/app/core/systems/colonization/colonization-prepared-cloud-site.ts),
  [arrival kernel](../../../../src/app/core/systems/colonization/colonization-prepared-cloud-arrival.ts), co-located
  specs, [stress spec](../../../../src/app/core/systems/colonization/colonization-prepared-cloud-stress.spec.ts)
  and [fixtures](../../../../src/app/core/systems/colonization/colonization-prepared-cloud-test-fixtures.ts).
- [Descent model](../../../../src/app/core/models/colonization-prepared-descent.model.ts),
  [query guards](../../../../src/app/core/models/colonization-prepared-descent.validation.ts),
  [ownership facts](../../../../src/app/core/models/colonization-prepared-descent-facts.ts),
  [history guards](../../../../src/app/core/models/colonization-prepared-descent-history.validation.ts)
  and both co-located guard specs.
- [Candidate](../../../../src/app/core/systems/colonization/colonization-prepared-descent-candidate.ts),
  [reservation](../../../../src/app/core/systems/colonization/colonization-prepared-descent-reservation.ts),
  [carry](../../../../src/app/core/systems/colonization/colonization-prepared-descent-carry.ts), co-located specs,
  [ownership spec](../../../../src/app/core/systems/colonization/colonization-prepared-descent-ownership.spec.ts),
  [stress spec](../../../../src/app/core/systems/colonization/colonization-prepared-descent-stress.spec.ts)
  and [fixtures](../../../../src/app/core/systems/colonization/colonization-prepared-descent-test-fixtures.ts).

Prepared catalog changes:

- New [cloud-sites.json](../../../../public/data/ai/colonization/cloud-sites.json); updated
  [contracts.json](../../../../public/data/colonization/contracts.json) with required fourth distinct safe path.
- Updated [manifest model](../../../../src/app/core/models/colonization-contract-manifest.model.ts),
  [manifest guards](../../../../src/app/core/models/colonization-contract-manifest.validation.ts),
  [definitions model](../../../../src/app/core/models/colonization-contract-definitions.model.ts),
  [definitions guards](../../../../src/app/core/models/colonization-contract-definitions.validation.ts),
  their specs and [property spec](../../../../src/app/core/models/colonization-contract-property.validation.spec.ts).
- Updated [loader](../../../../src/app/core/services/data/colonization-contract-loader.ts),
  [catalog](../../../../src/app/core/services/data/colonization-contract.catalog.ts), their specs,
  [fetch fixtures](../../../../src/app/core/services/data-service.spec-fetch.ts) and
  [loading spec](../../../../src/app/core/services/data-service-loading.spec.ts).
- Updated [07 plan](07-venus-environments.md), [index](README.md), [TODO](../../TODO.md),
  [core map](../../../code-map/core-state-and-data.md), [model map](../../../code-map/models-and-static-data.md)
  and this handoff. No active cloud/transition/root/save/UI/renderer implementation changed.

## Public APIs / signals / models

- `PreparedAtmosphericSiteDefinition` wraps unchanged `CloudSiteDefinition` with display/position/description
  and `authoringStatus: 'placeholder'`. Three generic North/Equator/South sites are **NEW PLACEHOLDER
  AUTHORING**, not GDD geography or activated/rendered positions. Fixed traits 3/3/0; Agriculture/City only.
- `ColonizationContractCatalog.getCloudSites()` / `getCloudSite(id)` return immutable prepared definitions;
  existing `DataService.getColonizationContractDefinitions().cloudSites` exposes roster. Required fetch fails
  on missing/invalid data; no old-shape defaults. No unnecessary new facade getter.
- `getCloudSiteAvailability()` / `reservePreparedCloudSite()` check complete target identity, world/site/
  name/ID collisions and focus permissions. Different sites may share focus. Structural unfunded claim
  only; no funding verification, edit/cancel policy, queue or atomic root reservation.
- `PreparedCloudBuildProject`, `PreparedCloudComponentArrival`, `PreparedCloudCompletionFact` and
  `PreparedCloudCompletionBook` retain full target, hypothetical settlers and catalog-supplied three IDs.
  `applyCloudComponentArrival()` proposes completion after all **actual arrivals**, dated at latest required
  arrival, never fabrication/ETA. Conflicting duplicate facts reject; exact replay emits no second city.
  Retired project identity/arrival provenance remains durable after descent. No live settlement insertion.
- `PreparedDescentCandidateQuery`, `PreparedDescentClaim` and `PreparedDescentCarry` describe complete
  source/destination/date ownership and preserved civic facts. `getDescentCandidateEligibility()` revalidates
  latest records, shared ordinary anchors and exact own-claim exclusion; first descent may establish root,
  later strict two-hop reach. Pending/cloud records never anchor; other reservations remain blockers.
- `reservePreparedDescent()` returns copied unfunded claim/reach proposal. `prepareDescentCarry()` preserves
  ID/name/population/original foundation/primary focus/site/history/historical capital. Environmental permission
  is a caller hypothesis; `landingPolicy: 'approval_required'` means **no ready landed ordinary record**,
  Established override, secondary treatment or respec. Outputs deep-copied/frozen; inputs untouched.
- Strict unknown-input/coherence guards and focused/stress coverage. **No new signals, timers, root state,
  paid receipts, pressure/depth/rate/upkeep mechanics or notifications.**

## Save schema / approvals / failures

**Continuation update — 2026-12-15:** cloud-to-Terminator conversion and synthetic marine
depth/protection controls have been removed. The current save validator accepts only terrestrial,
marine and remain-aloft cloud transitions; no compatibility migration is provided. Terminator
residents reference independent Plan08 project data, not a cloud transition.

- **Save schema unchanged.** Required prepared catalog shape changed, not active saves. JSON checkpoints
  test hypothetical facts only; no versions/migrations/aliases/older-save defaults.
- **Approval scope at the original preparation handoff:** D7 partially approves descent tier derivation from population/destination thresholds;
  legacy Established floors are removed. Cloud population thresholds, hard capacity, fixed traits and
  aloft growth use approved D10 values; existing-cloud annual output now uses those same fixed traits and
  authored tiers. D5 mineral-bearing unspun access and remaining D7 environment/landing treatment remained
  blockers at that checkpoint. Placeholder names/positions still require final authoring approval.
- These historical files, API and verification notes describe preparation only; use the current
  Plan07 status and TODO for live runtime work and acceptance.