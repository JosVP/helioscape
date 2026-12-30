# Plan 09 — Shared CME schedule, timed maintenance and hardening

**Depends on:** Plan 02's typed gates and Plan 03A's paid Overdrive semantics. Coordinate
new protected quotes with Plan 03B. These are separately testable milestones, not separate
gameplay releases: do not expose new damage before a player can see and repair it. Use the
latest [infrastructure health contract](../../../GDD/economy-logistics.md#infrastructure-health),
not the superseded instant-work or single-research passages.

## 09A — Schedule and consequences

- Propose `public/data/cme-tuning.json` plus a focused typed model/catalogue loader for the
  approved bounds and maintenance rates. Root state needs next due year, reproducible strike
  state, first damaging event/history identity, per-building loss and unrounded repair
  liability, disabled panel counts and protected scope. Persist schedule/damage and later
  maintenance fields via [state model](../../../../src/app/core/models/game-state.model.ts),
  [state base](../../../../src/app/core/services/game-state/game-state-base.ts) and
  [save schema](../../../../src/app/core/services/save-schema.ts) with exact validation.
- [DysonService](../../../../src/app/core/systems/dyson.service.ts) and
  [annual funding](../../../../src/app/core/services/game-state/dyson-annual-funding.reducer.ts):
  anchor the first 120–200-year gap to the first actual funded panel launch, not projected
  output, backlog or menu entry. Add one coordinator-owned strike processor independent of
  paused production; choose and test its order against monthly maintenance, annual production
  and milestones. Recommend resolving before annual Mercury/Dyson output after monthly
  completions, then measuring the year's output from that state. Remove legacy annual
  basic-tier destruction and immunity in the same live cutover. Never double roll on load.
- Add pure damage reducers and a root transaction shared by both domains. Tune from the
  approved contract: eligible Mercury buildings independently get a 50% hit chance, 3–6
  percentage points per hit, capped at 20% loss. Bind the 1×/1.25×/1.5× Overdrive repair
  premium to newly incurred liability at impact. Disable (never destroy) 3.5% of operating
  unprotected Dyson panels, capped against the 20% constructed-unprotected allowance.
  Don't touch protected/covered work, already-disabled panels or essential planetary
  equipment. Latch research availability only on a strike causing actual damage.
- Update [Mercury output selectors](../../../../src/app/core/services/game-state/mercury-state.selectors.ts)
  and [Dyson allocation](../../../../src/app/core/services/game-state/dyson-state.selectors.ts):
  distinguish constructed count, paid backlog, effective output and disabled stock. Check
  existing mining, factory and launch-capacity consumers, Dyson power/coverage/allocation and
  milestone semantics. Do not introduce local Mercury power admission or invent failures for
  planetary protection. Confirm policy for damage's effect on coverage/allocated panels
  and rounding/cap membership during retrofit before activating; acquired milestones must
  not silently be revoked.

## 09B — One funded order per system, worked by the clock

- Add a focused maintenance quote model/evaluator, root facade/reducer and coordinator
  month processor. Jobs snapshot covered equipment, liability, paid scope, target and
  fractional work. Independent capacities: three Mercury building jobs, one Dyson work
  slot, one active order each, no paid waiting queue and no cancellation after funding.
  Confirm when a just-completed job releases a slot at a shared boundary. Reuse existing
  month work math where applicable without occupying normal fabrication or construction.
- Prepare Repair Mercury, Repair Dyson and agreed Repair all behavior; show charges, scope,
  time and blockers before payment. Use the agreed base-value repair, protection and
  efficiency formulas, not the existing flat tier prices. Add separate paid Protect
  Mercury/Dyson actions with their own completed tech gates; protection includes existing
  repairs, both charges and the longer workload, not two passes. Aggregate then ceil per payment; commit only if
  all quoted steps are valid/affordable. Preserve full cost paid even if later stocks fall.
- Apply Mercury benefits per completed building and Dyson benefits per completed whole
  panel; keep fractional work, temporary efficiency rollout cohorts and permanent
  protection distinct. Shield only equipment covered by funded work until completion.
  Snapshot already-paid unfinished equipment into the upgrade quote, keep its original
  price, and change future paid orders to the new target immediately on acceptance.
  Efficiency is timed, never CME protection or repair. Keep Dyson forecast, funding and
  quote on the same constructed-panel price/count scale, with backlog and new production
  tested separately; no duplicate protection payment.
- **Before connected activation:** confirm count/price basis at live panel scale, whole-panel
  rounding, repair-all behavior when either system is busy, same-date order, and interaction
  with Molecular Fabrication's approved universal 10% payment discount. Include repair and
  protection in the combined per-resource total before one final ceiling; no allowlist.

## 09C — Player controls and the two research payoffs

- [Research tracks](../../../../public/data/research-tracks.json) and
  [unlock evaluator](../../../../src/app/core/systems/tech-unlock.rules.ts): add Mercury
  Industrial Hardening and Dyson Panel Hardening after the first actual damaging CME,
  each with its own **approved duration still required**. No mutual prerequisite; never
  copy the old single 20-year duration to both. Completion only enables the matching
  paid action. Plan 10 owns playable Active Radiation Shielding; Plan 02 covers its gate.
- Reuse the [Dyson HUD](../../../../src/app/features/hud/dyson-coverage/) and Mercury
  navigation to open one combined damage/repair view. First damage opens it without
  pausing; later actionable notifications reopen it. Keep separate red/exclamation state
  until each system is repaired, even after reading. Show incremental restoration, protected
  status and missing materials accurately. Reuse the CME cue; no new art needed
  for mechanics. If new node icons are needed, use **64×64** placeholder SVGs at
  `public/assets/ai/svg/tech-tree/mercury_industrial_hardening.svg` and
  `public/assets/ai/svg/tech-tree/dyson_panel_hardening.svg`.

## Verification

- Add focused `cme-simulation*.spec.ts` and `infrastructure-maintenance*.spec.ts` beside
  their owners. Cover first funded launch anchor, persisted repeatable schedule, production
  pause, clamps and exclusions, actual-damage gate, quote/debit equality and premium at hit,
  shielded pending work, concurrent capacities, progressive benefits and paid cutover.
- Run `npm test -- --watch=false --include='**/cme-simulation*.spec.ts' --include='**/infrastructure-maintenance*.spec.ts' --include='**/dyson*.spec.ts' --include='**/simulation-year-order.spec.ts'`;
  include save, Mercury production, and timeline equivalence specs. Compare stepped vs
  coalesced and hydrated at a strike/work boundary. Build and playtest impact, non-pausing
  modal, affordable/blocked orders, repair during ordinary production and separate
  hardening then paid protection. No age wear, recurring upkeep or planet failure.
