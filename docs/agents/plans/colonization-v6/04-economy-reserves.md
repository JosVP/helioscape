# 04 — population-based production and reserve kernel

**Owner:** developer + tester. **Depends on:** [01](01-contracts-state.md), [03](03-population-focus.md). **Gates:** D6 Terminator production and D9 outpost content remain deferred; approved D3 secondary potential, D4 stock retention and D10 zero-star output rules are implemented.

## Latest acceptance reconciliation — 2026-12-17

Plan04's approved economy rules are active in the annual root path: ordinary/cloud production,
whole-unit resident demand, reserve retention after capacity shrink, proportional routine-import
funding, natural-growth progress and atomic Mercury debits. The root rebuilds canonical annual inputs,
rejects stale/forged results and records annual actuals. Stepped years with reset/hydration match
coalesced catch-up for the covered colony, Mercury and Dyson state. Zero-star matching output stays
zero; D6 Terminator production and D9 outpost content remain outside this plan's approved scope.

Verification: `npm test -- --no-watch` passed **529 files / 4,260 tests**; `npm run build` passed.
Build output includes the known AI/POC geography release notice and a 66-byte SCSS budget overage.
The dated implementation bullets below are historical development notes; older "prepared" or
"inactive" statements are superseded by this latest acceptance reconciliation.

## Implementation status — 2026-11-22

- **Approval delta — 2026-11-24:** D4 retention after capacity shrink is approved. The prepared interval
  kernel now retains excess stock, consumes it for deficits/costs, and stores no new surplus until
  capacity headroom opens. Live annual settlement remains inactive. Whole-unit cost decisions still
  require runtime integration.
- **Independent preparation complete:** strict production/consumption/interval/current-query contracts,
	assigned-role production, identical ordinary/cloud consumption, isolated supplied-rate outpost imports,
	reserve settlement and stateless `ColonizationEconomyService.getPlanetEconomy()` over caller facts.
- Current snapshot quantizes annual colony demand up once per resource after planet-wide aggregation;
  reserve capacity floors the configured ratio of that whole-unit need. Live annual settlement uses a
  separate root-owned input/result path; the prepared readonly snapshot itself remains non-mutating.
- Ordinary production reuses Plan03 tier/allocation. Secondary output is capped once against regional
	potential; zero Minerals and zero Fertility produce zero. Existing cloud production uses approved
	fixed 3/3/0 traits and authored population tiers; cloud creation/funding remains separately gated.
- Interval inputs retain pre-arrival facts. Explicit total costs are end-of-interval obligations after running
	demand and before surplus storage; no annual debit precision/priority or multi-year funding equivalence
	implied. Over-capacity interval stock follows D4 retention; readonly display preserves supplied stock without settling.
- Coverage remains uncapped and null for no demand. Numeric helpers preserve recoverable extreme products
	and reject complete operand absorption/positive-to-zero range loss, rather than granting free tiny costs.
	Inputs untouched, returned nested views frozen; independently detectable rejections precede pending gates.
- **Funded annual runtime continuation — 2026-12-15:** yearly production, resident demand, reserve
  settlement, funded routine imports and natural-growth proposals now run through the annual owner and
  atomic root commit. Root integration verifies colony imports debit Mercury before Dyson claims and
  repeated stale or hydrated processed-year claims cannot debit twice. Three processed years across
  reset/hydration retain import-before-Dyson claim order. Real Mercury production and Dyson output now
  also match across stepped, coalesced and reset/hydrated annual processing. Full v6 tier/event and
  exact-state acceptance remain open under Plans01/03/05; this does not enable cloud creation/funding,
  descent or remove the remaining Plan03 gates.
- **Cloud output continuation — 2026-12-15:** annual funding and the read-only economy snapshot now
  share a cloud production kernel. Existing aloft settlements use fixed Fertility/Habitability 3,
  Minerals 0, the authored population tier modifier, and fractional production carry; Agriculture
  and City roles are covered. This does not activate cloud creation, funding or descent.
- **Outpost support — 2026-12-16:** live economy queries explicitly use zero recurring outpost
  imports under Plan12's superseding included-support decision. Outpost residents remain excluded
  from ordinary demand and production; commissioning remains gated.
- **Legacy economy cleanup — 2026-12-15:** removed Local Industry/Self-Sufficiency scores, discounts,
  milestone events, obsolete output module and unused region modifiers from human and AI/POC region
  data. Annual actuals now replace the old output panel. Focused legacy validation: **6 files / 24 tests**;
  edited region JSON parses and has no remaining `economyModifiers`.
  Remaining activation gates are tracked in [TODO](../../TODO.md).
- **Verification:** 22 focused suites / 353 tests; full 307 suites / 2,560 tests; production build passed;
	editor diagnostics and scoped source hygiene clean. All 43 new files <=200 lines; browser checks unavailable.
- Durable file/API/schema/gate/next-plan record: [04-handoff.md](04-handoff.md).

## Goal

Replace the opaque score with explicit annual Food/Minerals/Components consumption, production, net balance, coverage and actual reserve stock. This is one planetary pool, not new manual inventories/logistics.

**Prepared Addendum 2 reconciliation:** [10-C](10-c-population-production-scale.md) reconciles the
historical supplied-potential seam with approved D3 derived potential using area-scaled capacity for
positive stars and fixed sealed capacity for zero stars. Size is not a direct per-resident output bonus
or new cost multiplier. This remains separate from the historical Plan04 implementation;
[10-E](10-e-reconciliation-validation.md) validates prepared economy/tier/achievement/UI parity before
Plan11 preparation, not live activation.

