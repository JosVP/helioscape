# 09 — independent milestones, historical identity and culture

**Owner:** developer; tester verifies permanence/one-shot events. **Depends on:** [04–07](README.md#5-small-implementation-plans-and-dependencies). **Gates:** authoritative annual/v6 cutover and D5 for attainable unspun economy (explicitly deferred; no land Mining approval). D9 progression and Terminator denominator approved in [2026-11-24 decisions](09-decisions.md); Terminator meaningful-development qualification remains unresolved/disabled, D9 outposts unresolved.

## Implementation status — 2026-11-23; approvals updated 2026-11-24

Independent preparation and LIVE culture safety implemented; **not full v6 runtime activation**.
Read [09 handoff](09-handoff.md) plus source for concrete file groups, contracts and next entry points.

- **Prepared:** typed conditions/query/result, actual-spin profile resolution, independent current
	population/resource/environment/development statuses, nullable permanent year/profile achievement,
	atomic structural history-plus-queue proposals, read-only facade, canonical authored final-path
	prerequisite/bio-owner terraforming completion and per-ordinary-settlement Highly Developed proposals.
	These consume supplied v6 facts; no prototype adapter, annual award effect or active milestone saves.
- Mars/spun Venus targets 10m; unspun 7m. Positive ordinary/cloud/outpost/Terminator residents count
	toward population; outposts supply neither environment diversity nor ordinary production/coverage.
	Stocks/imports cannot satisfy local coverage. Cross-kind ID collisions reject. Actual spin is supplied;
	unresolved Venus spin returns approval-required, never inferred from `wild` or planet size.
- Unspun diversity counts distinct inhabited cloud/Terminator/underwater environments; authored meaningful
	non-cloud requirement is ordinary underwater Developed+. No Terminator development alternative approved.
	Prepared source still returns coverage approval-required for supplied Terminator records; integration must
	apply the approved exclusion of self-contained internal demand from ordinary Food/Minerals/Components
	coverage denominators, with zero ordinary pool consumption and zero planetary local-production credit.
	Residents still count toward population/diversity; commissioning/modules grant no meaningful development.
	No source changed with this approval. D5 still blocks viable unspun activation; no land Mining approved.
- **LIVE:** required occurrenceId+typed historical context through bus/request/queue/history/save/UI;
	required currentAction occurrence+timeline revision on close/choice, deduplication by occurrence,
	root synchronous prototype history-plus-durable-queue commit before feedback, immutable templates and
	fresh contextual views. Two settlements may share one template without suppressing each other.
- Delayed culture paths use GameLoop tasks, revision guards and cancellation; reset/hydrate clears stale
	display/pause ownership and unread notifications. Callback hydrate/reentry stops stale effects/audio,
	stale trigger batches stop, bell read history excludes unresolved entries, and interruption marks the
	actually displaced occurrence. Relevant timeline TODO portion completed; missing content IDs and
	generic authored choice TechEffect dispatch remain in [TODO](../../TODO.md).
- Ordinary capital-relocation service/UI/data hooks removed. First historic capital stays stable across
	overtaking/descent. Full primary/secondary-focus, terrain/biome name/subtitle/tag integration is **not**
	complete: live identity still reads prototype types/stages/projections.
- **Exact save schema changed:** culture queue/history require occurrenceId and typed context with
	unique/coherent pending/unresolved records. No migration/version/aliases/missing-field defaults.
	Prepared civilization/terraforming/Highly Developed history is **not** included in active saves.
- **Blocked:** full05A chronology/coordinator closure, funded05/paid06/live07 cutover, D5,
	Terminator meaningful qualification and applicable identity/UI activation. Implementation itself
	resolved no approvals; [2026-11-24 decisions](09-decisions.md) separately resolve D9 progression and
	Terminator denominator only. Earth habitability is not a dependency for this First Era milestone;
	D9 outpost unlock/funding/sites remain unresolved. Recorded approvals do not activate runtime wiring.
- Main implementation's final validation: `npm test -- --watch=false` **364 suites / 3,043 tests passed**;
	`npm run build` passed; diagnostics none. Initial milestone focus **5 suites / 56 tests**, followed by
	added collision and Highly Developed focus **21 tests**; culture focus **21 suites / 125 tests**.
	Browser tools unavailable; no visual verification. Compatible portraits reused; no assets generated.
	This documentation-only reconciliation does not rerun source validation or create a commit.

## Goal

Colonization unlocked, civilization established and terraforming complete are separate facts. Show current economics separately from permanent civilization history. Culture and identity reflect real simulation facts, not a hidden score.

## Slice 1 — eligibility and achievement

- New focused colonization-milestone.ts pure evaluator plus a thin read facade. Return separate typed condition statuses: unlock, population, Food coverage, Minerals coverage, Components coverage and profile requirements. Never combine into one percentage score.
- Independent data targets: Mars 10m, spun Venus 10m, unspun Venus 7m. Profile resolution reads actual spin/path state, not planet size or a presumed `wild` == always-unspun mapping. Explicit profile conditions belong in authored data.
- Evaluate current production coverage from 04; reserves/imports do not count as local production. Require actual colonization and positive population. Unmet conditions visible immediately on unlock.
- Apply approved Terminator denominator treatment: exclude self-contained internal demand from ordinary planetary Food/Minerals/Components coverage, debit no ordinary pool consumption and grant no planetary local-production credit. Residents count for total population/Terminator diversity, never meaningful development from commissioning/modules.
- Unspun needs ≥two distinct Cloud/Terminator/Underwater environments and qualifying non-cloud development. Underwater Developed+ qualifies; outposts don't supply an environment or development condition. Terminator may count as an environment while its meaningful qualification remains unresolved.
- Environment combinations are sets, not city counts; Cloud+Underwater, Cloud+Terminator, Underwater+Terminator and all three are valid diversity combinations. Multiple clouds alone fail; a Pioneer non-cloud token fails meaningful development.
- Record nullable achievement once with year/profile through the root state mutation. Later deficits, expansions or profile changes cannot revoke historical achievement; current target/eligibility can change independently and must be labelled clearly.
- Separate terraforming completion evaluates the canonical final-phase completion across each real path, including bio completion owner where required. Do not use numeric `terraformingPhase >= 3`, current phase label alone, or civilization as its proxy.

## Slice 2 — events and identity

- Extend [history](../../../../src/app/core/systems/colonization/colonization-history.ts), [identity](../../../../src/app/core/systems/colonization/colonization-identity.ts) and [transition dispatch](../../../../src/app/core/systems/colonization/colonization-event-dispatch.ts) with persisted one-shot civilization, terraform-completion and first Highly Developed facts.
- Names/subtitles/tags use actual primary/secondary focus, geography, biome and history; author templates in split JSON. Historic first settlement remains capital; remove ordinary capital-relocation commands/UI from [identity service](../../../../src/app/core/systems/settlement-identity.service.ts), including obsolete data templates if no longer used.
- Highly Developed event once per ordinary settlement assembled from role/terrain/planet, not one shared ID suppressing every later settlement. Include settlement-scoped occurrence identity while reusing authored culture templates.
- Use [event bus](../../../../src/app/core/services/event-bus.service.ts), existing culture queue/request path and [notifications](../../../../src/app/core/systems/notification.service.ts). Write facts/queued entry before emitting; do not lose events if subscribers react after the state mutation.
- Implemented [culture entry/history model](../../../../src/app/core/models/culture-event.model.ts) and [queue reducer](../../../../src/app/core/services/game-state/culture-queue.reducer.ts) now require `occurrenceId` and typed settlement/planet context. Global one-shot events can use their template ID as occurrence identity, without old-save aliases/defaults. Settlement events use stable template+settlement+achievement identity; preserve these contracts during activation.
- Update [CultureEventService](../../../../src/app/core/systems/culture-event.service.ts), [trigger service](../../../../src/app/core/systems/culture-event-trigger.service.ts), event-bus request payloads, queue/remove/display/choice completion and exact save validators/fixtures to deduplicate by occurrence, not template. Keep immutable authored templates separate from rendered occurrence context.
- Add one root reducer/facade boundary that records achievement **and enqueues its occurrence atomically**; bus emission is feedback only, not the sole durable queue mechanism. Multiple settlements sharing a template must both display, while a duplicate request for the same occurrence cannot enqueue/apply choices twice.
- Author civilization and terraform celebrations independently; verify trigger IDs resolve to content. Abundance and tourism are flavour only, no trade interface or visitors.
- Respect timeline replacement and delayed tasks owned by GameLoop; no stale campaign callback/event replay. Resolve the relevant existing culture timeline TODO if this slice touches those delayed paths; do not create a parallel queue.

## Slice 3 — Kardashev integration

- Implement [approved D9 progression](09-decisions.md#d9--first-era-complete-progression-approved) in [Kardashev](../../../../src/app/core/systems/kardashev.service.ts): First Era Complete requires **exactly three conditions**, all required:
	1. ≥1 Mars or Venus has earned permanent historical self-sufficiency/civilization achievement under existing authored profile requirements, including population, local Food/Minerals/Components production coverage and applicable profile conditions.
	2. ≥1 Mars or Venus has earned separate canonical terraforming-complete achievement, including actual final-path and bio completion where required.
	3. Dyson coverage ≥50%.
- **Different planets may satisfy the two achievements**, explicitly confirmed. Replace `two_habitable_worlds`, not supplement it. Do not add a fourth Earth/world habitability gate or require canonical Earth habitability for this milestone. Earth does not count merely existing.
- Both achievements are independent and permanent. Do not require terraforming to earn civilization; later deficits do not revoke historical civilization. Current coverage remains separately visible.
- Progression decision is resolved; runtime integration still awaits authoritative annual ownership/exact v6 cutover and D5 where applicable. D9 outpost unlock/funding/sites are not approved by this decision.
- Recompute milestone read state from stable annual result, not effect construction order or a stale population snapshot. Effects may derive display state; paid history transitions happen once at the authoritative boundary.

## Tests / acceptance

- New milestone specs plus [history specs](../../../../src/app/core/systems/colonization/colonization-history.spec.ts), event dispatch, culture trigger, Kardashev and exact persistence specs.
- Every condition independently fails/passes; just-below/exact population and coverage thresholds; population targets independently tunable.
- Civilization before terraforming and terraforming before civilization; subsequent deficits retain historical achievement and display current deficit honestly.
- First Era requires all three approved conditions; Mars civilization plus Venus terraforming and the reverse qualify at ≥50% Dyson coverage. Earth alone, missing either achievement or <50% fail; no `two_habitable_worlds`/Earth habitability fourth gate. Terminator internal demand adds neither ordinary denominator nor consumption/production credit; residents count for population/diversity, commissioning/modules never meaningful development.
- All unspun combinations, cloud-only, token underwater, Developed underwater, outposts ignored, disabled Terminator qualification. Separate mineral viability test protects D5.
- Each ordinary Highly Developed event once, including multiple settlements with same template; capital stable after overtaking/descent; no population-loss effect authored.
- Queue two settlements using one template, save while both pending, reload/display/resolve each occurrence, and verify context/choice effects are not mixed or globally suppressed. Duplicate occurrence request and a subscriber absent at achievement time do not lose/repeat durable events.
- Save/load/reset/skipped years cannot replay achievements or previous-campaign notifications. Whole catalog IDs valid; event queue survives saved pending celebration.
- Full tests/build, relevant research/culture/core maps and resolved TODO acceptance updates only when completed.

## Assets / exclusions

Missing civilization art: placeholder SVGs at public/assets/ai/portraits/colonization/mars-civilization.svg and venus-civilization.svg, each 400×300, obvious placeholder; reuse existing compatible event assets first. No tourism/export economy, arbitrary event bonuses, new research systems or Terminator qualification by assumption.