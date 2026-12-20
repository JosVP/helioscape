# Colonization v6 — authority, status and delivery index

## Authority and scope

- [Colonization GDD v6](../../../GDD/Helioscape%20-%20Colonization%20GDD%20-%20Version%206.md) owns gameplay.
- [Addendum 2 — region size](../../../GDD/Helioscape%20-%20Colonization%20GDD%20-%20Addendum%202%20-%20Region%20Size%20%28Revised%29.md) supplements ordinary settlement scale. Live POC calculations use labelled mock geography; final authored geography remains release work.
- [Technical implementation guide](../../../GDD/Helioscape%20-%20Colonization%20Technical%20Implementation%20Guide.md) guides implementation except where [AGENTS.md](../../../../AGENTS.md) overrides it.
- [Architecture index](../../ARCHITECTURE.md) and [decision index](../../DECISIONS.md) route canonical implementation and approval records.
- [public/data/colonization/shared.json](../../../../public/data/colonization/shared.json) is active colonization tuning. Use [src/main.ts](../../../../src/main.ts).
- [TODO.md](../../TODO.md) owns deferred implementation only.
- This programme supersedes conflicting older colonization milestones and the old Block 0–17 sequence. Preserve working dependencies and use the Plan01–12 sequence below.

## Status

Approved Plans01–05 runtime paths are active and verified: exact resident/save state, population
progression, annual economy, Mercury claims and funded transport all use the coordinated root and
chronology boundaries. Zero-Habitability founding follows standard reach/site/funding rules; shared
imports and the D2 resident-shortage rule apply. The current D2 growth curve is intentional: percentage
growth slows as population rises, while annual additions may rise; large increases come from allocated
settlers. Mercury replenishment targets are player-editable, persisted in the exact save schema, and
shared by Dyson preview and annual claims.

Cloud project orders fund components and reserve passenger support, with flights held on Earth until
deliveries complete. Venus founding and descent cover all six path/environment combinations with save
and catch-up tests. On 2026-12-17, the user blind-approved eligible Venus landing visuals and the
Terminator POC route/visuals for plan closure, pending one full colonization playthrough and later
feedback. Plan11's remaining visual and device checks were also blind-approved for POC closure.
These approvals do not claim those checks passed; see the [playtest checklist](playtest-items.md).
Final human-authored Venus geography and Terminator route
remain release work, not plan blockers. The exact discriminated resident/save schema and current-catalog
reference checks are active. Plan02 POC geography/reach uses explicitly labelled AI data; human-authored
production maps remain a release replacement, not a plan blocker. Chemical settler dispatch/countdown
use the shared analytical orrery window-close schedule, and shared Earth settler grants are active.
Per-settlement Highly Developed years and Mars/Venus civilization/terraforming achievements persist in
exact planet milestone history with authored occurrences. Venus physical spin follows a completed moon
impact; operational mirrors select the spun-like civilization profile without physically changing spin.
First Era checks the approved durable Mars/Venus achievement facts plus 50% Dyson coverage. No save
migrations or compatibility aliases.

## Dependencies and delivery

1. [Plan01 — contracts, state and persistence](01-contracts-state.md), [handoff](01-handoff.md).
2. [Plan02 — geography, projections and reach](02-geography-reach.md), after Plan01, [handoff](02-handoff.md).
3. [Plan03 — population, tiers and secondary focus](03-population-focus.md), after Plan01, [handoff](03-handoff.md).
4. [Plan04 — production and reserve kernel](04-economy-reserves.md), after Plans01 and 03, [handoff](04-handoff.md).
5. [Plan05 — Mercury allocation and atomic funding](05-mercury-allocation.md), after Plan04, [chronology handoff](05-handoff.md).
6. [Plan06 — settlers and launch allocation](06-settlers-transport.md), after Plans02, 03 and 05, [handoff](06-handoff.md).
7. [Plan07 — Venus cloud, descent and underwater](07-venus-environments.md), after Plans02–06, [handoff](07-handoff.md).
8. [Plan08 — Terminator project](08-terminator-project.md), after Plans05 and 07, [decisions](08-decisions.md).
9. [Plan09 — milestones, identity and culture](09-milestones-culture.md), after Plans04–07, [handoff](09-handoff.md), [decisions](09-decisions.md).
10. [Plan10 — colonization UI](10-colonization-ui.md), progressive slices after relevant APIs and complete after Plans06, 07 and 09.
	Preparation sequence completed before Plan11:
	- [10-A — spherical area and strict contracts](10-a-region-area-contracts.md), prepared; [source handoff](10-a-handoff.md).
	- [10-B — complete-group normalization and size catalog](10-b-region-size-catalog.md), prepared after A; [source handoff](10-b-handoff.md).
	- [10-C — shared population capacity and production](10-c-population-production-scale.md), prepared after B; [source handoff](10-c-handoff.md).
	- [10-D — prepared region-scale UI](10-d-region-scale-ui.md), prepared after C; [source handoff](10-d-handoff.md).
	- [10-E — integration validation and Plan11 preparation gate](10-e-reconciliation-validation.md), validated after D; [source handoff](10-e-handoff.md).
	These handoffs describe their preparation checkpoints, not the current runtime status.
11. [Plan11 — globe regions, markers and links](11-globe-rendering.md), after Plans02, 07, 10 and the 10-E preparation gate; [handoff](11-handoff.md). POC complete with remaining visual and device checks blind-approved; production content and technical follow-up remain separate release work.
12. [Plan12 — outposts and release checks](12-outposts-validation.md), POC complete after Plans05 and 09–11; playtesting and human-authored release content remain.
13. [Plan13 — Venus, moon water and discoveries](13-venus-moons-water-life.md), POC complete; playtesting and human-authored release content remain.

## Delivery rule

Implement one plan or mergeable slice at a time. Terminator and late outposts are independently gated branches. UI and renderer work may proceed against frozen typed read models. Do not run agents concurrently on shared state/model/facade files.

The 10-A–E sequence prepared spherical area, complete-group medians/terciles, shared capacity and
UI before renderer work. Annual runtime paths now use validated mock geometry for POC calculations;
final map authoring remains release work. The mock `purpose` stays explicit;
missing geometry remains unavailable. Never use invented reference areas, subset medians or
multiplier-one defaults. See [planning handoff](10-reconciliation-handoff.md).

## Verification

Latest recorded validation passed **558 test files / 4,392 tests**, including the ocean-dependent
marker-tier regression, and the production build. The build retains a 66-byte stylesheet budget
warning and the test run emitted jsdom canvas warnings. See
[TODO](../../TODO.md) and owning handoffs for scope. Plans07/08 and 11 include blind
approvals for POC closure, not proof that all visual or device checks passed. The user's
[playthrough](playtest-items.md) and feedback remain pending. Final human-authored geography and
technical compatibility follow-up remain release work.

Historical 10-E preparation validation passed 10 new suites / 76 tests, the full 409-suite / 3,533-test
run and production build on 2026-12-11. Source changes continue to use focused Vitest coverage, then
`npm test -- --watch=false` and `npm run build` as separate commands.

## Gate ownership

Do not duplicate gate values here. Exact decisions remain in the owning Plan01–12 documents and [DECISIONS.md](../../DECISIONS.md) routes to them.
