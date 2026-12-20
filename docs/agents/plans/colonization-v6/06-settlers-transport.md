# 06 — yearly settlers, editable target allocations and launch windows

**Owner:** developer + tester. **Depends on:** [02](02-geography-reach.md), [03](03-population-focus.md), [05](05-mercury-allocation.md). **Gate:** approved D2 funding/reservation timing and transport tuning.

## Implementation status — 2026-12-17

- **Funded runtime cutover complete — 2026-12-15:** shared-pool allocations reserve editable target
  quotes without debiting stock; explicit edits/cancellation preserve people and reservations.
  Annual chemical windows and explicit fusion launches debit once into saved, target-bearing flights.
  Arrivals update the saved destination, create support receipts and emit one-shot notifications at
  actual fractional arrival dates. Target-selection UI and current-catalog save checks are active.
  Unfunded direct founding/development and cloud-project mutation paths fail closed; player founding
  uses funded target-bearing transport. Focused verification: **10 files / 82 tests passed**;
  production build passed. Full suite has one unrelated Terraforming weighted-event failure.
- **Ordinary founding API alignment — 2026-12-16:** `ColonizationService.startFounding()` now reserves
  the same funded ordinary-target allocation and first-year support quote as the transport path.
  Mercury is reserved on Earth and debited only at explicit launch; arrival creates the ordinary
  settlement and its founding support receipt. Focused live transport integration covers denial,
  launch and arrival.
- Plan06 transport acceptance is complete. Cloud passenger transport is active under Plan07, and
  commissioned Terminator-city transport is active under Plan08. Annual funding and
  skipped-year/hydration/reset acceptance are covered by the owning Plans01/05/07/08.

## Earlier implementation notes — superseded

The dated notes below describe intermediate preparation stages before the funded runtime cutover.

- **Safety hold — 2026-12-14:** the unfunded numeric queue no longer dispatches on chemical windows
  or fusion unlock. People stay queued until edited/cancelled; existing persisted flights still
  reconcile into the legacy planetary pool. Orrery shows persisted flights even before founding.
  No funded target-bearing transport is active; see [handoff](06-handoff.md).
- **State/save contract cutover — 2026-12-14:** shared pool now persists typed funded target allocations;
  flights persist allocation identity, target, paid cost and propulsion facts. Exact save validation
  and current catalog ownership checks cover both. Runtime dispatch/arrival and legacy callers remain
  blocked for parent integration; this slice does not activate transport.
- **Shared Earth pool continuation — 2026-12-14:** the authored 60,000-person starting grant is
  issued once at the first Mars/Venus unlock, and the shared 3,000/year grant is applied by the annual
  coordinator. The other planet's later unlock does not reset or duplicate the grant. This covers
  pool accrual only; current planet queues still lack funded target identity, editable reservations,
  paid dispatch and target-bearing arrivals.
- **Runtime schedule continuation — 2026-12-14:** chemical dispatch and countdown now consume
	analytical window-close events derived from the same inner-orbit definitions as the orrery; persisted launch
	and arrival years retain fractional dates. Removed the obsolete fixed 80/60-year route cadence
	keys. Fusion departures use the current processing year during catch-up, not an earlier event
	boundary. This still dispatches the existing per-planet shared-pool allocations without target
	identity or funding; paid target allocations, editable reservations, and one-shot arrivals remain
	unimplemented.
- **Verification:** 5 focused files / 34 tests passed across transit timing, simulation, and orrery
	scheduling; full suite **443 files / 3,777 tests** and production build passed. Build
	retains the expected warning that AI/POC geography must be replaced before release.
- **Independent preparation complete, live slices not activated:** strict full target/draft/hypothetical
	flight contracts, current target/owned-claim readiness and disjoint safe-integer population accounting.
	Exact own reservation is excluded only after ownership proof; no claim release/edit/cancellation policy added.
- Prepared annual-availability proposals use an explicitly supplied rate and (afterYear, throughYear]
  interval; they do not infer unlock history or supply a 2,000/year default. The separate shared
  60,000/3,000 grant accrual is live, as noted above.
- Shared prepared periodic/analytical schedule powers pure status and compressed event ranges/random access.
	Alignment versus closing is explicit; existing orbit helper reused, fractional dates preserved. Combined
	source phase and horizon precision guards reject unsupported events, without widening physical tolerance.
- Explicit fusion commit/travel proposals retain supplied positive duration; no auto-allocation or dispatch
	from fusion unlock, no instantaneous-arrival default. Prepared records are unfunded, not future paid saves.
