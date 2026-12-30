# Plan 03 — Mercury Overdrive and fabrication quotes

**Depends on:** Plan 02. **Deliver independently:** 03A first. Molecular Fabrication releases
with [04B](04-colony-applied-effects.md), so its material savings and colony output work together.

**Status:** 03A and 03B implemented and verified; production build and full regression suite pass.
The 30 December approval covers every Mercury-resource payment, including protection charges;
there is no eligibility allowlist.

## 03A — Overdrive: research opens a paid upgrade

- [Research tracks](../../../../public/data/research-tracks.json) and
  [unlock rules](../../../../src/app/core/systems/tech-unlock.rules.ts): add the missing live
  `overdrive` gate using a real Dyson coverage reading of at least 20% after mission launch,
  not the 15% milestone. The study lasts 25 years. Show the real prerequisite;
  research alone changes no output. Preserve the separate 25% Dyson celebration.
- [Upgrade data](../../../../public/data/mercury-upgrades.json),
  [Mercury upgrade model](../../../../src/app/core/models/mercury-upgrades.model.ts),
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

## 03B — Molecular Fabrication: every new material payment

- **Approved basis:** apply 0.9 to each complete payment's total per Mercury resource, then ceil
  once. Include buildings, components, upgrades, transport/support/import invoices, Terminator
  modules, terraforming, Dyson panels, repairs and future protection. A 100 base + 20 protection
  charge costs 108. Keep authored base prices; never reprice accepted work or discount refunds.
- [Mercury data catalogue](../../../../src/app/core/services/data/mercury-data.catalog.ts):
  validate the JSON coefficient. Keep a single quote calculation shared by
  [placement](../../../../src/app/core/systems/mercury-placement.service.ts),
  [grid placement command](../../../../src/app/features/mercury/mercury-grid/mercury-grid-interaction.service.ts),
  [root placement](../../../../src/app/core/services/game-state/mercury-queue-state.facade.ts),
  [fabrication](../../../../src/app/core/systems/mercury-build.service.ts) and
  [logistics quotes](../../../../src/app/core/systems/logistics.service.ts).
  Route palette/preview prices and availability through it. Any grouped order uses
  its real acceptance transaction; do not individually round line items or add a second debit.
- Root confirmation uses the latest facts and rejects stale quotes without partial debit or
  queue insertion. Preserve `paidCost` on accepted work and exact eligible refunds, even if
  research or protection policy changes afterward. No repricing, retroactive discounts or
  product-wide factory/efficiency multipliers. Coordinate protected quotes with Plan 09.

### Delivered 03B

The shared Mercury payment kernel now covers construction/fabrication, upgrades, project
packages/modules, transport/founding support, routine imports, terraforming and Dyson materials.
Quotes, reservations and final debits use the same current coefficient and full resource shape;
accepted jobs retain their original paid costs and cancellation refunds. Combined protection
terms are covered by the kernel's 108-cost example; the actual new hardening system remains Plan 09.
No material eligibility or protected-pricing approval blocker remains.

## Verification

- 03A: cover just below/exactly 20% and Tier 1 after research below 25%, no free research payout,
  Tier 2 before/after saved 50%, exact debit, insufficient resources and isolation across
  buildings. Run `npm test -- --watch=false --include='**/mercury-overdrive*.spec.ts' --include='**/building-info.component.spec.ts'`.
- 03B: cover researched/unresearched quotes, positive tiny charges, grouped charges and protection
  composition, quote/debit/refund equality, stale/insufficient selection and existing paid orders.
  Run `npm test -- --watch=false --include='**/mercury-placement*.spec.ts' --include='**/mercury-queue-state.facade.spec.ts' --include='**/mercury-build.service*.spec.ts'`;
  include affected logistics and protected-quote specs. Build. Inspect real Mercury quotes
  before/after research and verify the queue keeps already-paid prices.
