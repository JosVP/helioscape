# Plan09 handoff — active Venus/Mars awards + LIVE culture safety — 2026-12-15

**Historical handoff:** later POC runtime integration and acceptance are complete. Current status is
in [Plan09](09-milestones-culture.md) and the [programme index](README.md).

Read this handoff **plus source**, not previous transcripts. User requested Plan09 implementation;
independent preparation, Mars/Venus awards and live culture/persistence safety are implemented, **not coordinated v6
runtime activation**. Dependencies: [07 handoff](07-handoff.md), [08 decisions](08-decisions.md),
[05A handoff](05-handoff.md), [programme](README.md), [Plan09](09-milestones-culture.md).
Deferred work lives solely in [TODO](../../TODO.md), not a parallel backlog here.

## Live milestone follow-up — 2026-12-15

Annual settlement writes first Highly Developed year per ordinary settlement into exact
planet-owned milestone history and atomically enqueues its settlement-scoped authored event.
Mars and Venus civilization and canonical terraforming-completion awards commit history and
occurrences through the annual root. Plan 13 generalizes the completed impact fact to any chosen moon;
Venus profile selection uses that physical impact fact
and completed day/night mirrors, not the opening choice or a solar-day cutoff.
Kardashev First Era requires independent durable Mars/Venus facts and Dyson coverage ≥50%; Earth,
current phase and current population cannot substitute.
The 2026-12-16 Venus live integration also qualifies the exact unspun 600,000-resident Terminator
threshold through the annual root, persists the civilization occurrence, hydrates the save, and
confirms a later annual commit does not replay the award.
The exact save validator and fixtures require history; hydration preserves it, and event removal does
not make milestones replayable. Live tests cover shared templates, save/hydrate and cross-world
achievement combinations, and Venus physical-spin selection at the annual root. Residual Plan09
identity/UI integration remains tracked in [TODO](../../TODO.md).

## Historical approval delta — 2026-11-24

The implementation/validation and then-unresolved approvals below remain a **2026-11-23 snapshot**.
This historical snapshot is superseded by the current status above and later approvals in
[09 decisions](09-decisions.md).
[09 decisions](09-decisions.md) now approve Terminator internal-demand exclusion from ordinary coverage
denominators (zero pool consumption/planetary production credit; population/diversity count), and D9's
exact three-condition First Era replacement: Mars/Venus historical civilization, Mars/Venus canonical
terraforming-complete achievement (different planets allowed), and ≥50% Dyson coverage. No fourth
Earth/world habitability gate. Achievements independent/permanent; later deficits do not revoke civilization.
D5 explicitly deferred, no land Mining approval; Terminator meaningful development stays disabled,
with neither commissioning nor modules qualifying. D9 outpost unlock/funding/sites remain unresolved.
The decisions did not themselves activate runtime wiring. Mars awards and the First Era selector are
active as described above; Venus evaluation is now wired using the provisional physical-spin cutoff.
D5 viability and coordinated v6 cutover remain gated.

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

### Prepared evaluators/proposals and active annual awards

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
  name context. Cloud/special projects do not acquire ordinary tiers. The annual root commits these
  years and occurrences to exact saved history.
- Authored targets: Mars/spun Venus 10m, unspun Venus 7m. Distinct inhabited environments count as a set;
  ordinary underwater Developed+ satisfies authored meaningful development. Outposts count population
  but not environments, ordinary production or coverage; their isolated imports cannot gate that coverage.
  Cross-kind duplicate IDs reject. Terminator residents are excluded from ordinary coverage demand
  and receive no ordinary production credit; they still count toward planetary population/diversity.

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
  No parallel queue or new culture scheduler. Authored TechEffect choices dispatch through
  `TechTreeService.applyEffects()` using the occurrence planet, one effect at a time with stale-timeline
  and duplicate-resolution guards.

## Save schema, scope limits and approvals

