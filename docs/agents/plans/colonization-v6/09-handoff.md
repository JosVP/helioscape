# Plan09 handoff — prepared milestones + LIVE culture safety — 2026-11-23

Read this handoff **plus source**, not previous transcripts. User requested Plan09 implementation;
independent preparation and live culture/persistence safety are implemented, **not coordinated v6
runtime activation**. Dependencies: [07 handoff](07-handoff.md), [08 decisions](08-decisions.md),
[05A handoff](05-handoff.md), [programme](README.md), [Plan09](09-milestones-culture.md).
Original staged/unstaged/untracked working tree retained; no commit. This handoff and six related
documentation updates reconcile actual source only; no code edits made in this documentation session.
Deferred work lives solely in [TODO](../../TODO.md), not a parallel backlog here.

## Historical approval delta — 2026-11-24

The implementation/validation and then-unresolved approvals below remain a **2026-11-23 snapshot**.
[09 decisions](09-decisions.md) now approve Terminator internal-demand exclusion from ordinary coverage
denominators (zero pool consumption/planetary production credit; population/diversity count), and D9's
exact three-condition First Era replacement: Mars/Venus historical civilization, Mars/Venus canonical
terraforming-complete achievement (different planets allowed), and ≥50% Dyson coverage. No fourth
Earth/world habitability gate. Achievements independent/permanent; later deficits do not revoke civilization.
D5 explicitly deferred, no land Mining approval; Terminator meaningful development stays disabled,
with neither commissioning nor modules qualifying. D9 outpost unlock/funding/sites remain unresolved.
Documentation-only delta: no source/catalog/save changes or runtime activation. Authoritative annual/v6
cutover and D5 where applicable still gate integration; historical source/validation claims are not rewritten.

## Concrete source groups

### Prepared milestone contracts, queries and proposals

- [Milestone model](../../../../src/app/core/models/colonization-milestone.model.ts),
  [guards](../../../../src/app/core/models/colonization-milestone.validation.ts),
  [guard spec](../../../../src/app/core/models/colonization-milestone.validation.spec.ts),
  [query/result model](../../../../src/app/core/models/colonization-milestone-query.model.ts).
- [Evaluator](../../../../src/app/core/systems/colonization/colonization-milestone.ts),
  [condition spec](../../../../src/app/core/systems/colonization/colonization-milestone.spec.ts),
  [environment/collision spec](../../../../src/app/core/systems/colonization/colonization-milestone-environments.spec.ts),
  [read facade](../../../../src/app/core/systems/colonization-milestone.service.ts).
- [History/queue proposal reducer](../../../../src/app/core/services/game-state/colonization-milestone-proposal.reducer.ts)
  and [spec](../../../../src/app/core/services/game-state/colonization-milestone-proposal.reducer.spec.ts).
- [Canonical terraforming completion](../../../../src/app/core/systems/colonization/colonization-terraforming-completion.ts)
  and [spec](../../../../src/app/core/systems/colonization/colonization-terraforming-completion.spec.ts).
- [Highly Developed proposals](../../../../src/app/core/systems/colonization/colonization-highly-developed.ts)
  and [spec](../../../../src/app/core/systems/colonization/colonization-highly-developed.spec.ts).
- [Profiles](../../../../public/data/colonization/profiles.json),
  [contract definitions guards](../../../../src/app/core/models/colonization-contract-definitions.validation.ts),
  [contract catalog](../../../../src/app/core/services/data/colonization-contract.catalog.ts) and
  [DataService](../../../../src/app/core/services/data.service.ts) provide existing required prepared catalogs.
  Supplied profile/focus/economy facts are not permission to activate paid gameplay.

### LIVE occurrence identity, queue, display, tasks and exact saves

- [Culture model](../../../../src/app/core/models/culture-event.model.ts),
  [recursive freeze](../../../../src/app/core/models/culture-event-freeze.ts),
  [model exports](../../../../src/app/core/models/index.ts),
  [world catalog](../../../../src/app/core/services/data/world-data.catalog.ts),
  [event bus](../../../../src/app/core/services/event-bus.service.ts).
- [Root culture facade](../../../../src/app/core/services/game-state/culture-state.facade.ts),
  [queue reducer](../../../../src/app/core/services/game-state/culture-queue.reducer.ts),
  [root facade](../../../../src/app/core/services/game-state.service.ts),
  [prototype year processor](../../../../src/app/core/systems/colonization/colonization-year-processor.ts),
  [history](../../../../src/app/core/systems/colonization/colonization-history.ts),
  [event dispatch](../../../../src/app/core/systems/colonization/colonization-event-dispatch.ts).