- **Dependencies still missing:** 05 funding/reservation integration and full Plan06 state cutover.
  Current per-planet queues remain; transit now shares orbital schedule data with the orrery, but
  target identity, paid dispatch, save adapters, panel/notifications and live feedback remain open.
  Work stays in [TODO](../../TODO.md).
- **Verification:** 15 focused suites / 121 tests; full 329 suites / 2,727 tests; production build passed;
	diagnostics/scoped whitespace clean. All 32 new files <=200 lines. Browser checks unavailable.
- Durable file/API/schema/gate/next-plan record: [06-handoff.md](06-handoff.md).

## Goal

Player chooses target allocations; current allocations ship automatically when a window closes. Fusion commits dispatch immediately without a launch-window wait. No permanent HUD timer or manual cargo management.

**Annual pool scope approved:** one shared Earth settler pool, allocated explicitly between eligible
Mars/Venus destinations. **Latest starting-grant approval supersedes preservation of old grants:**
replace 420,000 Mars / 200,000 Venus with **60,000 shared starting settlers**, granted once at the
first Mars/Venus colonization unlock. Unlocking the other planet adds no starting grant and no
additional annual allowance. Approved annual rate: **3,000
settlers per game year shared**. First annual grant is due one full game year after the first
Mars/Venus colonization unlock, then annually; no pre-unlock accumulation. A later planet unlock
neither restarts the shared clock nor creates a duplicate grant. Shared accrual is active from
`public/data/colonization/shared.json`; target allocations, dispatch and arrivals are active under
the funded Plan06 cutover.
Keep the shared starting amount and annual rate editable in JSON; obsolete planet-specific grant
fields have been removed.
**Founding minimum approved:** retain 10,000 residents for ordinary founding, from shared JSON
tuning. Funding, location/reach and special-project requirements remain independent; a 60,000
opening pool is a population budget, not permission for six free or automatically founded settlements.
**Allocation steps approved:** retain 10,000-person steps. At 3,000/year, a full current Venus
window cycle adds approximately 120,000 shared settlers and Mars approximately 160,000 before
other allocations. Exact grants occur annually, not continuously. Preserve unallocated remainders;
never round grants or stock to step size. Retain the same steps after fusion removes window waits.
Unused annual settlers accumulate on Earth indefinitely, without cap or expiry. The availability
pool is not a settlement and has no simulated births or upkeep; funding/window waits never discard
people. Whole-person safe-integer accounting and explicit reservation rules still apply.
The active rate is `settlersPerYear` in the colonization shared JSON balancing configuration
(`public/data/colonization/shared.json`); typed loading, validation and annual processing use this
single value. No conflicting cadence keys or hardcoded active rates remain. Other tuning stays in
focused colonization JSON files such as `economy.json`, with their responsibilities documented.

## Slice 1 — authoritative allocation model

- Replace planet-only `earthSettlerQueue` semantics with typed target allocations in [state models](../../../../src/app/core/models/colonization.model.ts) and focused state reducer. A target is an eligible existing settlement or a pending founding/cloud project; no individually simulated settlers.
- Preserve existing unlock policy IDs. Shared 60,000 first-unlock and 3,000/year accrual are active;
  retain this shared accounting and **do not grant 60k every year or 3,000 per planet**.
- Player selections remain until edited or successfully dispatched. No implicit “send all Earth reserve” at fusion unlock. Distinguish available on Earth, reserved allocation, in-flight contract and resident population; sum invariants must not double-count people.
- Edit allocation through an atomic root method using 05's reservation/payment policy. Pending founding claims reserve location/site; empty cancelled drafts must not keep it blocked forever. Follow only approved edit/cancellation semantics.
- Required payload: target ID/discriminant, settlers, focus/name/region for founding, chosen project speed where applicable, and paid/reserved facts required to finish once. Persist launched allocation metadata for deterministic arrival even if the UI draft changes.

## Slice 2 — launch and transport integration

**Settler progression approved 10 December 2026:** chemical → fusion only. Preserve approved
4-year Mars/3-year Venus chemical travel with alignment windows and 1-year fusion travel without
window waiting, unlocked through existing `earth_fusion_drives` research. No intermediate
skyhook/cycler/ion/laser-sail settler modes, research stages or modifiers. Existing skyhook cargo
hardware/functions remain separate and unchanged. This supersedes older prose suggesting
intermediate settler-era effects; revisit only with a distinct player benefit and new approval.

