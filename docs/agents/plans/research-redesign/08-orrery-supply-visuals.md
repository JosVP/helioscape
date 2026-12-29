# Plan 08 — Cargo icons and funded routine supply visuals

**Depends on:** Plan 07 for verified settler departure facts. **Exit:** real cargo is
recognizable at a glance; a route shows only funded routine cargo without changing annual
economic outcomes. 08A can ship before agreement on 08B.

## 08A — Identify existing traffic

- [Shipment model](../../../../src/app/core/models/orrery-shipment.model.ts) and
  [scheduler](../../../../src/app/core/systems/orrery-shipment-scheduler.ts): distinguish cargo
  identity from route, movement/easing and propulsion. Use the person icon on authoritative
  settler transits whether chemical or fusion; keep the opening Mercury mission distinct.
  Map delivered water to ice, including icy asteroids and processed ice; retain the Mercury
  component and Dyson panel icons. Don't rename unrelated nitrogen traffic or treat predicted
  panel visuals as a new source of funded deliveries.
- [Icon mapping](../../../../src/app/features/orrery/orrery-shipment-icons.ts) and
  [sprite/trail pool](../../../../src/app/features/orrery/orrery-shipments.ts): reuse the
  ice/component/panel assets. Author `public/assets/ai/svg/orrery/shipment-person.svg`
  (**64×64**, placeholder SVG); add `shipment-food.svg` in the same folder for 08B (**64×64**,
  placeholder SVG). Keep a generic ship for mission traffic and preserve load/disposal
  ownership of icon textures. Verify readable glyphs at current dot size. No new sound.

## 08B — Track funded intervals, not a new supply economy

- **Before activation:** approve phase anchor, funded-year window endpoints, partially funded/
  newly self-sufficient boundary cases, visual transit length/propulsion, and Components-only,
  Minerals-only and mixed-cargo icons. Proposed starting point: author a fixed game-year epoch
  (reuse 2033 only if agreed), Mars phase 0, Venus phase +1, and represent the preceding five
  processed annual settlements including the closing year. Review whether earlier paid cargo
  should display if the destination becomes self-sufficient at that boundary. True ongoing
  self-sufficiency must not create new traffic; already departed ships finish. Use one aggregate
  convoy and a truthful mixed marker, not one Food icon for every Earth load. Keep transit
  duration a separate tuning value, not a side effect of cadence or chemical windows.
- [Root annual commit](../../../../src/app/core/services/game-state/colonization-state.facade.ts)
  and [annual accounting facade](../../../../src/app/core/services/game-state/annual-mercury-accounting.facade.ts):
  feed a bounded per-route visual ledger from successfully committed `imported` tonnes by
  cargo/planet/year, not requested tonnes, forecasts, shortages or the current ledger alone
  (it rolls each year). Persist partial-window totals/last accepted boundary and any still
  traveling convoy ID, cargo and dates. Include strict save validation, reset and hydration.
  A closing window emits at most one stable route/year departure, only for eligible funded
  amounts. Prune expired records and keep state proportional to route count and transit overlap.
- [Shipment service](../../../../src/app/core/systems/orrery-shipment.service.ts) and
  [render adapter](../../../../src/app/features/orrery/orrery-render-adapter.ts): read facts
  and sample shipment position from the simulation date/interpolation, never wall time.
  Read signals once per RAF snapshot; preserve pool/density and distinguish recurring
  supply from actual settler and Mercury delivery visibility. Arrival is a visual expiry only:
  no second bill, item credit, stockpile, delayed consumption or launch rescheduling.

## Verification

- Run `npm test -- --watch=false --include='**/orrery-shipment*.spec.ts' --include='**/colonization-annual-equivalence.integration.spec.ts'`.
  Check each cargo mapping, repeated five-year departures per funded route and at least a
  full year Mars/Venus phase offset; full/partial/unfunded windows, mixed cargo, one-route
  deficit and self-sufficiency, year-boundary save/reload and multi-window catch-up. Compare
  resources, reserves and consumption with the visual path absent. Check actual flight
  departure dates remain untouched.
- Build. At 1× and accelerated speed, inspect both routes and concurrent settler/Mercury
  traffic. Pause and load mid-flight; motion and phase continue from saved chronology.
  No visual departure while paused and no duplicate at a restored boundary.