- [Culture service](../../../../src/app/core/systems/culture-event.service.ts),
  [actions](../../../../src/app/core/systems/culture-event-actions.ts),
  [context/rendering](../../../../src/app/core/systems/culture-event-context.ts),
  [trigger service](../../../../src/app/core/systems/culture-event-trigger.service.ts),
  [task helper](../../../../src/app/core/systems/culture-event-timers.ts),
  [Venus window](../../../../src/app/core/systems/culture-venus-window.ts),
  [GameLoop task owner](../../../../src/app/core/services/game-loop.service.ts),
  [notifications](../../../../src/app/core/systems/notification.service.ts).
- [Save culture guards](../../../../src/app/core/services/save-culture-schema.ts),
  [save culture spec](../../../../src/app/core/services/save-culture-schema.spec.ts),
  [exact save validator](../../../../src/app/core/services/save-schema.ts),
  [SaveService](../../../../src/app/core/services/save.service.ts),
  [serialization](../../../../src/app/core/services/game-state/game-state-serialization.ts),
  [hydration](../../../../src/app/core/services/game-state/game-state-hydration.ts),
  [save model](../../../../src/app/core/models/save.model.ts): queue/history contract change flows through
  existing serialized fields; schema/fixtures require exact new records, not another save format.
- [Card component](../../../../src/app/features/culture-events/culture-event-card/culture-event-card.component.ts)
  and [template](../../../../src/app/features/culture-events/culture-event-card/culture-event-card.component.html),
  [bell](../../../../src/app/features/culture-events/culture-event-bell/culture-event-bell.component.ts),
  [game shell](../../../../src/app/features/game-shell/game-shell.component.ts): captured action identity
  for visible card callbacks/close, occurrence-keyed notification selection and contextual titles.
- Typed global request producers: [tech effects](../../../../src/app/core/systems/tech-effect.service.ts),
  [research arcs](../../../../src/app/core/systems/research-arc.service.ts),
  [bio composer](../../../../src/app/core/systems/bio-phase/bio-phase-composer.service.ts),
  [Mercury onboarding](../../../../src/app/core/systems/mercury-starting-build.service.ts),
  [Venus terraforming](../../../../src/app/core/systems/terraforming/terraforming-venus.service.ts).
- Focused lifecycle/regression coverage: [occurrences](../../../../src/app/core/systems/culture-event-occurrences.spec.ts),
  [live lifecycle](../../../../src/app/core/systems/culture-event-live-lifecycle.spec.ts),
  [reviewer regressions](../../../../src/app/core/systems/culture-event-reviewer-regressions.spec.ts),
  [timeline](../../../../src/app/core/systems/culture-event-timeline.spec.ts),
  [templates](../../../../src/app/core/systems/culture-event-templates.spec.ts),
  [completion](../../../../src/app/core/systems/culture-event.service-completion.spec.ts),
  [tasks](../../../../src/app/core/systems/culture-event-timers.spec.ts), plus existing split culture service,
  card/bell/shell, notification, request-producer and save specs/fixtures updated to required contracts.

### Capital identity and authored celebrations

- [Identity service](../../../../src/app/core/systems/settlement-identity.service.ts),
  [identity derivation](../../../../src/app/core/systems/colonization/colonization-identity.ts),
  [history model](../../../../src/app/core/models/colonization-history.model.ts),
  [identity validation](../../../../src/app/core/models/colonization-identity.validation.ts),
  [settlement detail](../../../../src/app/features/planet-panel/colonization/colonization-settlement-detail.component.ts)
  and [template](../../../../src/app/features/planet-panel/colonization/colonization-settlement-detail.component.html).
  Ordinary relocation commands/UI and obsolete relocation authoring removed; capital stays historical.
- [Shared identity tuning](../../../../public/data/colonization/shared.json),
  [Mars identity content](../../../../public/data/colonization/mars.json),
  [Venus identity content](../../../../public/data/colonization/venus.json),
  [Mars celebrations](../../../../public/data/culture-events/colonization-mars.json),
  [Venus celebrations](../../../../public/data/culture-events/colonization-venus.json).
  Separate civilization/terraforming/Highly Developed templates reuse compatible portraits; no new assets.

## Required public contracts

### Prepared reads/history — no active signals or annual award effect

- `evaluateColonizationMilestone(input: unknown, profiles: CivilizationProfiles): ColonizationMilestoneResult`.
  Query requires `economy: PlanetEconomyQuery`, `isUnlocked: boolean`, actual
  `venusSpin: 'spun' | 'unspun' | 'unresolved'`, `terminators: readonly MilestoneTerminatorFact[]`
  and `achievement: MilestoneAchievement | null`. Result is evaluated, invalid-input rejected or spin
  approval-required. Evaluated read exposes profileId/population/target, separate condition statuses,
  isEligible and preserved supplied achievement. No single score or inferred prototype output.
