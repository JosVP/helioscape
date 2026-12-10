# Colonization v6 — authority, status and delivery index

## Authority and scope

- [Colonization GDD v6](../../../GDD/Helioscape%20-%20Colonization%20GDD%20-%20Version%206.md) owns gameplay.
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
11. [Plan11 — globe regions, markers and links](11-globe-rendering.md), after Plans02, 07 and 10.
12. [Plan12 — outposts and release checks](12-outposts-validation.md), after Plans05 and 09–11.

## Delivery rule

Implement one plan or mergeable slice at a time. Terminator and late outposts are independently gated branches. UI and renderer work may proceed against frozen typed read models. Do not run agents concurrently on shared state/model/facade files.

## Verification

Source-changing work uses focused Vitest coverage, then `npm test -- --watch=false` and `npm run build` in separate visible commands. This documentation-only reconciliation does not rerun them.

## Gate ownership

Do not duplicate gate values here. Exact decisions remain in the owning Plan01–12 documents and [DECISIONS.md](../../DECISIONS.md) routes to them.
