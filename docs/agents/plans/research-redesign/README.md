# Technical Implementation Plan: Research Redesign

Planning only. [Approved handoff](../../../Research/planning-handoff.md) and its linked decision
records own gameplay. [TODO](../../TODO.md) remains the implementation backlog. This programme
revises the implemented [Block 26](../../prompts/done/26-0-research-hub-v2-overview.txt) where it
conflicts with the 29 December design. Do not replay the old RP, multi-slot or transfer work.

## Recommended execution order

1. [Opening and single slot](01-opening-and-single-slot.md). Establish the campaign start and
   research occupancy contract without also rewriting the catalogue.
2. [Catalogue, gates and world milestones](02-catalogue-and-world-gates.md). Make one atomic ID
   cutover; verify Mars/Venus progression and outposts before adding more content.
3. [Mercury Overdrive and fabrication quotes](03-mercury-applied-effects.md) and
   [ordinary colony improvements](04-colony-applied-effects.md). Overdrive and Dense Living can
   land first. Release Molecular Fabrication only when both Mercury and colony payoffs work.
4. [Constellation map](05-constellation-map.md) and
   [Earth recovery and science arcs](06-culture-and-science-arcs.md). Map work can start once Plan
   02's node/gate types are stable; Earth and arc delivery does not require the map redesign.
5. [Funded fusion dispatch](07-fusion-settler-dispatch.md), then
   [shipment icons and recurring supply](08-orrery-supply-visuals.md). Neither needs the map or
   colony bonuses. Land dispatch before visual traffic so real departures have a verified source.
6. [Shared CME damage, timed maintenance and hardening](09-cme-and-hardening.md). Start isolated
   work after Plan 02's gate model and Plan 03A's Overdrive semantics. Ship the simulation only
   with working repair and player controls. Coordinate protected pricing with Plan 03B.
7. [Future projects: scope only](10-future-projects.md). No runtime changes authorized by this
   page. Plan later by project, not by the number of research nodes.

Steps 3–6 are workstreams, not a strict queue. For parallel work, serialize edits to shared
catalogue/layout JSON, root save contracts and chronology registration. Each branch rebases and
re-runs the affected integration checks before merging. No placeholder gate or paid feature with
no working payoff should ship while a dependency is outstanding.

## Architecture and handoff gates

- `DataService` validates authored JSON from `public/data`; `GameStateService` owns persisted
  facts and atomic mutations; systems derive quotes and rules from the same read-only signals the
  UI presents. Keep logic out of OnPush components and keep new logic files under 200 lines.
- Use the [existing chronology](../../architecture/state-and-loop.md) for timed work and catch-up.
  Year/month processors use the supplied date; the coordinator owns `effect()`/`untracked()`.
  Effects used for presentation must not award or bill again. Time-sensitive player commands
  synchronize once before revalidation. No new wall-clock game timers.
- Every save change updates the exact current shape, fresh defaults, serialization, validation
  and hydration together. Reject incoherent references before mutation. No old-save defaults,
  migrations, versions or retired-ID aliases. Use fresh dev saves after incompatible cutovers.
- Before Plan 01 changes code, establish a baseline with `npm test -- --watch=false` and
  `npm run build` as separate commands. Record actual failures without fixing unrelated code.
  Each plan names focused Vitest coverage; run `npm run build` at model/data/wiring cutovers and
  run both full commands before programme sign-off. Use built-in browser checks or manual
  playtest; no external harness or E2E. Update affected code-map sub-maps as public APIs change.
- Keep non-required biology refinement, extra upkeep/failure, new logistics payments and local
  Mercury power admission out of this programme. Unresolved design points block only the
  affected milestone. Proposed resolutions in these files are not approvals.