- `ColonizationMilestoneService.evaluate(input: unknown): ColonizationMilestoneResult` reads immutable
  prepared profiles; `terraformingCompletion(planetId: TerraformingPlanetId, state: PlanetTerraformingState | null,
  composer: PlanetBioComposerState | null): TerraformingCompletionRead` wraps canonical completion.
- `getTerraformingCompletion(definition: TerraformingPlanetData, state: PlanetTerraformingState | null,
  composer: PlanetBioComposerState | null): TerraformingCompletionRead` checks final active-path phase,
  recursive authored prerequisites and actual bio-composer owner/progress; never phase >=3 or civilization.
- `proposeCivilizationOccurrence(history: ColonizationMilestoneHistory, queue: CultureEventEntry[],
  read: ColonizationMilestoneRead, year: number, eventId: string): PreparedMilestoneProposal | null`;
  `proposeTerraformingOccurrence(history: ColonizationMilestoneHistory, queue: CultureEventEntry[],
  profileId: CivilizationProfileId, isComplete: boolean, year: number, eventId: string): PreparedMilestoneProposal | null`.
  Proposals return proposed/unchanged history+queue, record nullable year/profile once, and enqueue
  `${eventId}:${planetId}:${achievementField}`. They do not mutate live root or validate paid annual authority.
- `proposeHighlyDevelopedOccurrences(query: PlanetEconomyQuery, previous: PreparedHighlyDevelopedHistory,
  template: CultureEvent): PreparedHighlyDevelopedHistory | null` records ordinary settlement years once;
  queue identity `${template.id}:${planetId}:${settlement.id}:highly_developed`, saved historical settlement
  name context. Cloud/special projects do not acquire ordinary tiers. These years are prepared, not active saves.
- Authored targets: Mars/spun Venus 10m, unspun Venus 7m. Distinct inhabited environments count as a set;
  ordinary underwater Developed+ satisfies authored meaningful development. Outposts count population
  but not environments, ordinary production or coverage; their isolated imports cannot gate that coverage.
  Cross-kind duplicate IDs reject. Terminator presence gates coverage pending denominator approval.

### LIVE occurrence, action and root boundary

- `CultureEventRequest` requires `eventId: string`, `occurrenceId: string`, `context: CultureEventContext`;
  optional `priority: boolean`. `cultureEventRequested$: Subject<CultureEventRequest>` carries this shape.
  `globalCultureEventRequest(eventId: string, priority = false): CultureEventRequest` uses template ID as
  global occurrence ID. `getColonizationCultureRequest(event: ColonizationSimulationEvent): CultureEventRequest | null`
  uses `${cultureEventId}:${transitionId}` and historical settlement context.
- `CultureEventContext`: `{ kind: 'global' }`, `{ kind: 'planet'; planetId: PlanetId }`, or
  `{ kind: 'settlement'; planetId: 'mars' | 'venus'; settlementId: string; settlementName: string }`.
  Authored immutable template identity is separate from durable occurrence identity/context.
- `CultureEventAction` requires `occurrenceId: string` and `timelineRevision: number`; transient, not saved.
  `currentOccurrence: Signal<CultureEventEntry | null>` and `currentAction: Signal<CultureEventAction | null>`
  expose current identity; currentAction becomes null on revision mismatch before effect reconciliation.
  `currentEvent: Signal<CultureEvent | null>` is a fresh frozen rendered view, not mutable catalog content.
- `queueEvent(eventId: string, priority = false): void`, `queueOccurrence(request: CultureEventRequest): void`,
  `showEvent(occurrenceId: string): void`, `applyChoice(choice: CultureEventChoice, expected: CultureEventAction): void`,
  `closeCurrentEvent(expected: CultureEventAction): void`. Close/choice require the captured visible action;
  authored choice lookup uses current template's choice ID, consumes occurrence before effects/feedback,
  and rejects stale occurrence/timeline. Reentry/hydration guards stop old follow-up effects and audio.
- Root `addToEventQueue(entry: CultureEventEntry, displacedOccurrenceId: string | null = null): void`,
  `removeEventFromQueue(occurrenceId: string): void`, `recordEventHistory(entry: CultureEventHistoryEntry): void`,
  `completeCultureEvent(occurrenceId: string): boolean`,
  `recordColonizationWithCulture(state: ColonizationState, entries: readonly CultureEventEntry[]): void`.
  Prototype history and durable queue commit synchronously before bus feedback; missing subscriber cannot
  lose the celebration. Duplicate occurrence cannot enqueue/resolve twice. Priority marks actual displaced
  modal only, not queue position; unresolved history stays out of bell's read list.
- `CultureEventTimers` uses GameLoop `scheduleRealTimeTask()` cancellation and captured timeline revision;
  service/trigger reconciliation clears tasks/display/pause ownership, stale trigger batches stop, and
  `NotificationService.unreadNotifications` immediately hides prior-campaign unread state then clears it.
  No parallel queue or new culture scheduler. Generic TechEffect choice dispatch still deferred.

