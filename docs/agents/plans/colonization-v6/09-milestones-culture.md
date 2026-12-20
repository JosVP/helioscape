# 09 — independent milestones, historical identity and culture

**Owner:** developer; tester verifies permanence/one-shot events. **Depends on:** [04–07](README.md#dependencies-and-delivery). **Gates:** coordinated annual/v6 cutover and owner-specific runtime integration. D5, D9 progression and Terminator denominator are approved in [decisions](09-decisions.md); Terminator meaningful development is approved at 600,000 actual residents and now has annual-root integration.

## Implementation status — 2026-12-17

Independent preparation, Mars/Venus annual milestone awards, LIVE culture safety and identity/UI
acceptance are complete. Final validation is recorded below. Release-only geography and later content
authoring remain separate; see [TODO](../../TODO.md).

- **Current resident facts — 2026-12-16:** annual milestone queries now include existing cloud and
  outpost residents as well as ordinary and Terminator residents. Cloud production and consumption
  use authored population rules without inventing a surface region; isolated outpost imports and
  self-contained Terminator demand remain outside ordinary coverage.
- **Terminator qualification — 2026-12-16:** the authored unspun checklist now accepts either
  a Developed underwater settlement or a Terminator city with 600,000 actual residents. Population
  below that threshold does not qualify; Terminator residents still add no ordinary production or
  demand. Annual-root integration now records the Venus civilization achievement and its occurrence
  at the exact threshold; save/hydration plus a later annual commit do not replay it. A three-year
  coalesced run matches stepped annual processing with hydration after each year. Route commissioning
  and resident transport use Plan08's explicitly provisional runtime gates.
- **Prepared:** typed conditions/query/result, actual-spin profile resolution, independent current
	population/resource/environment/development statuses, nullable permanent year/profile achievement,
	atomic structural civilization/terraform history-plus-queue proposals, read-only facade, canonical authored final-path
	prerequisite/bio-owner terraforming completion and per-ordinary-settlement Highly Developed proposals.
	Venus profile resolution uses actual impact and operational mirror state; it is never inferred
	from the opening decision.
- **Live Highly Developed continuation — 2026-12-15:** annual root stores the first qualifying year
  per ordinary settlement in the planet's exact milestone history and commits authored, settlement-scoped
  occurrences atomically with that state. Save/hydrate and queue-removal replay tests cover two
  settlements sharing one template.
- **Live Mars awards — 2026-12-15:** the annual root commits Mars civilization and canonical
  terraforming-completion achievements with their authored occurrences. Historical facts are durable
  and independent; later deficits do not revoke them. A live annual-root regression now proves the
  civilization award precedes terraforming completion, then drains available Mercury resources,
  commits another year with population growth despite the import deficit, and verifies the award
  remains unchanged. Focused verification: **1 file / 3 tests passed**. Kardashev First Era checks
  durable Mars/Venus facts and Dyson ≥50%.
- **Venus profile decision — updated by Plan 13:** physical spin-up follows the completed chosen moon impact,
  not the opening choice or a solar-day cutoff. Operational day/night mirrors give physically unspun
  Venus the spun profile without changing its physical rotation. Unmirrored unspun Venus has no
  local-Minerals coverage condition; normal Minerals demand remains.
- Mars/spun Venus targets 10m; unspun 7m. Positive ordinary/cloud/outpost/Terminator residents count
	toward population; outposts supply neither environment diversity nor ordinary production/coverage.
	Stocks/imports cannot satisfy local coverage. Cross-kind ID collisions reject. Actual spin is supplied;
	unresolved impact state returns approval-required, never inferred from `wild` or planet size.
- Unspun diversity counts distinct inhabited cloud/Terminator/underwater environments; authored meaningful
	non-cloud requirement is ordinary underwater Developed+ or 600,000 actual Terminator residents.
	The evaluator now excludes Terminator residents from ordinary Food/Minerals/Components coverage
	demand and grants no planetary production credit. Residents still count toward population/diversity.
	The annual evaluator reads actual city records and persists eligible awards. Final human-authored
	route approval remains separate from the provisional commissioning/delivery path.
- **LIVE:** required occurrenceId+typed historical context through bus/request/queue/history/save/UI;
	required currentAction occurrence+timeline revision on close/choice, deduplication by occurrence,
	root synchronous prototype history-plus-durable-queue commit before feedback, immutable templates and
	fresh contextual views. Two settlements may share one template without suppressing each other.
- **Identity/UI acceptance — 2026-12-17:** saved primary and secondary settlement focuses now produce
  authored identity tags; pioneer/metropolis tags use the same population-derived tier as gameplay.
  Authored ordinary subtitles now include settlement name, focus, active region/biome and founding
  year. Cloud subtitles omit provisional site geography until that authoring is approved. The
  settlement-history panel displays the identity and milestone timeline; an exact-save test checks
  ordinary subtitles/tags after reset and hydration.
- **Permanent milestone timeline — 2026-12-16:** the planetary record now reads durable civilization
  and canonical terraforming-completion achievements plus each ordinary settlement's first
  Highly Developed year from exact saved milestone history. Mars/Venus copy is authored in their
  colonization data; global milestones remain visible without a settlement. The planetary-record
  component renders those durable entries. Focused identity, history and catalog validation passed
  **5 files / 39 tests**.
- Delayed culture paths use GameLoop tasks, revision guards and cancellation; reset/hydrate clears stale
	display/pause ownership and unread notifications. Callback hydrate/reentry stops stale effects/audio,
	stale trigger batches stop, bell read history excludes unresolved entries, and interruption marks the
	actually displaced occurrence. Authored choice TechEffects now dispatch one at a time through
	`TechTreeService.applyEffects()` using the durable occurrence planet; duplicate resolution is rejected.
	Seven missing research/fork event definitions now exist; a loaded-catalog test checks all current
	research, milestone, terraforming, bio and culture references. Moon residency and Fermi silence
	choices now persist their distinct authored decisions as namespaced Earth flags; no unapproved
	research bonus or colonization effect is inferred. The Venus launch-window choice remains owned by
	its explicit opening-decision handler.
- **Colonization culture content — 2026-12-16:** the user approved Mars/Venus colonization milestone
  and research-outpost finding templates as narrative-only. Their `choices` remain empty; do not add
  gameplay effects. Other culture-event catalogs are outside this approval.
- Ordinary capital-relocation service/UI/data hooks removed. First historic capital stays stable across
	overtaking/descent. Focus, current-tier, region and biome tags use saved roles and active authored
	projections. Ordinary subtitles use the active authored region/biome; cloud subtitles avoid
	unapproved site geography. Richer atmospheric prose remains a content-authoring choice, not a missing
	runtime behavior.
- **Exact save schema changed:** culture queue/history require occurrenceId and typed context with
	unique/coherent pending/unresolved records. No migration/version/aliases/missing-field defaults.
	Per-settlement Highly Developed years and Mars civilization/terraforming achievements now live in
	exact planet milestone history.
- **Plan09 acceptance complete — 2026-12-17:** milestone, identity/UI, culture-occurrence and exact-save
	criteria pass. Plan07's live descent matrix covers both physical paths and all three environments;
	eligible-landing visuals are blind-approved for POC plan closure pending the user's full colonization
	playthrough, while human-authored geography remains release-only. Terminator commissioning and
	delivery are active under provisional route data and gates; its POC route/UI acceptance is also
	blind-approved for plan closure, while final authored route approval remains release work. Earth
	habitability is not a dependency for First Era. Plan12 separately approves the global outpost unlock
	and funding bands; site content and supported delivery remain gated.
- Initial implementation validation: `npm test -- --watch=false` **364 suites / 3,043 tests passed**;
	`npm run build` passed; diagnostics none. Initial milestone focus **5 suites / 56 tests**, followed by
	added collision and Highly Developed focus **21 tests**; culture focus **21 suites / 125 tests**.
	Browser visual review was not run; UI DOM assertions passed. Compatible portraits reused; no assets generated.
	Latest focused Venus spin/milestone integration: **5 tests passed**, including the exact Terminator
	threshold, post-hydration replay prevention and stepped/hydrated versus three-year coalesced equality.
	Final validation on 2026-12-17: `npm test -- --watch=false` **529 files / 4,261 tests passed**;
	`npm run build` passed with the expected POC-geography notice and settlement-detail style-budget warning.

## Goal

Colonization unlocked, civilization established and terraforming complete are separate facts. Show current economics separately from permanent civilization history. Culture and identity reflect real simulation facts, not a hidden score.

## Slice 1 — eligibility and achievement

- New focused colonization-milestone.ts pure evaluator plus a thin read facade. Return separate typed condition statuses: unlock, population, Food coverage, Minerals coverage, Components coverage and profile requirements. Never combine into one percentage score.
- Independent data targets: Mars 10m, spun Venus 10m, unspun Venus 7m. Profile resolution reads actual spin/path state, not planet size or a presumed `wild` == always-unspun mapping. Explicit profile conditions belong in authored data.
- Evaluate current production coverage from 04; reserves/imports do not count as local production. Unmirrored unspun Venus excludes the Minerals coverage condition, not Minerals demand. Require actual colonization and positive population. Unmet conditions visible immediately on unlock.
- Implemented in the evaluator: exclude self-contained Terminator demand from ordinary planetary Food/Minerals/Components coverage, debit no ordinary pool consumption and grant no planetary local-production credit. Residents count for total population/Terminator diversity; commissioning/modules do not qualify as meaningful development. Annual root now wires the approved 600,000-resident criterion.
- Unspun needs ≥two distinct Cloud/Terminator/Underwater environments and qualifying non-cloud development. Underwater Developed+ qualifies; outposts don't supply an environment or development condition. Terminator counts as an environment; the approved 600,000-resident criterion is wired through the annual evaluator and root award.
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
- All unspun combinations, cloud-only, token underwater, Developed underwater, outposts ignored for
  diversity/development, and Terminator qualification at 600,000 actual residents. Separate mineral
  viability test protects D5.
- Each ordinary Highly Developed event once, including multiple settlements with same template; capital stable after overtaking/descent; no population-loss effect authored.
- Queue two settlements using one template, save while both pending, reload/display/resolve each occurrence, and verify context/choice effects are not mixed or globally suppressed. Duplicate occurrence request and a subscriber absent at achievement time do not lose/repeat durable events.
- Save/load/reset/skipped years cannot replay achievements or previous-campaign notifications. Whole catalog IDs valid; event queue survives saved pending celebration.
- Full tests/build, relevant research/culture/core maps and resolved TODO acceptance updates only when completed.

## Assets / exclusions

Missing civilization art: placeholder SVGs at public/assets/ai/portraits/colonization/mars-civilization.svg and venus-civilization.svg, each 400×300, obvious placeholder; reuse existing compatible event assets first. No tourism/export economy, arbitrary event bonuses, new research systems or Terminator qualification by assumption.