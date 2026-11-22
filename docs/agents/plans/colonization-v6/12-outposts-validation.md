# 12 — late authored outposts and programme verification

**Owner:** developer for outposts; tester + reviewer for final checks. **Depends on:** [05](05-mercury-allocation.md), [09–11](README.md#5-small-implementation-plans-and-dependencies). **Gate:** D9 actual late-arc unlock, funding and authored discovery timing/content. Final regression checks can proceed without outposts/Terminator.

## Slice 1 — small isolated outpost feature

- New focused outpost model/system/reducer modules under core; planet-level outpost records, not ordinary `SettlementFocus` or tiered `SettlementState`.
- Split authored POI data by planet: stable site/region reference, display text/position, approved universe-arc unlock, approximately 100 resident population, one-time cost, Food/Components needs, discovery delay and culture ID. Around five or fewer sites/world; don't assert an exact mandatory count.
- Reuse existing research-arc completion selectors from [research/culture map](../../../code-map/research-and-culture.md); verify real IDs before enabling. No invented generic Science stat or outpost RP-production effect.
- Outposts can found outside ordinary reach; uniqueness/funding are authoritative and atomic. Resident population counts toward planet aggregate and existing population-derived Research Power, but not environment diversity/non-cloud Developed or ordinary network anchors.
- Ordinary resource pool cannot cover their recurring requirements: explicit isolated imports through 05. Consumption includes Food/Components only; no ordinary production or generic Minerals economy contribution.
- Discovery due from founded/completed year plus approved delay. Use annual coordinator for gameplay timing and persisted one-shot facts/queue; no timers, random unrecorded discoveries or stale-campaign callbacks.
- Add exact reset/save/validation and typed detail/POI marker using 10/11's special-record adapters.

## Slice 2 — authored content integrity

- Check all colony region/site/POI/profile/choice/tech/component/culture references against immutable catalogs.
- Civilizations, first Highly Developed ordinary settlements, outposts and approved Terminator maintenance resolve to real culture templates and settlement-scoped occurrence IDs.
- Tourism/resource-abundance stories remain flavour only; reject authored population-loss, new trade/visitor resources or generic outpost research rewards.
- Missing art is never a feature blocker: obvious SVG placeholders at public/assets/ai/portraits/colonization/mars-outpost-discovery.svg and venus-outpost-discovery.svg, 400×300, only for approved authored events. Existing compatible art may be reused.

## Slice 3 — cross-system acceptance suite

- Consolidate focused real-state integration fixtures below 200 lines; don't add a giant all-system mock whose behaviour differs from production.
- Mars vertical slice: choose any initial eligible region/focus, allocate/confirm/launch, fund growth, cross tiers, add secondary, balance all resources, earn civilization before final terraforming, expand into deficit without losing achievement.
- Venus profiles: approved unlocks, fixed cloud sites/stats, retained cloud economy, first/later descents, underwater Agriculture/City and Developed qualification, approved mineral-bearing ordinary site, independent profile targets.
- Gated Terminator: uniqueness, complete project/deliveries, finite capacity/modules, non-catastrophic repair, disabled qualification until approval. If not approved, test capability is honestly unavailable rather than substitute 600k defaults.
- Transport: annual grant, retained editable allocation, exact window boundary, fusion explicit immediate dispatch, persisted transit targets and arrival population accounting.
- Economy: above-120% output, reserve-first deficits, full/overcapacity storage under D4, paid expansion/natural growth, Earth/Mercury source labels, no invented streams and measurable approved Mercury opportunity cost.
- Determinism: equal initial state/actions and fixed environmental/randomness inputs yield equal colony state across individual/skipped years; same/older-year hydrate/reset and paused resume replay no costs or culture facts. Exact persistence includes secondary remainders/allocations/projects.
- UI/render: ordinary founding one confirm/back form, stable drafts/disclosures, inspect unreachable geography, focus icons, continuous marker/light scaling, sparse selected links, special tierless detail and cleanup on repeated route changes.

## Final cleanup and release gates

- Remove unused strategic leap/adjacency discounts/opaque-score event IDs, obsolete capital relocation, cloud-to-Terminator path, managed marine depth/protection controls and Mars marine adaptation once replacement call sites/tests are complete. No dead compatibility branches.
- Update smallest domain code maps for public files/APIs; retain [CODE_MAP.md](../../../CODE_MAP.md) as routing index unless domain boundaries change.
- Check every changed logic/test helper file against 200-line rule. Preserve unrelated gameplay/Tauri APIs and root input suppression.
- Run focused tests, `npm test -- --watch=false`, then `npm run build` as separate visible commands. Note baseline failures separately from new regressions; never claim a current run from old audit reports.
- Reviewer checks costs/reservations, effects/untracked dependencies, timeline revision guards, root ownership, derived-state duplication and renderer disposal.
- Visual checks only with built-in browser capabilities; if absent, explicitly state no browser verification and request manual playtest. No automated E2E/browser harness/log artifacts.
- Update resolved entries in the single [TODO tracker](../../TODO.md) according to repository policy; approvals/content that remain blocked stay explicit. Plans are not a new live TODO backlog.

## Agent final report

List completed slice, public API/schema/data changes, exact tests/build performed, approvals still required, placeholders to replace and manual playtest cases. No git commit unless asked. Do not label v6 complete while a required economy/profile branch is merely hidden or simulated for free.