# 09 — independent milestones, historical identity and culture

**Owner:** developer; tester verifies permanence/one-shot events. **Depends on:** [04–07](README.md#5-small-implementation-plans-and-dependencies). **Gates:** D5 for attainable unspun economy, D9 for Kardashev meaning; Terminator qualification may remain disabled.

## Goal

Colonization unlocked, civilization established and terraforming complete are separate facts. Show current economics separately from permanent civilization history. Culture and identity reflect real simulation facts, not a hidden score.

## Slice 1 — eligibility and achievement

- New focused colonization-milestone.ts pure evaluator plus a thin read facade. Return separate typed condition statuses: unlock, population, Food coverage, Minerals coverage, Components coverage and profile requirements. Never combine into one percentage score.
- Independent data targets: Mars 10m, spun Venus 10m, unspun Venus 7m. Profile resolution reads actual spin/path state, not planet size or a presumed `wild` == always-unspun mapping. Explicit profile conditions belong in authored data.
- Evaluate current production coverage from 04; reserves/imports do not count as local production. Require actual colonization and positive population. Unmet conditions visible immediately on unlock.
- Unspun needs ≥two distinct Cloud/Terminator/Underwater environments and qualifying non-cloud development. Underwater Developed+ qualifies; outposts don't supply an environment or development condition. Terminator may count as an environment while its meaningful qualification remains unresolved.
- Environment combinations are sets, not city counts; Cloud+Underwater, Cloud+Terminator, Underwater+Terminator and all three are valid diversity combinations. Multiple clouds alone fail; a Pioneer non-cloud token fails meaningful development.
- Record nullable achievement once with year/profile through the root state mutation. Later deficits, expansions or profile changes cannot revoke historical achievement; current target/eligibility can change independently and must be labelled clearly.
- Separate terraforming completion evaluates the canonical final-phase completion across each real path, including bio completion owner where required. Do not use numeric `terraformingPhase >= 3`, current phase label alone, or civilization as its proxy.

## Slice 2 — events and identity

- Extend [history](../../../../src/app/core/systems/colonization/colonization-history.ts), [identity](../../../../src/app/core/systems/colonization/colonization-identity.ts) and [transition dispatch](../../../../src/app/core/systems/colonization/colonization-event-dispatch.ts) with persisted one-shot civilization, terraform-completion and first Highly Developed facts.
- Names/subtitles/tags use actual primary/secondary focus, geography, biome and history; author templates in split JSON. Historic first settlement remains capital; remove ordinary capital-relocation commands/UI from [identity service](../../../../src/app/core/systems/settlement-identity.service.ts), including obsolete data templates if no longer used.
- Highly Developed event once per ordinary settlement assembled from role/terrain/planet, not one shared ID suppressing every later settlement. Include settlement-scoped occurrence identity while reusing authored culture templates.
- Use [event bus](../../../../src/app/core/services/event-bus.service.ts), existing culture queue/request path and [notifications](../../../../src/app/core/systems/notification.service.ts). Write facts/queued entry before emitting; do not lose events if subscribers react after the state mutation.
- Current [culture entry/history model](../../../../src/app/core/models/culture-event.model.ts) and [queue reducer](../../../../src/app/core/services/game-state/culture-queue.reducer.ts) identify templates only. Add required `occurrenceId` and typed settlement/planet context to queue/history/request contracts; global one-shot events can use their template ID as occurrence identity, without old-save aliases/defaults. Settlement events use stable template+settlement+achievement identity.
- Update [CultureEventService](../../../../src/app/core/systems/culture-event.service.ts), [trigger service](../../../../src/app/core/systems/culture-event-trigger.service.ts), event-bus request payloads, queue/remove/display/choice completion and exact save validators/fixtures to deduplicate by occurrence, not template. Keep immutable authored templates separate from rendered occurrence context.
- Add one root reducer/facade boundary that records achievement **and enqueues its occurrence atomically**; bus emission is feedback only, not the sole durable queue mechanism. Multiple settlements sharing a template must both display, while a duplicate request for the same occurrence cannot enqueue/apply choices twice.
- Author civilization and terraform celebrations independently; verify trigger IDs resolve to content. Abundance and tourism are flavour only, no trade interface or visitors.
- Respect timeline replacement and delayed tasks owned by GameLoop; no stale campaign callback/event replay. Resolve the relevant existing culture timeline TODO if this slice touches those delayed paths; do not create a parallel queue.

## Slice 3 — Kardashev integration

- Replace [Kardashev's population-only colony predicate](../../../../src/app/core/systems/kardashev.service.ts) with approved D9 canonical colony status scoped to colonizable worlds. Earth population must not satisfy it accidentally.
- Recommended approved integration: any historical planetary civilization achievement satisfies the colony part, but the separate “two habitable worlds” condition remains independent and needs canonical Earth/world habitability approval from [TODO.md](../../TODO.md).
- Do not block early civilization behind terraforming completion to preserve old First Era timing. If D9 is unresolved, implement colony eligibility/history first and leave the cross-system predicate explicitly deferred.
- Recompute milestone read state from stable annual result, not effect construction order or a stale population snapshot. Effects may derive display state; paid history transitions happen once at the authoritative boundary.

## Tests / acceptance

- New milestone specs plus [history specs](../../../../src/app/core/systems/colonization/colonization-history.spec.ts), event dispatch, culture trigger, Kardashev and exact persistence specs.
- Every condition independently fails/passes; just-below/exact population and coverage thresholds; population targets independently tunable.
- Civilization before terraforming and terraforming before civilization; subsequent deficits retain historical achievement and display current deficit honestly.
- All unspun combinations, cloud-only, token underwater, Developed underwater, outposts ignored, disabled Terminator qualification. Separate mineral viability test protects D5.
- Each ordinary Highly Developed event once, including multiple settlements with same template; capital stable after overtaking/descent; no population-loss effect authored.
- Queue two settlements using one template, save while both pending, reload/display/resolve each occurrence, and verify context/choice effects are not mixed or globally suppressed. Duplicate occurrence request and a subscriber absent at achievement time do not lose/repeat durable events.
- Save/load/reset/skipped years cannot replay achievements or previous-campaign notifications. Whole catalog IDs valid; event queue survives saved pending celebration.
- Full tests/build, relevant research/culture/core maps and resolved TODO acceptance updates only when completed.

## Assets / exclusions

Missing civilization art: placeholder SVGs at public/assets/ai/portraits/colonization/mars-civilization.svg and venus-civilization.svg, each 400×300, obvious placeholder; reuse existing compatible event assets first. No tourism/export economy, arbitrary event bonuses, new research systems or Terminator qualification by assumption.