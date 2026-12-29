# Open-question handover — Helioscape

Updated: 16 December 2026, after annual-equivalence and renderer-acceptance follow-up.

**29 December 2026 research follow-up:** current research/dispatch design and the next planning chat
are routed through [planning handoff](../Research/planning-handoff.md). That record supersedes
conflicting research/dispatch wording from this older interview; it does not activate future projects.

## Interview status

**No remaining ready-to-ask gameplay questions from the original queue.** Remaining work requires technical investigation, measured balance or concrete authored proposals. Do not invent numerical approvals, reopen settled decisions or implement without user direction.

[DECISIONS.md](DECISIONS.md) indexes approvals; owning specifications retain exact contracts. [TODO.md](TODO.md) alone owns unfinished implementation. Read [AGENTS.md](../../AGENTS.md), [CODE_MAP.md](../CODE_MAP.md), the relevant decision category and owning source before resuming. Ask one clickable question at a time only when investigation exposes a genuine player choice; explain context and recommendation first. Latest dated approvals override stale historical proposals. Do not edit attachment snapshots. Plans01–05 and the funded Plan06–08 paths are active; Plan10 live integration and Plan11 POC are complete. Remaining Plan11 visual and device checks were blind-approved for POC closure, not verified; see the [playtest checklist](plans/colonization-v6/playtest-items.md). Human-authored geography, final Terminator route approval and technical compatibility follow-up remain separate release work.

## Approved in this interview — do not ask again

