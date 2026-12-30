# Helioscape — remaining work

Single source of truth for unfinished implementation. Delete completed items; no completed archive.
Decisions/questions: [decision index](DECISIONS.md). Detail belongs in linked plans, not repeated here.
Prepared kernels are not live gameplay. POC implementation may use validated AI/mock content; keep
human-authored replacements tracked separately and do not call placeholder content production-ready.
Priority: gameplay, correctness and usable game controls first; broad accessibility later ([policy](../../AGENTS.md#product-interaction-and-current-priorities)).

## Colonization v6 — remaining work

Plans 01–13 are closed for the playable POC, not final release. Current status and verification
are in the [programme index](plans/colonization-v6/README.md); blind approvals and manual checks
are in the [playtest checklist](plans/colonization-v6/playtest-items.md).

- [ ] **Human-authored geography (release-only; not a POC/plan blocker):** replace the AI/POC Mars and
  Venus surface boundaries, names/region definitions, adjacency, projection permissions and
  recommendations when the user has authored them. Replace the Venus atmospheric site positions and
  adjacency graph in the same pass. Replace `public/data/ai/colonization/outposts/mars.json` and
  `venus.json` with human-authored site locations, mission purpose, cost/support tuning, and approved
  findings, schedules and culture references. Replace
  `public/data/ai/colonization/outposts/jupiter.json`,
  `public/data/ai/colonization/outposts/saturn.json`,
  `public/data/ai/colonization/outposts/uranus.json` and
  `public/data/ai/colonization/outposts/neptune.json` with reviewed orbital-station/atmospheric-
  platform sites, safety and mission assumptions, complete project costs, Mercury transit/delivery
  contracts, support terms, and distinct authored findings. Replace
  `public/data/ai/colonization/outposts/europa.json` and `enceladus.json` with reviewed moon sites,
  costs, support and life-discovery narratives. Replace
  `public/assets/ai/portraits/colonization/outer-world-outpost-discovery.svg` with reviewed event
  portrait art. Replace provisional ocean height bands, growth points, submerged biome, dry and
  underwater trait tuning, and landing sites in `public/data/ai/colonization/poc-geography/mars.json`
  and `venus.json` with geography and traits aligned to the final ocean artwork. Update paths,
  purpose labels and validators; do not remove the AI datasets until their replacements are complete
  and verified.
- [ ] **Globe release follow-up:** replace role icons at
  `public/assets/ai/icons/colonization/agriculture.svg`, `mining.svg` and `city.svg` with authored
  art; complete authoritative atmospheric and Terminator integration and final route/safety approval.
  Verify narrow-region, seam/pole and style parity on representative supported devices, including an
  actual eight-sampler GPU if supported, and monitor resources/listeners over longer focus/destroy
  cycles. These checks were blind-approved for Plan11 POC closure, not verified or waived for release.
  Available-device evidence and its limits are in the [Plan11 handoff](plans/colonization-v6/11-handoff.md).
  The user's manual checks for all blind approvals are in the
  [playtest checklist](plans/colonization-v6/playtest-items.md).
## Correctness and content

- [ ] **Phase-event payments:** reject unaffordable/stale responses before mutation; honor reservations
  and implement approved non-resource costs with visible blockers and one-shot payment tests.
  Mid-phase remedies deploy instantly after one material payment, not via fabrication/delivery;
  author named equipment prices replacing generic tokens. Keep fixed power until actual phase end.
  [Cost owner](../../src/app/core/systems/terraforming/terraforming-cost.service.ts).
- [ ] **Culture choices:** author intended non-empty effects. Generic authored `TechEffect`s now route
  through `TechTreeService.applyEffects()` with occurrence-context planet and exactly-once resolution
  coverage; preserve existing tag/spin behavior. Content authoring remains open.
  [Choice owner](../../src/app/core/systems/culture-event-actions.ts).
- [ ] **Culture portraits:** replace the seven AI research/fork event portraits under
  `public/assets/ai/svg/portraits/`: `ce_food_fork_naturalist.svg`, `ce_food_fork_architect.svg`,
  `ce_megacity_50m.svg`, `ce_underground_people.svg`, `ce_grid_prevents_famine.svg`,
  `ce_neural_digital_debate.svg` and `ce_automation_what_do_humans_do.svg`.
- [ ] **Earth recovery art:** replace the obvious 1280×720 placeholders
  `public/assets/ai/vignettes/earth-recovery/compact-city.svg`, `last-quarry.svg`,
  `coast-cleanup.svg`, `climate-recovery.svg`, `ocean-recovery.svg`, `soil-recovery.svg` and
  `rewilding.svg` with final compact-neighbourhood, restored-quarry, clean-coast, climate-repair,
  recovering-reef, living-soil and connected-wildlands artwork, keeping research outcome paths aligned.

## Future simulation

- [ ] **Research redesign:** implement the [staged plans](plans/research-redesign/README.md)
  after review. Opening, single research slot, catalogue cutover and automatic milestones are
  implemented, along with Overdrive, universal Mercury-resource savings and ordinary colony
  growth/production benefits, the connected constellation, Earth recovery endpoints, Hadal research
  and ongoing outpost science records. Remaining implementation begins with Plan 07.
- [ ] **Settler dispatch and shipment presentation:** implement confirmed fusion departures, exactly-once
  ready-cloud launches, cargo icons and funded five-year recurring supply visuals with staggered routes.
  Keep annual import economics unchanged. See the
  [dispatch](plans/research-redesign/07-fusion-settler-dispatch.md) and
  [visuals](plans/research-redesign/08-orrery-supply-visuals.md) plans.
- [ ] **Future research projects — scope before coding:** define funded He-3 extraction, lens,
  engine and resort packages/budgets/completion states; seed-ship runtime remains tracked below.
  Composer-specific organism alternatives remain a later refinement, not this plan's build scope.
  [Scope](../Research/research-tree-and-gameplay-proposal.md#7-remaining-approval-questions).
- [ ] **Local Mercury power:** implement approved early solar generation/consumer admission,
  queued power claims and cancellation release; show sidebar available/used/pending power.
  Preserve starter mission; integrate CME damage and factory-pause/mining-first recovery after
  the approved protected-mining/automatic non-mining pause-resume contract. Author paid receiver
  price/work/ID; require real generating swarm. No starting Dyson/fusion supply or free receiver.
  [Contract](../GDD/mercury-additions.md#local-mercury-power--approved-10-december-2026-not-implemented).
- [ ] **Science probes — explicitly deferred 2026-11-25:** establish a distinct player benefit
  before implementation. No optional mission/cost system, work-reduction bonus or new terraforming
  gate approved. Survey findings as world-building/readiness narration remain a possible direction.
  Earlier Mars/Venus timings are provisional concept tuning only; preserve existing Europa impact/
  Jovian export behavior. Revisit after design approval, not as part of the current build.
  [Domain map](../code-map/orrery-and-planet-panel.md).
- [ ] **CME damage/power:** finish repair/research/indicator contracts, then activate shared scheduled
  Mercury/Dyson CMEs, saved damage and effective output under the coordinated chronology.
  [Implementation plan](plans/research-redesign/09-cme-and-hardening.md).
  Use the [29 December split research decision](../Research/research-tree-and-gameplay-proposal.md#b-mercury-engineering),
  not the old single research node; maintenance capacity remains independent of normal construction.
  No age wear, essential planetary failures or automatic Mercury upkeep. First-damage modal never
  pauses; later notifications reopen it, with a red/exclamation Dyson damage trigger. Reuse existing
  Dyson overview and do not duplicate Mercury local power. [Contract](../GDD/economy-logistics.md#infrastructure-health).
  [Domain map](../code-map/core-state-and-data.md).
- [ ] **Mercury miner/transport visuals:** preserve approved automatic/implied resource flow;
  no player road drawing or connectivity-based output gate. Miners are mining trucks/haulers,
  three per refinery including starter vehicle; assignment/reassignment affects output immediately.
  Add visual-only hauling/obstacle motion and terminology/assets, with no travel-production loss.
  [Domain map](../code-map/mercury.md).
- [ ] **Seed ships:** implement authoritative persisted launch/project completion, then replace the
  hardcoded interstellar milestone condition. [Milestone owner](../../src/app/core/systems/kardashev.service.ts).

## Desktop and current UI polish

- [ ] **Tauri settings:** finish runnable configuration/permissions, guarded native fullscreen and durable
  settings with browser fallback/clear precedence. Support VSync genuinely or disable/remove its control.
  [Settings owner](../../src/app/core/services/settings.service.ts).
- [ ] **Compact layouts:** ensure title/settings, resource/research controls and Mercury actions remain
  reachable at supported small heights and UI scales 150–200%; do not hide functional copy.
- [ ] **Overlay stacking:** move Dyson ledger out of resource-bar stacking context; fix any overlay
  blocking game controls. Broader focus work below stays deferred.

## Later accessibility pass

- [ ] Add consistent dialog focus entry/trap/restore and background isolation; preserve working pause/fork
  behavior. Complete culture Shift+Tab/disabled-choice traversal, tab keyboard/ARIA contracts, research
  focus-visible exploration and viewport-following/announced Mercury keyboard placement.
- [ ] Reconcile OS/app reduced motion in canvas; implement colorblind shapes/patterns or narrow promised
  settings, and verify rendered contrast/scaling. Preserve existing preferences throughout current work.

## Maintenance

- [ ] Reconcile architecture/instructions with actual data paths, clock/speeds, moon navigation, assets
  and desktop scaffold. Split remaining oversized logic modules, especially the root state facade;
  preserve APIs/tests and enforce the 200-line limit. Remove loader EOF whitespace on its next edit.
  [Architecture](ARCHITECTURE.md), [root facade](../../src/app/core/services/game-state.service.ts).

Historical audit evidence: [2026-10-31 audit](audits/repository-audit-2026-10-31.md); not another backlog.