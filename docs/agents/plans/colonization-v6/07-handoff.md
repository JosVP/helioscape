# Plan 07 handoff — preparation only — 2026-11-22

Read this handoff **plus source**, not previous transcripts. Dependency status:
[06-handoff.md](06-handoff.md), [05-handoff.md](05-handoff.md). Independent Venus preparation implemented;
**live Plan07 slices remain unactivated**. Earlier edits preserved; no commit created.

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

- New [cloud-sites.json](../../../../public/data/colonization/cloud-sites.json); updated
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

- **Save schema unchanged.** Required prepared catalog shape changed, not active saves. JSON checkpoints
  test hypothetical facts only; no versions/migrations/aliases/older-save defaults.
- **No approval decisions resolved; D1–D10 remain open.** D5 mineral-bearing unspun access, D7 environment/
  landing/secondary treatment and D10 cloud development/output remain blockers. Placeholder names/positions
  require final authoring approval. Full05A chronology closure, 05 funding and 06 paid transport still missing.
- Live selected-site/focus requests, funding/site/destination reservations, paid arrivals/descent, exact saves
  and UI/renderer adapters remain deferred solely in TODO. Old active cloud-to-Terminator/four-path/depth
  mechanics remain prototype until coordinated replacement. No claim of viable unspun civilization.
- **Known failing specs: none.** Main: **23 focused suites / 307 tests**, full **341 suites / 2,892 tests**,
  production build passed. Diagnostics/scoped whitespace clean; all 30 new and affected Plan07 TS files
  <=200 lines. Reviewer found no blocking/should-fix defects; tester added 15 stress cases.
  Browser interaction/screenshots unavailable. Inherited loader EOF whitespace and oversized root facade
  remain outside this source scope; no new hygiene debt.

## Exact next plan / first files to inspect

Next numbered package: **[08 — unique Terminator project](08-terminator-project.md)**, **hard-gated by D6**
and incomplete05/07 live dependencies. Only independent preparation may proceed without approved capacity,
modules, cost/duration, availability, production assignments, route and maintenance content. No 600k/150k defaults.

Inspect [special-project model](../../../../src/app/core/models/colonization-special-project.model.ts),
[guards](../../../../src/app/core/models/colonization-special-project.validation.ts),
[contract config](../../../../src/app/core/models/colonization-contract-config.model.ts),
[Mercury processor](../../../../src/app/core/systems/mercury-build-year-processor.service.ts),
[Mercury build commands](../../../../src/app/core/systems/mercury-build.service.ts),
[prepared cloud arrivals](../../../../src/app/core/systems/colonization/colonization-prepared-cloud-arrival.ts),
[current cloud reducer](../../../../src/app/core/services/game-state/cloud-settlement-state.reducer.ts),
[transition reducer](../../../../src/app/core/services/game-state/venus-transition-state.reducer.ts),
[Venus content](../../../../public/data/colonization/venus.json) and
[Mercury components](../../../../public/data/mercury-components.json).

For playable activation, return first to **[05A producer closure](05-handoff.md#exact-next-slice--first-files-to-inspect)**,
then approved05 funding/06 runtime adapters and atomic07 cutover. Never turn an unfunded proposal into live permission.