- **Window source approved:** use orbital-alignment windows at current visual orbital speeds for
  settler dispatch, countdown and orrery. Current derived recurrence is approximately 53.2344 game
  years for Mars and 39.8285 for Venus, replacing independent fixed 80/60-year periods/offsets.
  Keep fractional event dates internally; UI whole-year presentation must not alter dispatch.
  Initial dates follow actual alignment. Do not copy rounded intervals into periodic schedules.
  Orbital-speed tuning now affects gameplay timing and must remain synchronized across surfaces.
  **Chemical travel approved:** retain gameplay durations of 4 game years to Mars and 3 to Venus,
  editable in route JSON. Do not substitute Hohmann durations for paid settler transit.
  **Fusion travel approved:** 1 game year to Mars or Venus, editable in route JSON. No window
  wait; depart only explicit funded commitments, never auto-allocate the Earth pool. Already
  launched flights retain their contracted arrival dates. No intermediate settler modifiers are approved.
  Alignment-anchor verification must account for the existing transfer helper using the base time
  scale while orbital periods include the additional 1.5 speed multiplier; retaining 4/3-year
  settler travel does not approve any new alignment-date correction without verification.
- Refactor [Earth transit helper](../../../../src/app/core/systems/colonization/earth-settler-transit.ts): separate availability, edit/reservation, dispatch and arrival. Do not erase queued allocations when no funding/target is ready.
- Reuse [analytical launch-window helper](../../../../src/app/core/systems/orrery-shipment-launch-window.ts) and existing transport unlock IDs/catalogs; use the approved shared orbital scheduling source for UI and dispatcher, never an independent fixed modulo dispatch.
- Preserve launchedYear/arrivalYear and propulsion mode for in-flight contracts through fusion unlock. Use existing authored chemical/fusion progression; no invented intermediate nodes or parallel transport engine.
- Fusion: explicit commit removes window wait; do not equate immediate dispatch with instantaneous arrival unless approved existing transport rules say so. Arrival population uses 03 allocation and 05 costs exactly once.
- `getLaunchWindowStatus()` is pure from year/schedule/state; progress bar uses the same timing source. Exact-boundary processing cannot double-send after an edit/tech unlock or same-year load.
- Annual coordinator from 05 owns advancement. Process each actual intermediate departure/arrival year; don't treat one final timestamp as all prior launches.

## Slice 3 — feedback adapters

- Extend [panel actions](../../../../src/app/features/planet-panel/colonization/colonization-panel-actions.service.ts) and [panel state](../../../../src/app/features/planet-panel/colonization/colonization-panel-state.service.ts) with target draft/committed allocation read models; preserve primitive identity-keyed drafts across ticks.
- Extend [notification service](../../../../src/app/core/systems/notification.service.ts) and planet-list attention using one-shot availability/window facts. One launch progress bar in Colonization; no added permanent timer in resource HUD.
- Keep [shipment scheduler](../../../../src/app/core/systems/orrery-shipment-scheduler.ts) showing only genuine persisted in-flight settler routes; no fabricated shipping from a stockpile or empty allocation.
- Update exact save validation/reset and fixtures in the same slice; no fallback to old queue shape.

## Tests / acceptance

- Annual grant once; original unlock grant once; average/tuning explicitly documented; no grant on initial hydrate observation.
- Allocation edits before window close; no edits auto-ship current allocation; empty allocation stays empty; funding shortfall retains allocation without loss per D2.
- Duplicate submit/window boundary, fusion unlock with existing queue, explicit fusion submit, transit already in flight, blocked/occupied target and coalesced skipped ticks.
- Arrival increments respect secondary allocation; reserves/resources/population are paid and updated once; pending population doesn't affect research until arrival.
- Progress/dispatch use identical window definitions; changing speed or pause changes visual cadence, not game-year outcomes.
- Save/load carries exact allocations/transits/remainders; old/current timeline replacement cannot deliver previous-campaign settlers.
- Extend [service specs](../../../../src/app/core/systems/colonization.service.spec.ts), [simulation specs](../../../../src/app/core/systems/colonization/colonization-simulation.spec.ts), panel submission and timeline tests; add focused transit specs as needed.

## Exclusions

Manual food/material shipments, transport vehicles as resident agents, route editing, cargo Logistics tab, new transport technologies or automatic allocation balancing. Run shared verification and update relevant maps.