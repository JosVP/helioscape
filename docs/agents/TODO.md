# Helioscape — remaining work

Single source of truth for unfinished implementation. Delete completed items; no completed archive.
Decisions/questions: [decision index](DECISIONS.md). Detail belongs in linked plans, not repeated here.
Prepared kernels are not live gameplay. Blocked items stay until integration and acceptance pass.
Priority: gameplay, correctness and usable game controls first; broad accessibility later ([policy](../../AGENTS.md#product-interaction-and-current-priorities)).

## Colonization v6 — coordinated contract and runtime activation

Start with **05A chronology**, then funded runtime integration. Plans define acceptance; all runtime
cutovers require exact saves, one-shot mutations, unit/skipped-year and hydrate/reset tests.
Read [programme/dependencies](plans/colonization-v6/README.md) and [latest source handoff](plans/colonization-v6/10-handoff.md).

- [ ] **Addendum 2 before Plan11:** execute [10-A](plans/colonization-v6/10-a-region-area-contracts.md)
  → [10-B](plans/colonization-v6/10-b-region-size-catalog.md)
  → [10-C](plans/colonization-v6/10-c-population-production-scale.md)
  → [10-D](plans/colonization-v6/10-d-region-scale-ui.md)
  → [10-E](plans/colonization-v6/10-e-reconciliation-validation.md), one fresh chat per plan.
  Preparation can proceed independently of 05A; real-map/funding activation remains blocked.
  Exact scope and next source: [planning handoff](plans/colonization-v6/10-reconciliation-handoff.md).

- [ ] **05A chronology:** date research/transport/bio/terraforming input changes; persist minimal processing
  baseline, catch up before commands/saves, then replace competing annual effects with one coordinator.
  Integrate approved 12-hidden-month clock, exact partial-month saves and monthly work completions;
  retain annual billing and process every due event at possible 20x/slow-frame catch-up.
  [Clock contract](architecture/state-and-loop.md#approved-hidden-month-clock--10-december-2026-not-implemented).
  Preserve arrival-only reconciliation and historical dates. [Plan05](plans/colonization-v6/05-mercury-allocation.md).
- [ ] **05 funding:** implement atomic imports, scarcity priorities, growth/facility costs and shared
  Mercury/Dyson capacity allocation after remaining D1–D4 approvals. Wire approved whole-unit
  payments/import prices and Mercury replenishment targets (1,000/300/100); Dyson spends only excess
  and stops below any target. Approved basic panels cost 6 commonOre/2 rareMetals per 4 trillion;
  mid/hardened cost 7/3 per 4 trillion. Annual order and future target controls remain undecided/unbuilt.
  Wire revised import rates
  (Food 100,000 / Minerals 36,000 / Components 6,000 tonnes per commonOre) and validate opening/
  progression balance against actual Mercury income before activation.
  No double spending or unpaid proposals.
  [Plan05](plans/colonization-v6/05-mercury-allocation.md).
- [ ] **01–04 exact cutover:** activate explicit focus, shared reach/reservations, population-derived tiers,
  secondary allocation, production/reserves and all-resident population totals across root, save, debug and
  UI factories. Replace strategic-leap/adjacency discounts, investment tiers and opaque output scores;
  replace Mars marine conversion only with approved survival rules. [Plan01](plans/colonization-v6/01-contracts-state.md).
- [ ] **06 transport:** replace planet queues with funded target allocations, edit/cancel/reservations,
  shared 60,000 once at first unlock plus 3,000/year Earth grants from easily editable colonization
  JSON tuning and one-shot launches/
  arrivals. Replace obsolete cadence keys; typed loading/validation and processing use one rate.
  Dispatcher and progress must share approved timing;
  retain shortfalls and explicit selections, no fusion auto-fill. [Plan06](plans/colonization-v6/06-settlers-transport.md).
- [ ] **Geography:** author approved shared-edge region boundaries, projection permissions, atmospheric
  sites/POIs and optional recommendations; sample/placeholder maps cannot authorize founding.
  Include a separate atmospheric region graph for cloud-settlement two-step founding reach,
  pending-root protection and dotted local network lines; keep planetary supply pooling unchanged.
  [Plan02](plans/colonization-v6/02-geography-reach.md).
- [ ] **07 Venus:** activate funded cloud sites/focus/actual-arrival completion and identity-preserving
  descent with atomic destination claims. Replace cloud-to-Terminator and prototype depth/path rules;
  wire ordinary surface/coastal/underwater and retained-cloud adapters. D5/D7/D10 still gate affected cases.
  [Plan07](plans/colonization-v6/07-venus-environments.md).
- [ ] **08 Terminator:** finish approved project data, delivery-driven commissioning/modules, paid bed
  reservations/retained arrivals and exact saves; reuse prepared capacity/reservation kernels. Draft route
  for approval; integrate project-kind dispatch without cloud completion. Apply approved self-containment;
  keep unapproved maintenance disabled; wire meaningful development at 600,000 actual residents,
  independent of module capacity. [Plan08](plans/colonization-v6/08-terminator-project.md).
- [ ] **09 achievements/identity:** wire prepared evaluation at stable funded annual state; atomically
  persist civilization, terraforming and per-settlement Highly Developed facts with occurrences. Apply
  approved Terminator coverage exclusion; add actual focus/terrain/biome identity and checklists.
  [Plan09](plans/colonization-v6/09-milestones-culture.md).
- [ ] **First Era:** replace prototype population/phase predicates with approved independent historical
  civilization + terraforming achievements and ≥50% Dyson; test same/cross-world cases, deficits, missing
  achievements and Earth exclusion. [Decision](plans/colonization-v6/09-decisions.md#d9--first-era-complete-progression-approved).
- [ ] **10 live integration:** supply authoritative funded quotes, annual accounting, active focus/site/
  settlement/project records and achievement history to the prepared UI; wire funded commands only
  after coordinated cutover. Finish real geography/recommendation authoring and explicit suggestion
  camera/globe annotations, plus browser visual and post-review full-suite parent validation.
  [Plan10/handoff](plans/colonization-v6/10-handoff.md).
- [ ] **11–12 globe/release:** complete globe region masks/picking/
  markers and approved topology; add late research outposts and full release regressions after owning
  contracts activate. Outposts keep researching with 100 staff after their 60-year main payoff;
  author smaller one-shot follow-up findings/times and an ongoing indicator, no repeating rewards.
  [globe](plans/colonization-v6/11-globe-rendering.md), [outposts/release](plans/colonization-v6/12-outposts-validation.md).
- [ ] **Mercury resource overview:** shared resource-bar hover shows stock and projected annual
  source/sink/net first; last processed year's actuals in extra detail, one-time purchases separate.
  Include mining, colony imports and panel materials; repeat planet import costs in planet detail.
  Wire authoritative funded annual accounting, not guessed v6 costs.

## Correctness and content

- [ ] **Permanent Mercury overdrive:** replace selectable tiers with permanent per-building priced
  acquisition (20/10 and 40/20, purchase-flow details pending) at 25%/50% coverage; integrate approved
  +25%/+50% refinery extraction and Dyson output.
  Routine upkeep/shortage auto-disable removed; no component-speed/launch-capacity bonus or
  unapproved costs/gates. [Decision](DECISIONS.md).
- [ ] **Phase-event payments:** reject unaffordable/stale responses before mutation; honor reservations
  and implement approved non-resource costs with visible blockers and one-shot payment tests.
  Mid-phase remedies deploy instantly after one material payment, not via fabrication/delivery;
  author named equipment prices replacing generic tokens. Keep fixed power until actual phase end.
  [Cost owner](../../src/app/core/systems/terraforming/terraforming-cost.service.ts).
- [ ] **Dyson completion:** align production ceiling with net borrowed-panel coverage, or implement an
  explicit shade release/replacement path; all supported paths must reach 100% and agree on ETA/milestones.
  [Producer](../../src/app/core/systems/dyson.service.ts).
- [ ] **Culture choices:** author intended non-empty effects, dispatch generic effects through
  `TechTreeService.applyEffects()` and test exactly-once application. Preserve existing tag/spin behavior.
  [Choice owner](../../src/app/core/systems/culture-event-actions.ts).
- [ ] **Culture references:** resolve missing research/fork/composer event definitions and add whole-catalog
  reference tests. [Research content](../../public/data/research-tracks.json),
  [bio content](../../public/data/bio-phases.json).

## Future simulation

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