## File-level changes

- Replace [colonization-output.ts](../../../../src/app/core/systems/colonization/colonization-output.ts) with focused pure modules: colonization-production.ts, colonization-consumption.ts, colonization-reserves.ts and colonization-economy-snapshot.ts under the existing colonization system directory.
- Expose `getPlanetEconomy()` through a focused readonly `ColonizationEconomyService` or the existing thin facade. Service holds computed read models only; no private writable reserve copy or independent year effect.
- Remove old Industry/Self-Sufficiency scores, discounts and threshold events from [shared tuning](../../../../public/data/colonization/shared.json), [output model](../../../../src/app/core/models/colonization-config.model.ts) and [transition collector](../../../../src/app/core/systems/colonization/colonization-simulation-transitions.ts). Do not translate the old score into new coverage.
- Read shared resource tuning from the split JSON created in 01: annual need 0.4/1/0.1 tonnes per ordinary resident; base matching-role output 1.2/3/0.3 at 3 stars/Developed; star multipliers 0.4/0.7/1/1.3/1.6. Zero Minerals produces zero, not the one-star factor.
- D10 approves zero matching-star role output. Never clamp zero to one star, leave the multiplier
  undefined, or forbid founding in a poor region to avoid this case. Zero-star output and
  zero-Habitability tier behaviour are separate tests.
- Agriculture produces Food; Mining Minerals; City Components. Multiply **assigned role population**, base rate, matching stars and tier modifier. No automatic regional focus selection or output from every resource for every settlement.
- Secondary assigned population goes through D3's approved regional-potential cap once. Do not multiply by 0.5 again. Keep cap formula in one replaceable pure function with dimensional tests.
- Cloud effective traits are Fertility/Habitability 3, Minerals 0, independent of surface projection. Underwater uses ordinary region traits with zero Minerals. Terminator production is deferred until its D6 section/population rules are approved.
- Ordinary/cloud/Terminator residents share one pool once those records are enabled. Outposts are excluded from ordinary consumption and production; return their isolated Food/Components imports separately.

## Reserve and cost accounting contract

- `annualNet = production − consumption`; reserve capacity = 1.2 × current annual consumption. Annual production/coverage have **no 120% ceiling**.
- `settleResourceInterval()` accepts starting stock, annual production/need, elapsed interval and explicitly approved additional costs. Return ending stock, net balance, uncovered imports and excess output wasted. It never pays Mercury itself.
- Reserve starts empty unless explicitly authored. Positive surplus fills available space; deficit draws stock first. Capacity growth does not create supply; capacity shrink retains existing stock and blocks new storage until headroom returns.
- Separate interval accounting from current display snapshot: ending current coverage may change after new arrivals, but annual production for the preceding interval must not count those residents retroactively.
- One-use local-supply budget prevents expansion consuming the same surplus already added to reserves. Command quote is advisory; 05 recomputes available supply/cost at atomic commit.
- Suggested zero-demand display contract: coverage `null`/“No demand”, no NaN/Infinity in state. Milestone needs actual unlocked positive population; no empty-planet victory. Keep any threshold floating tolerance resource-scaled and documented, not displayed rounding.
- The 2026-11-24 whole-unit decision supersedes fractional gameplay stock/payment permission.
  Decimal rate coefficients may be calculated before approved shared quantization; player-facing
  quantities and spendable balances/quotes/reservations/debits must be whole units. Approved cost
  rounding aggregates each resource within one payment, then rounds up once; no positive free costs.
  Payment batching/non-cost rounding remain open. Do not round each resident/tonne independently
  or hide fractional debits.
  Existing prepared fractional kernels need coordinated integration, not display-only rounding.

## Tests / acceptance

- Replace obsolete [output tests](../../../../src/app/core/systems/colonization/colonization-output.spec.ts) with production/consumption/reserve tests; retain regression coverage for region/path lookup.
- Even three-focus population split at 3 stars/Developed yields exactly 100% each resource before expansion; Pioneer modifiers underperform, stronger stars/tiers can exceed 120%.
- Population doubling changes consumption and role output; no City means zero component production; zero Minerals means zero mineral output.
- Zero-Fertility/positive-Habitability Agriculture uses the approved D10 rule without NaN/one-star fallback or an invented eligibility restriction; subsequent improved forecast changes output through the same resolver.
- Deficit: empty/partial/full reserves, exact stock, reserve-first then imports. Surplus: capacity edge, overfill waste, stock not a production cap. D4 shrink retains stock, consumes it before imports, and stores no new surplus until headroom opens.
- Shared Venus pool has no cloud import penalty; outposts always isolated and cannot improve ordinary coverage.
- Secondary cap uses region potential and assigned population once; activation/thirds are not output multipliers.
- Current snapshot remains derived, does not mutate reserves, and never serializes Infinity/NaN. Year-step equivalence with costs is tested in 05, not inferred from a net ×elapsed shortcut.
- Run focused/full tests and build. Update smallest state/data maps.

## Handoff / scope guard

Return typed snapshots and pure settlement/import result contracts to 05/09/10. **Do not activate unpaid automatic imports**, subtract demand from readonly Mercury selectors, create manual reserve controls, or postpone these decided resource mechanics as “optional polish”. Only unresolved reconciliation/cap branches are gated.