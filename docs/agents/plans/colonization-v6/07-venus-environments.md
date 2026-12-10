# 07 — Venus cloud sites, descent and ordinary underwater settlements

**Owner:** developer; reviewer verifies environment boundaries. **Depends on:** [02–06](README.md#dependencies-and-delivery). **Gates:** D5 unspun mineral access, D7 environmental eligibility/landing tier. Terminator work is separate in 08.

## Implementation status — 2026-11-22

**Terminology update — 2026-11-25:** cloud-settlement naming is wired through live models,
services, UI/marker labels, JSON keys/content/IDs, asset paths, exact save fields and references.
No legacy aliases or save migrations; older development saves must be discarded.
Production build passed; full suite passed under installed Node 22: 365 files / 3,047 tests,
including cloud lifecycle/UI and explicit nonempty cloud-state/project round-trip regression.
Node 26 test workers hit the existing unavailable-localStorage setup issue; no game-code workaround
added. No browser validation performed. Atmospheric two-step reach/dotted network remain approved
but unactivated pending authored geography and coordinated v6 integration.

**Independent preparation implemented; live slices below remain unactivated.** Read
[07-handoff.md](07-handoff.md) plus source for exact APIs/files and [TODO.md](../../TODO.md) for deferred work.

- Required prepared catalog now contains three clearly marked NEW PLACEHOLDER AUTHORING cloud sites,
	fixed 3/3/0 traits and Agriculture/City permissions. Names/positions are neither GDD geography nor rendered
	or active gameplay sites; no unlock/limit/upkeep tuning authored.
- Structural site claims and project completion are copied, unfunded proposals. All three actual component
	arrivals determine canonical latest completion date; durable identity/provenance remains after project
	retirement/descent, preventing duplicate city proposals. Existing Mercury timing/runtime remains intact.
- Descent candidate/reservation kernels use latest complete source records, exact claim ownership and
	shared first-root/two-hop reach. Civic carry retains original foundation, population, primary focus,
	history and capital. Environmental permission is a caller hypothesis; landing policy remains gated.
	No ready ordinary record, tier override, secondary policy or primary respec produced.
- No new signals/timers, live reducers, paid funding, save schema, UI or renderer cutover. Old cloud-to-
	Terminator/four-path/depth prototype rules remain pending coordinated replacement. Plan02's underwater
	zero-Minerals resolver/content rule is retained; D5 viability is not claimed. D5/D7/D10 and 05/06 still gate activation.
- Main verification: **23 focused suites / 307 tests**, full **341 suites / 2,892 tests**, production build
	passed; diagnostics and scoped whitespace clean, all new/touched Plan07 TS files <=200 lines.
	Reviewer found no blocking/should-fix defects; tester added 15 stress cases. Browser verification unavailable.

## Goal

Cloud settlements reference authored atmospheric sites and fixed traits; descent preserves civic identity/primary role and joins the ordinary graph. Underwater settlements are ordinary regional settlements with zero Minerals, not a pressure-management system.

## Slice 1 — cloud founding and economy

**Fresh atmospheric root approved 10 December 2026:** when no cloud settlements remain
aloft, permit a fresh first cloud settlement at any otherwise eligible authored atmospheric
site, with one pending root at a time. Do not retain a historical-root restriction after all
descend. While aloft settlements exist, the settled two-step reach still uses current aloft
anchors only; descended settlements are not anchors. Gaps affect future founding eligibility,
not existing settlement survival, paid commitments or planetary supplies. Final graph/site
authoring and exact pending-claim reconciliation remain technical/content work.

- **Network/reach approved 2026-11-25:** call these cloud settlements, separate from City focus.
  Use a separately authored atmospheric region graph: first settlement any otherwise eligible site,
  later founding within two atmospheric-region steps of an existing aloft cloud settlement.
  Pending projects/ordinary settlements are not atmospheric anchors; reserve a single pending root.
  Show all qualifying dotted local connections without shortcuts through intermediate settlements.
  Retain one planetary supply pool, no per-cloud import penalty, distance-based supply gate or manual
  route management. Final adjacency/site authoring remains required; placeholder sites do not
  authorize edges or activate founding.
- Author a small atmospheric site roster in the split Venus catalog; each has stable site ID, display name/position/metadata. Limit is authored site availability, not hashing runtime IDs into five positions.
- Extend [cloud project model](../../../../src/app/core/models/colonization-cloud-settlement.model.ts) and [cloud service](../../../../src/app/core/systems/colonization/venus-cloud-settlement.service.ts) with selected site and required Agriculture/City focus. Several cities may share a focus; Mining is invalid.
- Keep existing three-component Mercury construction/delivery flow and [timing helper](../../../../src/app/core/systems/colonization/venus-cloud-settlement-timing.ts). Project creation reserves site/settlers/funding once, settlement appears after all required deliveries arrive.
- Update [cloud reducer](../../../../src/app/core/services/game-state/cloud-settlement-state.reducer.ts), initialization and exact save validators. Duplicate/out-of-order component arrivals are idempotent and cannot recreate a city.
- Effective cloud traits are exactly Fertility 3, Habitability 3, Minerals 0. Never fall back to surface traits or old engineered self-sufficiency score. Cloud population joins Venus ordinary pool; cloud network is automatic, no per-cloud import penalty or manual link.
- D10 must approve cloud tier/output-development and secondary-focus permissions explicitly. Do not force ordinary regional secondary state onto cloud sites just because they permit Agriculture/City primary roles.
- Preserve working life-support/active-lift power presentation until an explicit design revision. Do not expand it into orbital-health failures, population loss or an additional upkeep economy.

## Slice 2 — ordinary Venus founding and descent

**Underwater entry approved 10 December 2026:** completed `venus_marine_habitats` permits
both direct founding with funded settlers and conversion/descent of an existing cloud settlement,
subject to authored site permission and physical ocean safety. Direct founding does not require
constructing a cloud settlement first. Preserve the existing research prerequisite chain; this
does not remove Cloud Settlement Descent research from Marine Habitats prerequisites. Ordinary
reach, claims, funding and single-focus Agriculture/City rules still apply. No new star minimum,
automatic ocean-safety approval or change to zero Minerals/Mining exclusion. Physical ocean
access follows the stabilization/site contract below.

**Underwater physical gate approved 10 December 2026:** require completed branch stabilization
(`venus_phase_3_wild` for Wild Venus or `venus_phase_3_europa` for Europa-impact Venus), completed
Marine Habitats research, and an explicitly authored physically safe underwater site. Remove
the prototype blanket 20% planetary ocean-coverage requirement. Actual local water presence,
environment and site permission remain mandatory; planetary average temperature/pressure or
phase completion alone cannot certify site safety. No earlier during-phase access or new
pressure/depth minigame. Underwater star/focus/funding/reach decisions remain unchanged. This
settles underwater access timing; surface/coastal entry and site survival follow their contracts below.

**Fixed surface/coastal access approved 10 December 2026:** allow direct funded founding or
cloud descent only on spun (Europa-impact) Venus after `venus_phase_3_europa` stabilization
completes, with completed `venus_cloud_settlement_descent` research and an explicitly authored
safe land/coastal site. Ordinary claims, reach, focus permissions and funding still apply.
Fixed ordinary land/coastal settlements are unavailable on unspun Venus for now; cloud,
underwater and the separate Terminator project retain their own approved contracts. No unspun
land Mining or resolution of deferred D5 is implied. This settles fixed surface/coastal entry,
not final geography authoring; later environmental handling follows site survival below.

**Site survival approved 10 December 2026:** author Venus inhabited founding/landing locations
that remain physically valid in their chosen environment through the selected planned
terraforming path. Land/coastal inhabited locations do not later flood; underwater locations
remain submerged. Surrounding region characteristics/coastal labels may change and still affect
ordinary output/tiers. No forced environment conversion, relocation, automatic focus switch,
population loss or separate adaptation system. Validate every approved site's current/future
path conditions before enabling it. This settles later environmental handling; final geography
and site safety remain authoring/validation work.

- Add ordinary surface/coastal/underwater founding to shared action APIs; currently Venus unlock policies expose cloud only. Environmental access rules must be authored under D5/D7, not inferred from overall colonization unlock.
- Underwater Agriculture/City can be allowed by authored design; Mining is always invalid at zero Minerals. Do not silently copy the current two-Habitability-star descent minimum as a universal approved threshold.
- Refactor [Venus transition service](../../../../src/app/core/systems/colonization/venus-settlement-transition.service.ts) and [reducer](../../../../src/app/core/services/game-state/venus-transition-state.reducer.ts): retain terrestrial/coastal, marine and aloft options. **Remove cloud-to-Terminator transition**, including exactly-four-path validator assumptions.
- First descent establishes ordinary network anywhere eligible; later descents use shared two-step reach. Reserve destination atomically across pending ordinary founding and descents; cloud settlements alone never provide surface reach.
- Carry settlement ID/name/history/population/primary focus and historical capital into landed record. D7 specifies initial Established vs later population-derived tier and any existing secondary allocation treatment. Never automatically switch carried role to match the destination.
- Once landed, regional characteristics drive role output and growth; a poor role match visibly underperforms. Surface/coastal/underwater/retained cloud share one Venus pool; no separate economy boundary at water or altitude.

## Slice 3 — remove obsolete marine mechanics

- Retire managed depth/protection calculations and labels in [venus-transition-visuals.ts](../../../../src/app/core/systems/colonization/venus-transition-visuals.ts) and [transition panel](../../../../src/app/features/planet-panel/colonization/venus-transition-panel.component.ts). Depth/category can remain authored descriptive fiction only; no extra numeric environmental management/rate modifiers.
- Update region projection/eligibility read models and type descriptions; cloud settlements do not display surface projection stars. Replace Minerals 3 underwater Aphrodite data through 02's resolver/content rules.
- Prove at least one permitted reachable mineral-bearing Mining path for unspun Venus **before claiming its civilization target is attainable**. Do not count Earth/Mercury imports toward local coverage.

## Tests / acceptance

- Extend [cloud service specs](../../../../src/app/core/systems/colonization/venus-cloud-settlement.service.spec.ts), [cloud timing specs](../../../../src/app/core/systems/colonization/venus-cloud-settlement-timing.spec.ts), [transition specs](../../../../src/app/core/systems/colonization/venus-settlement-transition.service.spec.ts) and shared panel submission specs.
- Same-site double commit, duplicate deliveries, project ETA across queue/in-flight tail, multiple same-focus cities and site selection save/load.
- Cloud traits unchanged through surface terraforming; role output correct; no Mining action/output.
- First/later descent reach; occupied/reserved destination; stale confirm; preserved population/focus/history/capital; poor role match not auto-corrected.
- Underwater Developed uses ordinary thresholds, zero Minerals, shared economy and authored adjacency. No depth/protection penalties or extra transport system.
- Unspun profile has a viable local Minerals path after approved authoring; cloud-only cannot satisfy diversity. Full tests/build and map updates.

## Out of scope

Terminator commissioning/qualification, pressure/depth simulation, marine-only growth modifiers, automatic surface respec, new power-health systems or cloud import penalties. Keep blocked authoring branches unavailable with honest reasons.