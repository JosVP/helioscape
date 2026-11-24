# 06 — yearly settlers, editable target allocations and launch windows

**Owner:** developer + tester. **Depends on:** [02](02-geography-reach.md), [03](03-population-focus.md), [05](05-mercury-allocation.md). **Gate:** approved D2 funding/reservation timing and transport tuning.

## Implementation status — 2026-11-22

- **Independent preparation complete, live slices not activated:** strict full target/draft/hypothetical
	flight contracts, current target/owned-claim readiness and disjoint safe-integer population accounting.
	Exact own reservation is excluded only after ownership proof; no claim release/edit/cancellation policy added.
- Annual availability uses explicitly supplied rate and (afterYear, throughYear] in compressed proposals;
	no inferred unlock history, 2,000/year default or live grant. Original unlock grants/cadence unchanged.
- Shared prepared periodic/analytical schedule powers pure status and compressed event ranges/random access.
	Alignment versus closing is explicit; existing orbit helper reused, fractional dates preserved. Combined
	source phase and horizon precision guards reject unsupported events, without widening physical tolerance.
- Explicit fusion commit/travel proposals retain supplied positive duration; no auto-allocation or dispatch
	from fusion unlock, no instantaneous-arrival default. Prepared records are unfunded, not future paid saves.
- **Dependencies still missing:** full 05A coordinator/input boundaries, 05 funding/reservation and approved
	annual/transport tuning. Current root queues, live transit, saves, panel/notifications/shipment adapters
	remain unchanged. Live feedback and paid arrivals deferred solely in [TODO](../../TODO.md).
- **Verification:** 15 focused suites / 121 tests; full 329 suites / 2,727 tests; production build passed;
	diagnostics/scoped whitespace clean. All 32 new files <=200 lines. Browser checks unavailable.
- Durable file/API/schema/gate/next-plan record: [06-handoff.md](06-handoff.md).

## Goal

Player chooses target allocations; current allocations ship automatically when a window closes. Fusion commits dispatch immediately without a launch-window wait. No permanent HUD timer or manual cargo management.

## Slice 1 — authoritative allocation model

- Replace planet-only `earthSettlerQueue` semantics with typed target allocations in [state models](../../../../src/app/core/models/colonization.model.ts) and focused state reducer. A target is an eligible existing settlement or a pending founding/cloud project; no individually simulated settlers.
- Preserve initial unlock grants and existing unlock policy IDs. Convert 30-year settler cadence to authored annual availability; **do not assume 60k every year**. Proposed baseline 2k/year preserves the current 60k/30y average, but must be explicitly accepted as provisional tuning before activation.
- Player selections remain until edited or successfully dispatched. No implicit “send all Earth reserve” at fusion unlock. Distinguish available on Earth, reserved allocation, in-flight contract and resident population; sum invariants must not double-count people.
- Edit allocation through an atomic root method using 05's reservation/payment policy. Pending founding claims reserve location/site; empty cancelled drafts must not keep it blocked forever. Follow only approved edit/cancellation semantics.
- Required payload: target ID/discriminant, settlers, focus/name/region for founding, chosen project speed where applicable, and paid/reserved facts required to finish once. Persist launched allocation metadata for deterministic arrival even if the UI draft changes.

## Slice 2 — launch and transport integration

- Refactor [Earth transit helper](../../../../src/app/core/systems/colonization/earth-settler-transit.ts): separate availability, edit/reservation, dispatch and arrival. Do not erase queued allocations when no funding/target is ready.
- Reuse [analytical launch-window helper](../../../../src/app/core/systems/orrery-shipment-launch-window.ts) and existing transport unlock IDs/catalogs; decide one authoritative scheduling input used by both UI and dispatcher. If retaining accelerated gameplay schedules rather than analytical windows, author/approve the mapping explicitly—never let a physical visual countdown disagree with a fixed modulo dispatch.
- Preserve launchedYear/arrivalYear and propulsion mode for in-flight contracts through new transport unlocks. Later skyhook/cycler/laser/fusion effects use existing authored progression, not new invented research nodes or a parallel transport engine.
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