- **Protective research:** the [29 December catalogue](../Research/research-tree-and-gameplay-proposal.md#b-mercury-engineering)
	now owns two parallel hardening projects and the downstream either-project shielding gate.
	Pressure/corrosion, charged-particle protection and heat rejection remain distinct; full prestige
	projects still require separate scope and implementation approval.
- **Resident timing:** closing-boundary births/arrivals update population/forecasts immediately; ordinary output/demand starts next year. Preserve actual arrival dates during catch-up; no birth fee/affordability gate or monthly resident proration. [Plan05](plans/colonization-v6/05-mercury-allocation.md#resident-accounting-boundary--approved-10-december-2026).
- **Normal orders:** new orders append; waiting jobs may be reordered, active work cannot be preempted. Cancel wholly unstarted orders for exact originally paid materials and release placement/power claims. Multi-package orders cancel as a whole before any package starts. Maintenance orders retain their separate no-cancellation contract. [Plan05](plans/colonization-v6/05-mercury-allocation.md#normal-queue-priority--approved-10-december-2026).
- **Clock:** 12 hidden months/year; monthly construction/repair/upgrade completion, next normal job starts at completion. Save month/work/partial-month position. Rendering RAF does not own simulation; possible 20x/slow frames must never skip research/build/repair/events or required decisions. Annual payments/grants remain annual. Three seconds/year and a 20x control are possibilities, not approved replacement tuning/UI. [Clock owner](architecture/state-and-loop.md#approved-hidden-month-clock--10-december-2026-full-contract-incomplete).
- **Settlers:** chemical → fusion only; no intermediate skyhook/cycler/ion/laser-sail modifiers.
	Chemical 4/3-year travel, fusion 1-year travel and chemical alignment windows remain settled.
	[29 December dispatch](../Research/additional-changes.md#fusion-settler-departures) replaces the
	separate fusion-launch click with confirmed ready-target and automatic ready-cloud departure.
- **Mid-phase event remedies:** instant fabrication/deployment after one full atomic material payment; immediate authored response effect, not instant phase completion. No queue/work packages/delivery/second bill. Fixed acceptance-time power releases at actual phase end. Supersedes delivery for remedies only; major infrastructure remains timed. [Owner](plans/colonization-v6/README.md#gate-ownership).
- **Venus entry:** direct underwater founding or cloud descent through Marine Habitats, completed selected branch stabilization and an authored safe underwater site with local water. No blanket 20% ocean threshold or star minimum. Fixed surface/coastal entry is spun Europa-impact only after stabilization, with Descent research and a safe site. Unspun fixed ordinary land/coastal sites unavailable for now; D5 unchanged. Inhabited land/coastal sites do not flood, underwater sites stay submerged; regional traits may change. No forced relocation/focus conversion/adaptation system. [Plan07](plans/colonization-v6/07-venus-environments.md#slice-2--ordinary-venus-founding-and-descent).
- **Cloud root:** if none remain aloft, first founding may use any otherwise eligible site, one pending root at a time. Otherwise current-aloft two-step reach applies. Gaps do not remove settlements or restrict planetary supplies. [Plan07](plans/colonization-v6/07-venus-environments.md#slice-1--cloud-founding-and-economy).
- **Outposts:** supported/hostile/extreme workloads 6/9/12 baseline work-years, editable initial tuning; shared fabrication/monthly completion/actual delivery then commissioning. All four giant planets may offer safe authored orbital/atmospheric sites after the existing global unlock, no generic per-world research gates. Specific sites are not approved. Research continues with 100 staff and an always-active indicator: main culture-event payoff at 60 years after commissioning, then smaller distinct authored findings at individually authored times. No generic repeat reward/cost loop. Research continues when authored content runs out; selectable programmes stay future. [Plan12](plans/colonization-v6/12-outposts-validation.md#slice-1--small-isolated-outpost-feature).
- **Mercury logistics/miners:** automatic/implied flow, no player roads/output-connectivity gate. Miners are mining trucks/haulers with an RTS harvester feel, not walking crew. Three per refinery including starter vehicle; preserve current prices/output scaling. Assignment/reassignment affects production immediately; hauling is visual-only and included in rates. No driver/travel-loss mechanic. [Mercury owner](../GDD/mercury-additions.md).
- **Local Mercury power:** early solar-powered RTS expansion, no starting Dyson/fusion supply. Block consumers exceeding operational capacity; paid waiting consumers reserve demand, generation counts only when commissioned. Show available/used/pending power, preferably a vertical sidebar bar. Deficits pause non-mining consumers/factories/powered launches, preserving work/backlogs. Generation, protected mining and independent repairs continue; automatically resume when operational supply covers the operational base. Rare mining shortfall keeps output fully protected as an explicit simple recovery abstraction, not extra generation or throttling. A paid commissioned Mercury receiver plus generating swarm supplies actual available Dyson power: no infinite amount, mass-driver electricity, recurring receiver bill or cable management. [Power owner](../GDD/mercury-additions.md#local-mercury-power--approved-10-december-2026-not-implemented).

Earlier CME damage/repair/protection/pricing/concurrency and colonization economy/population/capacity/progression guardrails remain settled. Read their [decision categories](DECISIONS.md), not stale prose. No age wear, population loss, debt, recurring Mercury upkeep or save migrations.

## Remaining technical investigation and measured validation

- **Annual chronology (old topic 11):** dated producers, synchronous command/save catch-up, monthly work and annual output/demand/reserves/imports/payments/panels. Resident timing, first-year founding/settler support offset, existing-resident priority, annual claim order, target-bearing transport and paid progress are active. Annual funding and the expanded four-resident-kind scenario have stepped/catch-up/hydrate coverage; broader 01–04 cross-product acceptance remains open in [TODO](TODO.md).
- **Balance (old topics 12/23):** measure growth/secondary-output-cap drift and founding/import/panel/fabrication pacing with the 60k opening. Retain Mars 10m / spun Venus 10m / unspun Venus 7m unless evidence motivates explicit approval. No auto-focus balancing or unlimited post-achievement supply.
- **Clock:** exact partial-month saves, speed/throughput boundaries, monthly completion, 20x/slow-frame catch-up and mandatory pauses. Preserve fractional orbital-alignment dates; monthly work quantization does not authorize rounded windows/duplicate events or offline progression.
- **CME:** panel cost/count scale, whole-panel cap rounding, temporary rollout accounting,
  damage-time overdrive liability, paid shielding and save/catch-up. Map the two first-damage
  hardening projects to the single research slot; individual durations remain to balance. Repair
  all respects one active order/system and partial completion. No separate miner-vehicle damage.
- **Mercury power:** starter commissioning, claims/admission, damaged generation/receiver accounting and recovery without duplicated output or paused-factory repair dependency. Keep rare mining shortfall small and deliberately exempt.
- **Orbital math:** verify visual-period 1.5 multiplier in alignment anchors; retain roughly 53 Mars / 40 Venus recurrence and independent 4/3-year chemical travel.
- **Resource overview:** authoritative projected/last-year sources/sinks/net; separate one-time purchases, forecast needs and actual payments. Never invent live v6 expenses.
- **Desktop:** establish available Tauri persistence/fullscreen/window/VSync support before asking platform preferences. No invented controls or external routine browser audit harnesses.

## Remaining authoring/review — bring concrete proposals

- Final Mars/Venus boundaries, adjacency, current/future characteristics and safe inhabited sites. About 50 regions is a target, not quota. Local safety is not proved by planetary averages.
- Atmospheric graph/sites/names and useful starting-region recommendations.
- Fixed Terminator route/twilight/safety; Cooling alone does not prove route safety. Bind settled availability to real IDs and draft module packaging only if useful. No arbitrary prerequisites, package purchases or changed approved costs/work/capacity.
- Outpost sites/experiments/main discoveries/follow-ups and individual later timing, at most five/world; hazard-based price bands, actual packages and supported delivery. No giant-planet surface bases.
- Named equipment/material prices replacing generic mid-phase remedy tokens; no work/delivery for instant remedies. Major infrastructure retains its contracts.
- Mercury receiver price/work/ID, readable sidebar power and mining-truck presentation/terminology.
- Protective-research narrative links with scientific caveats; prestige content stays deferred.

## Explicit deferrals — do not resume without user direction

- **Unspun Venus local Minerals (D5):** no land Mining or imports-as-local-production shortcut.
- **Science probes:** no distinct current purpose, optional missions, work bonus or new gate.
- **Terminator recurring maintenance:** no new periodic bill or extra failure system. Preserve
	the already implemented propulsion failure, paid repair and robust retrofit; do not reopen them.
- Full Statite Resort, seed ships/interstellar scope and selectable outpost programmes are not activated by this interview.

## Durable handover

Documentation changed: this handover, [decision index](DECISIONS.md), [TODO](TODO.md), [architecture](ARCHITECTURE.md), [programme](plans/colonization-v6/README.md), [Plan05](plans/colonization-v6/05-mercury-allocation.md), [Plan06](plans/colonization-v6/06-settlers-transport.md), [Plan07](plans/colonization-v6/07-venus-environments.md), [Plan12](plans/colonization-v6/12-outposts-validation.md), [colonization GDD](../GDD/Helioscape%20-%20Colonization%20GDD%20-%20Version%206.md), [Mercury GDD](../GDD/mercury-additions.md) and [research GDD](../GDD/research-hub-gdd.md).

Recent Plan01/03 work removed the unsupported `DevelopmentCommitment` model and save-shape branch, kept direct local development fail-closed, and routed the allocation regression through funded transport arrivals. Dyson annual funding and preview now account for borrowed Venus panels while reporting net coverage and output. Exact current save schema changed directly; no migration or compatibility path was added. Most recent full validation before the mask-test follow-up: **522 files / 4,183 tests passed**; production build passed with the expected POC-geography warning and settlement-detail SCSS budget warning. Latest focused mask validation: **1 file / 9 tests passed**. Isolated browser review confirmed selected-region guidance, but settlement lights and cloud markers were not exercised. Historical Node 26 worker/localStorage issue remains unverified; earlier test counts below are historical. Preserve staged/unstaged work; no commit created. Concrete content/route approval gates remain.

**Next:** continue the incomplete colonization-v6 slices tracked in [TODO.md](TODO.md). Keep approved contracts authoritative; ask only when a required authored value or unresolved gameplay choice blocks a slice.

Suggested next-chat prompt:

> Read docs/agents/OPEN-QUESTIONS.md and relevant DECISIONS.md categories. Investigate approved hidden-month time, local Mercury power and annual chronology against current source. Propose the smallest technical design; do not implement or reopen settled/deferred gameplay. Ask one clickable question only if investigation exposes a genuine unresolved player choice.
