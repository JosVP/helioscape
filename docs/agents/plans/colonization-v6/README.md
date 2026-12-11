# Colonization v6 — authority, status and delivery index

## Authority and scope

- [Colonization GDD v6](../../../GDD/Helioscape%20-%20Colonization%20GDD%20-%20Version%206.md) owns gameplay.
- [Addendum 2 — region size](../../../GDD/Helioscape%20-%20Colonization%20GDD%20-%20Addendum%202%20-%20Region%20Size%20%28Revised%29.md) supplements ordinary settlement scale; 10-A–E area/catalog/capacity/UI parity is validated for Plan11 preparation, not live activation.
- [Technical implementation guide](../../../GDD/Helioscape%20-%20Colonization%20Technical%20Implementation%20Guide.md) guides implementation except where [AGENTS.md](../../../../AGENTS.md) overrides it.
- [Architecture index](../../ARCHITECTURE.md) and [decision index](../../DECISIONS.md) route canonical implementation and approval records.
- [public/data/colonization/shared.json](../../../../public/data/colonization/shared.json) is active colonization tuning. Use [src/main.ts](../../../../src/main.ts).
- [TODO.md](../../TODO.md) owns deferred implementation only.
- This programme supersedes conflicting older colonization milestones and the old Block 0–17 sequence. Preserve working dependencies and use the Plan01–12 sequence below.

## Status

The coordinated v6 colonization runtime/schema cutover is not activated. Plan09 live culture contracts are active as described in the owning handoff. Prepared milestone history is not assumed in live saves. Read latest handoffs and source, not previous chat transcripts. No save migrations or compatibility aliases.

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
	Before Plan11, execute one fresh chat per reconciliation plan, in this exact order:
	- [10-A — spherical area and strict contracts](10-a-region-area-contracts.md), prepared; [source handoff](10-a-handoff.md).
	- [10-B — complete-group normalization and size catalog](10-b-region-size-catalog.md), prepared after A; [source handoff](10-b-handoff.md).
	- [10-C — shared population capacity and production](10-c-population-production-scale.md), prepared after B; [source handoff](10-c-handoff.md).
	- [10-D — prepared region-scale UI](10-d-region-scale-ui.md), prepared after C; [source handoff](10-d-handoff.md).
	- [10-E — integration validation and Plan11 preparation gate](10-e-reconciliation-validation.md), validated after D; [source handoff](10-e-handoff.md).
	Read each executor's handoff plus source before continuing. Plans are not completion evidence.
11. [Plan11 — globe regions, markers and links](11-globe-rendering.md), after Plans02, 07, 10 and the 10-E preparation gate. Live geography/runtime approvals remain separate.
12. [Plan12 — outposts and release checks](12-outposts-validation.md), after Plans05 and 09–11.

## Delivery rule

Implement one plan or mergeable slice at a time. Terminator and late outposts are independently gated branches. UI and renderer work may proceed against frozen typed read models. Do not run agents concurrently on shared state/model/facade files.

The 10-A–E sequence prepares spherical area, complete-group medians/terciles, shared capacity and
honest UI before renderer work. No final map authoring or 05A runtime cutover is required to validate
synthetic preparation; missing real geometry remains explicitly unavailable. Never use placeholder
reference areas, subset medians or multiplier-one defaults. See [planning handoff](10-reconciliation-handoff.md).

## Verification

Source-changing work uses focused Vitest coverage, then `npm test -- --watch=false` and `npm run build` in separate visible commands. 10-E passed 10 new suites / 76 tests, full 409 suites / 3,533 tests and production build on 2026-12-11. Browser visual verification unavailable. Plan11 preparation gate is open; final maps, owning runtime/funding cutovers and live release approval remain separate.

## Gate ownership

Do not duplicate gate values here. Exact decisions remain in the owning Plan01–12 documents and [DECISIONS.md](../../DECISIONS.md) routes to them.
