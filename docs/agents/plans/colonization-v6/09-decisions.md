# Plan09 — user decisions — 2026-11-24

Interactive approvals recorded **2026-11-24**. Read with [Plan09](09-milestones-culture.md),
[programme index](README.md#gate-ownership), [08 decisions](08-decisions.md)
and the historical [09 handoff](09-handoff.md). Deferred implementation remains solely in
[TODO](../../TODO.md); this record is not a parallel backlog.

## 2026-12-16 — colonization events are narrative-only

The user approved keeping Mars/Venus colonization milestone and research-outpost finding templates
narrative-only, with no choices or gameplay effects. Keep their `choices` arrays empty; do not add
unapproved bonuses, penalties or population changes. This approval does not change other culture-event
catalogs.

## D5 — unspun Venus and day/night mirrors

Approved 2026-12-16: physically unspun Venus without operational day/night mirrors retains
the 7-million population and environmental requirements, but has no local-Minerals coverage
condition. Residents still consume Minerals; imports remain imports, not local production.
Once the mirrors are operational, use the full spun profile, including 10 million residents and
local Minerals coverage. Past achievements remain permanent.

Physical spin-up means the player-authorized moon has actually impacted Venus, not merely that the
mission was selected or that a solar-day threshold was crossed. Europa remains the sole current
impactor, producing a 2–8 Earth-day solar day. The unspun solar day remains about 117 Earth days.
The mirror option is hidden and unavailable once Venus is physically spun up.

## D6 — Terminator coverage and development approved

- Exclude self-contained internal Food/Minerals/Components demand from the **ordinary planetary
  coverage denominator**. Zero ordinary resource-pool consumption and zero planetary local-production
  credit: internal self-sufficiency is not an export or a fictitious planetary producer.
- Residents count toward total planetary population and inhabited Terminator environment diversity.
- **Later approval 2026-11-25:** meaningful development qualifies at 600,000 actual Terminator
  residents, fixed independently of expansions. Neither commissioning, modules nor reserved/incoming
  residents alone qualify. No ordinary tier/production credit. Underwater Developed+ remains an
  independent alternative; this supersedes disabled qualification.
- **Implementation update 2026-12-16:** the annual Venus profile query includes actual Terminator
  residents in population/diversity and its 600,000 threshold; boundary and ordinary coverage-exclusion
  tests pass. Annual-root coverage now verifies the exact threshold, hydration/replay prevention and
  stepped/hydrated versus three-year coalesced equality; remaining culture/identity acceptance is tracked
  in Plan09.
- This resolves only the denominator question left open in [08 decisions](08-decisions.md).
  Natural growth and funded resident transport are active; final human-authored route approval,
  maintenance events and full annual milestone/culture acceptance remain open.

## D9 — First Era Complete progression approved

Replace the old `two_habitable_worlds` requirement. **Exactly three conditions, all required:**

1. At least one of **Mars or Venus** has earned its permanent historical self-sufficiency/civilization
   achievement under the existing authored profile requirements, including population and local
   Food/Minerals/Components production coverage plus applicable profile conditions.
2. At least one of **Mars or Venus** has earned its **separate canonical terraforming-complete
   achievement**, including actual final-path and bio completion where required.
3. **Dyson coverage ≥50%.**

User explicitly confirmed **different planets may satisfy the two achievements**. Civilization and
terraforming achievements are independent and permanent: civilization does not require terraforming,
and later deficits do not revoke earned civilization history. Earth does not qualify merely by existing.
Do not add a fourth Earth/world habitability gate; canonical Earth habitability need not be decided
for this milestone.

Outposts remain owned by Plan12; progression approval alone does not implement them.

## Scope and next integration boundary

Runtime activation and acceptance remain tracked by [Plan09](09-milestones-culture.md) and
[TODO](../../TODO.md). Decisions do not by themselves establish that all owner-specific systems
are implemented or verified.