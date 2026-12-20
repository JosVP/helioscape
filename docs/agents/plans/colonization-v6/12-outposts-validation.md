# 12 — late authored outposts and programme verification

**Owner:** developer for outposts; tester + reviewer for final checks. **Depends on:** [05](05-mercury-allocation.md), [09–11](README.md#dependencies-and-delivery). **Gate:** D9 actual late-arc unlock, funding and authored discovery timing/content. Final regression checks can proceed without outposts/Terminator.

## Implementation status — POC complete; playtest and release content remain

Plan12's implemented POC and automated cross-system checks passed on 2026-12-17. Outpost
identity checks now also protect pending founding projects, future settler flights, cloud projects
and Terminator projects from collisions. A second paid Terminator module may be ordered while the
first is in transit; pending modules still count toward the limit. No save schema changed.

Acceptance evidence:

- Mars: `colonization-mars-vertical-slice.integration.spec.ts` covers funded founding, growth,
  local production, civilization and a later import deficit.
- Venus: `venus-cloud-settlement-live.integration.spec.ts` covers paid cloud construction and
  passenger arrival; `venus-transition-live.integration.spec.ts` and
  `venus-europa-descent-live.integration.spec.ts` cover both physical paths and all three landing
  environments. `colonization-milestone-environments.spec.ts` checks the separate qualification rules.
- Terminator and transport: `mercury-build-year-terminator.integration.spec.ts`,
  `terminator-commission-state.integration.spec.ts`, `terminator-expansion-state.integration.spec.ts`
  and the live settler transport specs cover paid delivery, capacity, launch and arrival. Later paid
  propulsion repairs are tracked in Plan 13; recurring upkeep remains excluded.
- Economy and timing: `colonization-production.spec.ts`, `colonization-reserves.spec.ts`,
  `colonization-annual-equivalence.integration.spec.ts` and
  `research-outpost-findings.integration.spec.ts` check production, retained storage, yearly
  processing, saved state and one-shot findings. Outpost construction uses real Mercury delivery
  in `mercury-build-year-outpost.integration.spec.ts`.
- UI and rendering: outpost panel and marker integration tests cover the four outer worlds;
  ordinary draft, selection and renderer-cleanup tests remain in the full suite. Existing Plan07,
  Plan08 and Plan11 blind approvals are not visual test results.
- Focused identity/transport checks passed **6 files / 34 tests**. The full suite passed
  **533 files / 4,276 tests**, and `npm run build` passed. The build reports the existing 66-byte
  SCSS budget warning and the AI/POC geography notice.

An isolated browser preview showed Jupiter's locked outpost panel, its requirements and POC notice.
Commissioned outpost details, markers and findings were not visually played through. The user's
[playtest checklist](playtest-items.md) includes those remaining checks. Human-authored sites,
safety, costs, transport, findings and artwork remain release work; POC test results do not approve them.

Mars/Venus outpost records now use the approved global unlock, one upfront-funded Mercury project,
actual typed component delivery, fixed 100 residents and authored one-shot findings scheduled from
commissioning. A real Mercury integration covers fabrication, transit and commissioning with
year-by-year hydration versus coalesced catch-up. Findings commit through annual catch-up with their
authored due year and do not replay after queue removal or hydration. Selected outposts have tierless
detail, a persistent ongoing-science indicator and authored POC site notices; the orrery renders
special markers that preserve the source purpose/notice. Site catalogs and the marker glyph remain
provisional content, not human-authored release authority. Plan11's separate POC closure and blind
approvals are recorded in its handoff.

The outer-world POC extension adds Jupiter, Saturn, Uranus and Neptune catalogs with explicit
synthetic mission, safety, cost, transit, support and finding assumptions. Startup validates each
catalog against its available planet, merges its events and Mercury destination, and restricts each
delivery to that world's authored kit. Outer outposts use the existing global unlock, one upfront
Mercury-funded project, actual delivery chronology, fixed resident count, saved findings, overview
commissioning controls and tierless Orrery POIs. Real Mercury fabrication/transit/commissioning
integration now covers Jupiter, Saturn, Uranus and Neptune, including stepped hydration versus
coalesced catch-up, actual resident totals, cleared delivery queues and the commissioning-based
60-year initial finding (**1 file / 6 tests**). Annual authored findings now also pass the same
catch-up, exact-save hydration and one-shot queue-removal checks for Mars, Venus and all four outer
worlds; tests assert fixed 100-resident staffing and zero natural-growth progress through annual
catch-up (**1 file / 6 tests**). Root population aggregation checks the four outer worlds alongside
Mars/Venus and excludes non-resident allocations (**1 file / 1 test**). All four outer-world overview
panels verify their own POC notice,
transit estimate, funded-project submission and selected tierless detail with ongoing science and
scheduled findings (**1 file / 8 tests**). Root claim, typed delivery, exact hydration and replay
rejection now cover each outer-world commission (**1 file / 7 tests**). These are provisional POC
implementations, not site, safety, scientific or transport approvals. Orrery POI selection,
planet-specific catalog identity and preserved POC notice now pass for all four outer-world markers
(**1 file / 5 tests**). Outer-world root claims assert exact one-time Mercury debits, reject duplicate
funding without state mutation, and preserve typed delivery through save/reset/hydration (**1 file /
7 tests**).

The Mars vertical slice now exercises eligible founding, explicit fusion launch, funded growth across
tiers, secondary-focus activation, balanced local Agriculture/Mining/City production, civilization
before terraforming completion, exact save/reset/hydration, and a later funded expansion whose
first-year support expires before imports become unaffordable. The final annual result has unmet
imports, population still grows, and the permanent civilization achievement remains (**1 file / 1
test**, with setup/transport helpers split into sub-200-line fixtures).

## Plan11 implementation boundary

Plan12 does not implement Plan11's ordinary region masks/controller, settlement marker redesign,
suggested-start annotations, population lights or selected networks. Its UI/render bullet in Slice 3
is cross-system acceptance after those Plan11 features exist; only outpost-specific POI markers are
owned here. Read [Plan11](11-globe-rendering.md) before release validation. Do not mark Plan11
complete from Plan12 tests alone.

## Slice 1 — small isolated outpost feature

- **Ongoing science approved 2026-12-10:** outposts remain staffed at 100 and continue
  researching indefinitely after the main finding. Keep an always-active research indicator;
  it describes ongoing science, not a guarantee/countdown for another event. Preserve the main
  authored culture-event payoff 60 years after actual commissioning. Then fire smaller distinct
  authored findings at individually authored later times; exact content/delays require review,
  with no generic repeat cadence, duplicated finding or automatic resource/RP reward. Research
  continues even when the current authored follow-up roster is exhausted. One-time establishment
  investment only; no new routine supply bill or separately managed staffing. Persist each
  finding's one-shot identity/due facts for exactly-once high-speed/catch-up/save-load delivery.
  Player-selected research programmes grounded in real planetary questions are explicitly a
  future-version idea, not an approved current mechanic. This supersedes a one-result-and-stop
  lifecycle, not the approved main discovery timing or no-repeatable-generic-outpost rule.
- **Outer-world availability approved 2026-12-10:** Jupiter, Saturn, Uranus and Neptune may
  offer authored outposts after the existing global unlock, without additional generic per-world
  research gates. Each requires an explicitly safe orbital station or authored atmospheric
  platform, funded equipment and a supported actual delivery contract. No giant-planet surface
  base, specific site/discovery, guaranteed five-site roster or invented transport capability is
  approved. Final experiments, site hazards/prices and delivery support need authoring/validation.
- **Fabrication workload approved 2026-12-10:** supported / hostile / extreme price bands
  use 6 / 9 / 12 baseline work-years respectively as editable initial tuning. Use the normal
  shared Mercury fabrication queue and approved factory scaling, then actual required delivery.
  Hidden monthly completion quantization applies; queue wait/transit add to fabrication time.
  Commission only after construction and all required deliveries complete; the approved 60-year
  discovery period starts then. No instant establishment or guaranteed 6/9/12 elapsed-year ETA.
  One complete upfront-funded player order, not separate package purchases. Final equipment/
  package definitions, destination transit and site permissions remain authoring/validation work.
  These are starting balance values, not measured economy or physical engineering estimates.
- **Site limit approved 2026-11-25:** at most five unique authored sites per world; author fewer
  if there are not enough distinct worthwhile experiments. Each has its own location, purpose
  and discovery. No repeatable generic outposts or mandatory five-site roster. Fixed staffing
  means at most 500 outpost residents per world; preserve site uniqueness through save/reset.
- **Routine-support supersession approved 2026-11-25:** retain substantial one-time establishment
  prices, but include standing supply arrangements in that investment. Earth/Mercury/local
  settlements provide routine support implicitly. No recurring Food/Components stock debit,
  import bill, simulated shortage or discovery pause; no annual maintenance cost. Fixed 100
  residents count planetary population but are excluded from ordinary demand/coverage denominators.
  No ordinary output or local-production/self-sufficiency credit. Discovery occurs 60 calendar
  game years after actual commissioning, independent of later supply balances. This supersedes
  all earlier isolated paid-import and shortage-pause proposals, not upfront funding.
- **Discovery timing approved 2026-11-25:** initial 60 game years after actual commissioning
  (construction and required deliveries complete), never order placement. Author an explicit
  editable discovery delay per site; results are authored findings, not guaranteed life or
  successful confirmation of a hypothesis. No shortage-related pauses under the latest approval.
- **Cost bands approved 2026-11-25:** supported planetary outpost 120 commonOre / 180 rareMetals /
  40 polarVolatiles; hostile environment 200/300/70; extreme remote 300/450/110. These replace the
  rejected 10/5/1 and 20/10/2 proposals. One complete-project payment includes independent power,
  habitat, specialist scientific equipment and deployment, never an additional reactor bill.
  Illustrative supported breakdown: power 40/60/10, habitat/deployment 40/50/20, instruments
  40/70/10, totaling 120/180/40. Five supported projects total 600/900/200.
  Select band by authored mission hazards, not planet distance alone; site prices remain explicit
  editable JSON. Routine Food/Components imports are separate. These are initial game tuning,
  not verified engineering costs or funded-economy balance.
- **Outer-world scope:** approved pricing includes concepts for Jupiter/Saturn/Uranus/Neptune
  orbital stations or explicitly authored atmospheric platforms supporting robotic probes/instruments,
  never giant-planet surface bases. Prices do not authorize actual sites, discoveries, environmental
  safety, transport/unlock bindings or construction timing; those still need authored approval.
- **Unlock approved 2026-11-25:** require the canonical First Era Complete achievement and both
  completed research nodes `earth_fusion_ignition_theory` / `moon_closed_loop_life_support`.
  Reuse real selectors/IDs; do not require completion of the open-ended
  `understanding_the_universe` arc or invent an outpost research node. Site eligibility/funding
  still apply after global unlock.
- **Staffing approved 2026-11-25:** fixed 100 actual residents per completed outpost, no natural
  growth, focuses or tiers. Staff recruitment is implicit from Earth or existing planetary
  settlements; do not require manual settler allocation or a separate player-managed transfer.
  This supersedes the proposed explicit 100-person shared-Earth-pool allocation. Count residents
  in canonical planetary totals without double-counting any explicitly modeled transfers.
  No new recruitment/transfer simulator is authorized.
- New focused outpost model/system/reducer modules under core; planet-level outpost records, not ordinary `SettlementFocus` or tiered `SettlementState`.
- Split authored POI data by planet: stable site/region reference, display text/position, approved universe-arc unlock, approximately 100 resident population, one-time cost, Food/Components needs, discovery delay and culture ID. Around five or fewer sites/world; don't assert an exact mandatory count.
- Reuse existing research-arc completion selectors from [research/culture map](../../../code-map/research-and-culture.md); verify real IDs before enabling. No invented generic Science stat or outpost RP-production effect.
- Outposts can found outside ordinary reach; uniqueness/funding are authoritative and atomic. Resident population counts toward planet aggregate and existing population-derived Research Power, but not environment diversity/non-cloud Developed or ordinary network anchors.
- Routine supplies are implicit in the upfront investment; no recurring consumption/import accounting
  or pool debit. No ordinary production or generic Minerals economy contribution.
- Discovery due from founded/completed year plus approved delay. Use annual coordinator for gameplay timing and persisted one-shot facts/queue; no timers, random unrecorded discoveries or stale-campaign callbacks.
- Add exact reset/save/validation and typed detail/POI marker using 10/11's special-record adapters.

## Slice 2 — authored content integrity

- Check all colony region/site/POI/profile/choice/tech/component/culture references against immutable catalogs.
- Civilizations, first Highly Developed ordinary settlements, outposts and approved Terminator maintenance resolve to real culture templates and settlement-scoped occurrence IDs.
- Tourism/resource-abundance stories remain flavour only; reject authored population-loss, new trade/visitor resources or generic outpost research rewards.
- Missing art is never a feature blocker: obvious SVG placeholders at public/assets/ai/portraits/colonization/mars-outpost-discovery.svg and venus-outpost-discovery.svg, 400×300, only for approved authored events. Existing compatible art may be reused.

## Slice 3 — cross-system acceptance suite

- Consolidate focused real-state integration fixtures below 200 lines; don't add a giant all-system mock whose behaviour differs from production.
- Mars vertical slice: choose any initial eligible region/focus, allocate/confirm/launch, fund growth, cross tiers, add secondary, balance all resources, earn civilization before final terraforming, expand into deficit without losing achievement.
- Venus profiles: approved unlocks, fixed cloud sites/stats, retained cloud economy, first/later descents, underwater Agriculture/City and Developed qualification, approved mineral-bearing ordinary site, independent profile targets.
- Gated Terminator: uniqueness, complete project/deliveries, finite capacity/modules, non-catastrophic repair, disabled qualification until approval. If not approved, test capability is honestly unavailable rather than substitute 600k defaults.
- Transport: annual grant, retained editable allocation, exact window boundary, fusion explicit immediate dispatch, persisted transit targets and arrival population accounting.
- Economy: above-120% output, reserve-first deficits, full/overcapacity storage under D4, paid expansion/natural growth, Earth/Mercury source labels, no invented streams and measurable approved Mercury opportunity cost.
- Determinism: equal initial state/actions and fixed environmental/randomness inputs yield equal colony state across individual/skipped years; same/older-year hydrate/reset and paused resume replay no costs or culture facts. Exact persistence includes secondary remainders/allocations/projects.
- UI/render: ordinary founding one confirm/back form, stable drafts/disclosures, inspect unreachable geography, focus icons, continuous marker/light scaling, sparse selected links, special tierless detail and cleanup on repeated route changes.

## Final cleanup and release gates

- Remove unused strategic leap/adjacency discounts/opaque-score event IDs, obsolete capital relocation
  and Mars marine adaptation once replacement call sites/tests are complete. Cloud-to-Terminator and
  managed marine depth/protection controls are removed; keep no dead compatibility branches.
- Update smallest domain code maps for public files/APIs; retain [CODE_MAP.md](../../../CODE_MAP.md) as routing index unless domain boundaries change.
- Check every changed logic/test helper file against 200-line rule. Preserve unrelated gameplay/Tauri APIs and root input suppression.
- Run focused tests, `npm test -- --watch=false`, then `npm run build` as separate visible commands. Note baseline failures separately from new regressions; never claim a current run from old audit reports.
- Reviewer checks costs/reservations, effects/untracked dependencies, timeline revision guards, root ownership, derived-state duplication and renderer disposal.
- Visual checks only with built-in browser capabilities; if absent, explicitly state no browser verification and request manual playtest. No automated E2E/browser harness/log artifacts.
- Update resolved entries in the single [TODO tracker](../../TODO.md) according to repository policy; approvals/content that remain blocked stay explicit. Plans are not a new live TODO backlog.

## Agent final report

List completed slice, public API/schema/data changes, exact tests/build performed, approvals still required, placeholders to replace and manual playtest cases. No git commit unless asked. Do not label v6 complete while a required economy/profile branch is merely hidden or simulated for free.