- **Active save schema CHANGED:** `cultureEventQueue` records require eventId, occurrenceId, context,
  queuedAtYear, priority, wasInterrupted; `cultureEventHistory` records require eventId, occurrenceId,
  context, year, resolved. Exact validation rejects missing fields, duplicate occurrence identities,
  unresolved history without its pending entry, resolved history still pending, and mismatched shared
  template/context. Multiple occurrences sharing a template are valid. No migrations, versions, legacy
  aliases or missing-field defaults; discard incompatible development saves.
- **Active exact planet milestone history:** civilizationAchievement, terraformingCompletionAchievement
  and per-settlement Highly Developed years are saved and validated. The annual root commits Mars and
  Venus civilization/terraforming facts and authored occurrences; Venus profile classification uses
  completed impact and operational mirrors.
- [Kardashev](../../../../src/app/core/systems/kardashev.service.ts) First Era now requires durable Mars/Venus
  civilization history, independent canonical terraforming-completion history, and Dyson coverage ≥50%.
  Same-world and cross-world achievements qualify; Earth, phase labels and population alone do not.
- D9 progression and the Terminator denominator are approved decisions, not approvals granted by this
  implementation. Unmirrored unspun Venus has no local Minerals coverage requirement, while its demand
  remains real. Outpost activation remains Plan12 work. Never infer physical spin from the opening choice.
- [08 decisions](08-decisions.md) approve Terminator self-contained operation and 600,000-resident
  meaningful development; [09 decisions](09-decisions.md) approve denominator exclusion. The evaluator
  now follows the approved denominator rule, and annual Terminator runtime wiring is active. Plan08's
  POC route/UI acceptance was blind-approved for closure on 2026-12-17, pending the user's full
  colonization playthrough; final authored route approval remains release work. Underwater Developed
  remains independent. Funded05, paid06 and live07 integration are active.
- Saved primary/secondary focus, current-tier pioneer/metropolis, region and active-biome tags are live.
  Authored ordinary subtitles now resolve actual focus, active region/biome and founding year. Cloud
  subtitles intentionally omit provisional site geography; richer cloud terrain narrative awaits approved
  atmospheric authoring.
- Authored culture-choice `TechEffect`s now dispatch through `TechTreeService.applyEffects()` one effect
  at a time, using the durable occurrence planet and retaining stale-timeline checks. Duplicate choice
  resolution applies effects once. The user approved Mars/Venus colonization milestone and outpost
  finding templates as narrative-only with no choices or effects; other culture-event catalogs remain
  outside that decision.
- Seven missing research/fork event templates now resolve; a whole-catalog test checks loaded research,
  milestone, terraforming, bio and culture references. Each uses an obvious AI portrait placeholder;
  final art remains a replacement task.
  Removing relocation does not complete v6 identity.
  Further effect-content authoring for unapproved event catalogs remains in TODO; generic effect
  dispatch is implemented. No tourism/trade economy, arbitrary bonuses or population-loss effects.
  No empty asset work or invented approval claims.

## Validation and reviewer outcomes

- Main implementation's final `npm test -- --watch=false`: **364 suites / 3,043 tests passed**.
  `npm run build` passed; `get_errors` reported none. Known failing specs: none at that final run.
- Initial milestone focus: **5 suites / 56 tests**; then added collision and Highly Developed focus:
  **21 tests**. Culture focus: **21 suites / 125 tests**. These are implementation reports supplied for
  reconciliation; no test/build rerun in this documentation-only session.
- Fixed reviewer defects: outpost population/coverage isolation and cross-kind ID collision; stale action
  context/timeline; callback hydrate/reentry audio; mutable templates; unresolved bell duplicates; stale
  trigger batches; actual interrupted modal identity. Relevant regressions remain in source/spec groups above.
- Browser inspection was not part of this historical validation; Plan07/08 visual acceptance was
  blind-approved for POC plan closure on 2026-12-17, pending the user's full playthrough. No external
  harness was used. Existing compatible portraits reused, no assets generated. Inherited unrelated
  loader EOF whitespace remains outside this docs scope.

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