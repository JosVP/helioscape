# Plan 03 — Mercury Overdrive and fabrication quotes

**Depends on:** Plan 02. **Deliver independently:** 03A first. 03B may be prepared separately;
agree on its protected cost basis before enabling the Mercury discount or releasing Molecular
Fabrication (also needs [04B](04-colony-applied-effects.md) and its catalogue/content gate).

## 03A — Overdrive: research opens a paid upgrade

- [Research tracks](../../../../public/data/research-tracks.json) and
  [unlock rules](../../../../src/app/core/systems/tech-unlock.rules.ts): add the missing live
  `overdrive` gate using a real Dyson coverage reading of at least 20% after mission launch,
  not the 15% milestone. Treat 25 research years as proposed tuning. Show the real prerequisite;
  research alone changes no output. Preserve the separate 25% Dyson celebration.
- [Upgrade data](../../../../public/data/mercury-upgrades.json),
  [Mercury model](../../../../src/app/core/models/mercury-data.model.ts),
  [catalogue validation](../../../../src/app/core/services/data/mercury-data.catalog.ts),
  [purchase evaluator](../../../../src/app/core/systems/mercury-overdrive-purchase.ts) and
  [root purchase facade](../../../../src/app/core/services/game-state/mercury-overdrive-state.facade.ts):
  encode no *additional* tier-one coverage milestone. Retain tier two's saved 50% milestone
  and installed tier-one prerequisite. Revalidate whole payment and eligibility against
  `completedTechs()`, `completedMilestones()`, available materials and installed per-building
  tier. Keep 20 ore/10 rare metals, then an additional 40/20; 1.25× then 1.5× total.
- [Building info](../../../../src/app/features/mercury/mercury-hud/building-info/building-info.component.ts)
  displays the same quote, conditions and installed output as the command. Do not change miner
  counts, mass-driver throughput, queue precedence, repair premiums or add global toggles.

## 03B — Molecular Fabrication: new covered orders only

- **Before activation:** approve an explicit building/component allowlist (including whether any
  grouped/special packages are included) and how its 10% discount composes with the paid
  protection premium. Recommend keeping authored undiscounted base material values available for
  protection/repair pricing, computing discounts/charges as separate terms, combining each
  resource once, then ceiling. Do not infer whether the premium itself is discounted.
- [Mercury data catalogue](../../../../src/app/core/services/data/mercury-data.catalog.ts):
  validate eligible IDs and the JSON coefficient. Keep a single quote calculation shared by
  [placement](../../../../src/app/core/systems/mercury-placement.service.ts),
  [grid placement command](../../../../src/app/features/mercury/mercury-grid/mercury-grid-interaction.service.ts),
  [root placement](../../../../src/app/core/services/game-state/mercury-queue-state.facade.ts),
  [fabrication](../../../../src/app/core/systems/mercury-build.service.ts) and
  [logistics quotes](../../../../src/app/core/systems/logistics.service.ts) where eligible.
  Route palette/preview prices and availability through it. Any allowlisted grouped order uses
  its real acceptance transaction; do not individually round line items or add a second debit.
- Root confirmation uses the latest facts and rejects stale quotes without partial debit or
  queue insertion. Preserve `paidCost` on accepted work and exact eligible refunds, even if
  research or protection policy changes afterward. No repricing, retroactive discounts or
  product-wide factory/efficiency multipliers. Coordinate protected quotes with Plan 09.

## Verification

- 03A: cover just below/exactly 20% and Tier 1 after research below 25%, no free research payout,
  Tier 2 before/after saved 50%, exact debit, insufficient resources and isolation across
  buildings. Run `npm test -- --watch=false --include='**/mercury-overdrive*.spec.ts' --include='**/building-info.component.spec.ts'`.
- 03B: cover eligible/ineligible quotes, positive tiny charges, grouped charges and protection
  composition, quote/debit/refund equality, stale/insufficient selection and existing paid orders.
  Run `npm test -- --watch=false --include='**/mercury-placement*.spec.ts' --include='**/mercury-queue-state.facade.spec.ts' --include='**/mercury-build.service*.spec.ts'`;
  include affected logistics and protected-quote specs. Build. Inspect real Mercury quotes
  before/after research and verify the queue keeps already-paid prices.