## Save schema, scope limits and approvals

- **Active save schema CHANGED:** `cultureEventQueue` records require eventId, occurrenceId, context,
  queuedAtYear, priority, wasInterrupted; `cultureEventHistory` records require eventId, occurrenceId,
  context, year, resolved. Exact validation rejects missing fields, duplicate occurrence identities,
  unresolved history without its pending entry, resolved history still pending, and mismatched shared
  template/context. Multiple occurrences sharing a template are valid. No migrations, versions, legacy
  aliases or missing-field defaults; discard incompatible development saves.
- **Prepared milestone history NOT active saves:** civilizationAchievement and terraformingCompletionAchievement
  remain supplied nullable year/profile facts; Highly Developed years remain proposal history. Live old
  colonization schema/runtime still owns types/stages/output. No funded v6 boundary or auto-award activation.
- No approvals resolved by this implementation. D5 viable mineral-producing unspun access and D9 progression
  remain open, as do canonical Earth/world habitability. [Kardashev](../../../../src/app/core/systems/kardashev.service.ts)
  still uses any planet >=100k and numeric phase >=3; Earth can satisfy colony predicate accidentally.
- [08 decisions](08-decisions.md) approve Terminator self-contained operation, not coverage denominator or
  equivalent-to-Developed meaning. Both stay blocked; no fake local mineral/component credit. Underwater
  Developed remains independent. Full05A, funded05, paid06 and live07 dependencies still block activation.
- Full primary/secondary-focus, geography/terrain/biome names/subtitles/tags are not integrated. Current
  identity reads old types/investment stages/projections; removing relocation does not complete v6 identity.
  Unresolved content-ID authoring and generic choice effects remain in TODO. No tourism/trade economy,
  arbitrary bonuses or population-loss effects. No empty asset work or invented approval claims.

## Validation and reviewer outcomes

- Main implementation's final `npm test -- --watch=false`: **364 suites / 3,043 tests passed**.
  `npm run build` passed; `get_errors` reported none. Known failing specs: none at that final run.
- Initial milestone focus: **5 suites / 56 tests**; then added collision and Highly Developed focus:
  **21 tests**. Culture focus: **21 suites / 125 tests**. These are implementation reports supplied for
  reconciliation; no test/build rerun in this documentation-only session.
- Fixed reviewer defects: outpost population/coverage isolation and cross-kind ID collision; stale action
  context/timeline; callback hydrate/reentry audio; mutable templates; unresolved bell duplicates; stale
  trigger batches; actual interrupted modal identity. Relevant regressions remain in source/spec groups above.
- Browser tools unavailable; no visual verification or external harness. Existing compatible portraits
  reused, no assets generated. Inherited unrelated loader EOF whitespace remains outside this docs scope.

## Exact next plan / first source entry points

Next numbered package: **[10 — shared colonization UI](10-colonization-ui.md)**. Only read-only typed UI
preparation against supplied/frozen facts may proceed now. No unpaid founding, guessed identity mapping,
fictional checklist eligibility or premature runtime/schema activation. First inspect
[panel state](../../../../src/app/features/planet-panel/colonization/colonization-panel-state.service.ts),
[panel actions](../../../../src/app/features/planet-panel/colonization/colonization-panel-actions.service.ts),
[action model](../../../../src/app/features/planet-panel/colonization/colonization-panel-action.model.ts),
[output component](../../../../src/app/features/planet-panel/colonization/colonization-output.component.ts),
[settlement detail](../../../../src/app/features/planet-panel/colonization/colonization-settlement-detail.component.ts),
[economy facade](../../../../src/app/core/systems/colonization-economy.service.ts),
[milestone facade](../../../../src/app/core/systems/colonization-milestone.service.ts) and
[milestone query](../../../../src/app/core/models/colonization-milestone-query.model.ts).

For playable activation, return first to **[05A producer closure](05-handoff.md#exact-next-slice--first-files-to-inspect)**:
[research owner](../../../../src/app/core/systems/research.service.ts),
[tech mutation owner](../../../../src/app/core/systems/tech-tree.service.ts),
[bio composer](../../../../src/app/core/systems/bio-phase/bio-phase-composer.service.ts),
[terraforming owner](../../../../src/app/core/systems/terraforming.service.ts),
[colonization year processor](../../../../src/app/core/systems/colonization/colonization-year-processor.ts),
[Mercury year processor](../../../../src/app/core/systems/mercury-build-year-processor.service.ts),
[timeline helper](../../../../src/app/core/services/game-state/timeline-year-effect.ts),
[root store](../../../../src/app/core/services/game-state/game-state.store.ts),
[exact save validator](../../../../src/app/core/services/save-schema.ts). Then approved05 funding,
paid06 transport/live07 adapters and coordinated exact cutover; wire Plan09 awards at stable annual state.