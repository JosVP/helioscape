# Helioscape — decision index

Read only the relevant category. Implementation lives in [TODO](TODO.md); this is not a second backlog.
**Open** means no approval: linked proposals are suggestions, never shipped defaults.
**Approved** means decided, not necessarily implemented. Keep exact values in linked records rather
than duplicating them here. Record new approvals beside their owning specification, then update this index.

## Colonization — economy and population

Detailed questions/proposals: [programme gates](plans/colonization-v6/README.md#3-document-gaps-and-decision-gates).

- **Open D1:** import conversion vectors (including Earth food), and how colony supply claims Mercury
  production/fabrication/launch capacity instead of merely subtracting stored Ore.
- **Open D2:** shortages/priorities; founding/growth payment timing; allocation reservation/edit/cancel/
  shortfall rules; secondary facility activation price. No debt, negative stocks or population loss.
- **Open D3:** finite regional potential formula for secondary-output cap; supplied inputs are not approval.
- **Open D4:** handling existing reserves after capacity shrink; retention proposal is not approved.
- **Open transport tuning:** annual settler rate/scope/unlock and shared travel/window mapping;
  2,000/year remains a proposal. Natural-growth/City role tuning also needs authoring/approval.
  [Transport plan](plans/colonization-v6/06-settlers-transport.md),
  [population plan](plans/colonization-v6/03-population-focus.md).
- **Open D10:** sealed-pioneer capacity/tiers at zero Habitability; zero-Fertility role output;
  cloud tier/development/secondary-focus permissions.

## Colonization — geography and Venus

- **D5 deferred by user (2026-11-24):** viable local minerals for unspun Venus. Land Mining is **not**
  approved; imports cannot count as local production. [Record](plans/colonization-v6/09-decisions.md#d5--explicitly-deferred).
- **Open D7:** Mars coastline survival without marine conversion/population loss; descent starting tier
  versus population tiers; surface/coastal/underwater founding permissions and secondary treatment.
- **Open geography:** actual shared-edge planetary boundaries, final atmospheric names/positions,
  environment/POI permissions and recommendations. Samples/placeholders are not production geography.
  [Geography plan](plans/colonization-v6/02-geography-reach.md).
- **Open D8:** stable visual-parent tie-break, separate cloud links, Venus projection palette/meters.
  Connections are presentation, not supply routes. [D8 detail](plans/colonization-v6/README.md#d8--visible-topology-and-presentation).

## Terminator megaproject

- **Approved 2026-11-22:** availability concept, self-contained operation, capacity/modules, construction
  tuning and completed-bed reservation/retention. Exact costs, years and constraints:
  [08 decisions](plans/colonization-v6/08-decisions.md#approved).
- **Approved 2026-11-24:** exclude internal demand from ordinary three-resource coverage; no planetary
  production credit; residents count population/diversity.
  [Coverage record](plans/colonization-v6/09-decisions.md#d6--terminator-coverage-approved-development-unresolved).
- **Open D6:** final route/safety, component cost/time splits/unlock bindings and natural-growth rate.
  Paid maintenance and equivalent-to-Developed qualification remain disabled pending separate approval;
  commissioning/modules do not grant development. Route drafting permission is not route approval.

## Progression and outposts

- **D9 progression approved 2026-11-24:** First Era Complete requires permanent Mars/Venus civilization,
  separate Mars/Venus terraforming completion, and ≥50% Dyson. Different worlds may satisfy achievements;
  no extra Earth/habitability gate. [Exact record](plans/colonization-v6/09-decisions.md#d9--first-era-complete-progression-approved).
- **D9 outposts open:** late-universe arc unlock/discoveries, funding limits and per-world sites.
  Progression approval does not authorize outposts or new generic RP bonuses.
  [Outpost plan](plans/colonization-v6/12-outposts-validation.md).

## Other simulation and platform decisions

These are specification questions, not previously approved defaults:

- **Phase-event costs:** whether `dysonPercent` reserves/borrows/spends capacity and how
  `mercuryComponents` is fulfilled. [Cost owner](../../src/app/core/systems/terraforming/terraforming-cost.service.ts).
- **Science probes:** mission rules, timing and returned-data path bonus before implementing new state.
  [GDD](../GDD/main-gdd.md).
- **Orbital health/power:** maintenance/degradation/repair/CME interactions and output-scaling rules.
  [GDD](../GDD/main-gdd.md).
- **Mercury routing:** resource-flow/connectivity and unit movement rules; no inferred power simulation.
  [Mercury GDD](../GDD/mercury-additions.md).
- **Desktop capability:** choose supported Tauri persistence/fullscreen APIs and verify runtime VSync
  capability before promising controls. This needs technical validation, not arbitrary gameplay tuning.
  [Desktop architecture](ARCHITECTURE.md).

## Maintenance rule

TODO contains only remaining actions and short blockers. Keep completed work out; use Git history and
existing handoffs for evidence. Do not copy entire decision records/status reports into TODO or preload
all linked documents. Approved records remain durable even after their implementation task is removed.