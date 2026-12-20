# 07 — Venus cloud sites, descent and ordinary underwater settlements

**Owner:** developer; reviewer verifies environment boundaries. **Depends on:** [02–06](README.md#dependencies-and-delivery). **Gate:** safe environmental eligibility and landing. Terminator work is separate in 08.

**Consultation supersession — 2026-12-16:** physically unspun Venus needs operational day/night
mirrors for surface/coastal founding, alongside stabilization, research, reach, funding and safe-site
checks. Underwater founding is possible outside reserved rail-route regions. Unmirrored unspun Venus
has no local Minerals civilization requirement, though Minerals demand and paid imports remain real.
The three cloud packages' total 170 common ore, 160 rare metals, 40 polar volatiles and 2+2+3
fabrication years are approved for playtesting. Fund the complete project atomically, reserve at
least 10,000 Earth settlers with ordinary first-year support, and hold their flight until the facility
is commissioned. Descent has no additional fee beyond normal applicable funding.

## Current status — 2026-12-17

Plan07 is blind-approved for POC plan closure. This includes the eligible-founding UI visual
acceptance; it was not visually inspected, and this approval is not evidence that a visual check
passed. The user plans one full colonization playthrough and will provide feedback; that feedback
may reopen any item. The manual checks are in the [playtest checklist](playtest-items.md).

Surface/coastal settlements use ordinary secondary-focus rules. Cloud and underwater settlements
remain single-focus. Human-authored Venus boundaries, sites and atmospheric links remain release
content, not a blocker for POC plan completion.

## Implementation history — 2026-11-22 through 2026-12-16

**Existing-cloud transport — 2026-12-16:** funded Earth allocations and paid flights now reach
existing cloud settlements, with the authored hard capacity protected against reservations and
growth. Arrivals are idempotent and preserve identity; reserved and in-flight states round-trip.
Provisionally, cloud passengers use the existing ordinary first-year support invoice. Funded project
orders now reserve component costs and passenger support together; passengers remain on Earth until
all components arrive.

**Cloud founding live integration — 2026-12-16:** the planet-panel submission reaches the funded
cloud-start service and atomic root transaction. A real Mercury integration now drives all three
typed packages through fabrication and transit, confirms passengers cannot launch before delivery,
then verifies paid flight arrival, founding support receipt and exact city creation. Per-year
reset/hydration matches coalesced catch-up. Placeholder atmospheric sites remain provisional POC
gameplay inputs, not human-authored geography or release approval.

**Fresh atmospheric root after descent — 2026-12-16:** a live regression seeds a Venus state with
no cloud residents and an ordinary settlement, then verifies the funded command allows a new first
cloud root. The pending project and passenger allocation survive exact save/hydration, and a
competing pending root remains blocked. This uses provisional POC sites and does not approve their
graph for release.

**Ordinary founding transport — 2026-12-16:** the ordinary founding service now creates a funded
Earth allocation using the current support invoice and target eligibility. Reservations hold funds
without debiting Mercury; explicit launch pays once, and arrival creates the ordinary settlement
with its founding support receipt. Focused integration verifies the full target-to-arrival path and
rejects insufficient settlers or support funding.

**Live marine descent — 2026-12-16:** a wild-path underwater descent now runs through the live
transition service and root commit, reserves one destination against a competing descent, charges
once, preserves settlement identity/focus/capital, and completes after save hydration and annual
processing. Stepped years and coalesced catch-up produce the same exact serialized state, including
the post-arrival save round-trip. This does not close direct surface/coastal founding or descent,
human-authored geography, or all remaining environment acceptance.

**Direct Venus founding — 2026-12-16:** safe surface, coastal and underwater targets now pass their
separate unlock and landing gates through funded ordinary founding, Earth allocation save/load,
explicit paid launch, arrival, founding support receipt and exact save round-trip. The surface and
coastal cases require operational mirrors; underwater uses Marine Habitats and local-water site
validation. These tests use explicitly provisional Venus POC geography. Combined live path validation:
**2 focused files / 6 tests passed**; full suite **505 files / 4,106 tests passed**; production build
passed with the expected AI/POC geography warning.

**Landing safety — 2026-12-16:** the shared POC site gate now checks the selected Europa-impact
outcome, completed branch stabilization, required research, an authored safe site, and survival
through every remaining phase on that path. Coastal and underwater sites both require local water;
only underwater access requires Marine Habitats. Surface and
coastal entry on unspun Venus requires operational mirrors. Ordinary founding, funded transport
quotes, transition planning and root commit share the gate; the exact transition record retains
its selected destination environment and root commit revalidates it before payment. Regional
stars and planetary averages do not authorize landing. The Venus AI/POC data is explicitly
provisional and remains a release replacement, not human geography. A fresh-game browser check
confirmed Venus region selection and that unsafe environments remain unavailable before
stabilization; an eligible landing was not visually exercised. The landing-prerequisite fixture
was updated to satisfy the new shared gates. Latest full validation: **492 test files / 4,054
tests passed**; production build passed with the expected AI/POC geography warning.

**Europa-impact founding parity — 2026-12-16:** funded ordinary founding now passes end-to-end
on both the wild and actual Europa-impact paths for surface, coastal and underwater destinations.
Actual Europa-impact descent now covers surface, coastal and underwater environments through live
planning, confirmation, committed-save hydration, annual arrival and post-arrival save/hydration.
Stepped/catch-up equality passes independently for all three actual-impact environments. Wild-path
surface/coastal descents now also verify committed-save hydration, post-arrival save round-trips and
stepped/catch-up equality. Together, all six physical-path/environment combinations pass the live
descent matrix. The two live descent suites pass **6 tests**; latest full suite: **522 files / 4,183
tests passed**. Production build passes with the expected POC-geography and settlement-detail style
budget warnings. Interactive browser inspection confirmed region selection and the live Venus
colonization panel; no settlements existed to verify settlement markers, links or local lights, and
eligible founding was not visually exercised.
This exposed and fixed Terminator route regions remaining reserved after physical spin-up when no
city or unfinished project exists; existing cities/projects continue to reserve the route. Focused
landing and founding validation: **5 files / 36 tests passed**; full suite: **521 files / 4,180
tests passed**; production build passed with the expected AI/POC geography warning and existing
settlement-detail style-budget warning.

**Terminology update — 2026-11-25:** cloud-settlement naming is wired through live models,
services, UI/marker labels, JSON keys/content/IDs, asset paths, exact save fields and references.
No legacy aliases or save migrations; older development saves must be discarded.
Production build passed; full suite passed under installed Node 22: 365 files / 3,047 tests,
including cloud lifecycle/UI and explicit nonempty cloud-state/project round-trip regression.
Node 26 test workers hit the existing unavailable-localStorage setup issue; no game-code workaround
added. No browser validation performed. Atmospheric two-step reach/dotted network remain approved
but unactivated pending authored geography and coordinated v6 integration.

**Historical preparation status (superseded):** the dated notes below describe intermediate
implementation states. Current Plan07 status is recorded above and in [07-handoff.md](07-handoff.md).

- **Prototype removal — 2026-12-15:** removed cloud-to-Terminator conversion and the invented
  marine depth/protection calculation and display. Venus cloud transitions now expose only terrestrial,
  marine and remain-aloft paths. Terminator residents require separate Plan08 project data; the old
  cloud transition is not a commissioning substitute. Focused validation: **3 files / 64 tests passed**.
- **D7 descent tier alignment:** removed the legacy Established-population floor from transition
  planning and execution. Descent tier remains population/destination-derived; environmental,
  funding and live cutover gates remain in force.
- Required prepared catalog contains three clearly marked placeholder cloud sites, fixed 3/3/0 traits
  and Agriculture/City permissions. They now support provisional POC founding and rendering; names
  and positions remain replaceable and do not imply human-authored geography or release approval.
- Cloud project claims are funded atomically at the root; the project queue and passenger allocation
  persist together. All three typed component arrivals gate passenger dispatch; actual Mercury
  chronology and save/catch-up equivalence are covered by
  [the live cloud integration](../../../../src/app/core/systems/venus-cloud-settlement-live.integration.spec.ts).
- Descent candidate/reservation kernels use latest complete source records, exact claim ownership and
	shared first-root/two-hop reach. Civic carry retains original foundation, population, primary focus,
	history and capital. Environmental permission is a caller hypothesis; landing policy remains gated.
	No ready ordinary record, tier override, secondary policy or primary respec produced.
- No new signals or timers were required. Cloud founding/funding and panel submission are live;
  marine, surface and coastal descent have live save/arrival/catch-up coverage, while direct funded
  founding covers all three environments. A live cloud-root regression also covers renewed first-root
  eligibility after all cloud residents have descended, pending project/allocation hydration and
  rejection of a competing root; this is not final atmospheric graph approval. The later D5 update
  removes local Minerals coverage as a civilization requirement for unspun Venus without operational
  mirrors; normal Minerals demand and the rule that imports are not local production remain. D7
  surface/coastal secondary-focus behavior is approved as ordinary; cloud and underwater remain
  single-focus. Runtime gates from Plans05/06 and approved D10 rules are active.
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
- Approved D10 cloud population thresholds and hard capacity govern cloud tier reads and aloft growth. Existing cloud production uses fixed traits and the authored population tier; cloud settlements remain single-focus aloft. Do not force ordinary regional secondary state onto cloud sites just because they permit Agriculture/City primary roles. Cloud founding/funding and descent remain separate Plan07 cutovers.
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
- Carry settlement ID/name/history/population/primary focus and historical capital into landed record.
  D7 sets the descent tier from population/destination; surface/coastal settlements use ordinary
  secondary-focus rules, while cloud and underwater settlements remain single-focus. Never
  automatically switch carried role to match the destination.
- Once landed, regional characteristics drive role output and growth; a poor role match visibly underperforms. Surface/coastal/underwater/retained cloud share one Venus pool; no separate economy boundary at water or altitude.

## Slice 3 — remove obsolete marine mechanics

- Retire managed depth/protection calculations and labels in [venus-transition-visuals.ts](../../../../src/app/core/systems/colonization/venus-transition-visuals.ts) and [transition panel](../../../../src/app/features/planet-panel/colonization/venus-transition-panel.component.ts). Depth/category can remain authored descriptive fiction only; no extra numeric environmental management/rate modifiers.
- Update region projection/eligibility read models and type descriptions; cloud settlements do not display surface projection stars. Replace Minerals 3 underwater Aphrodite data through 02's resolver/content rules.
- Unspun Venus without operational mirrors has no local Minerals-coverage requirement for civilization
  under the updated D5 approval. Keep ordinary Minerals demand and never count Earth/Mercury imports
  as local production. Operational mirrors activate the full spun civilization profile.

## Tests / acceptance

- Extend [cloud service specs](../../../../src/app/core/systems/colonization/venus-cloud-settlement.service.spec.ts), [cloud timing specs](../../../../src/app/core/systems/colonization/venus-cloud-settlement-timing.spec.ts), [transition specs](../../../../src/app/core/systems/colonization/venus-settlement-transition.service.spec.ts) and shared panel submission specs.
- Same-site double commit, duplicate deliveries, project ETA across queue/in-flight tail, multiple same-focus cities and site selection save/load.
- Cloud traits unchanged through surface terraforming; role output correct; no Mining action/output.
- First/later descent reach; occupied/reserved destination; stale confirm; preserved population/focus/history/capital; poor role match not auto-corrected.
- Underwater Developed uses ordinary thresholds, zero Minerals, shared economy and authored adjacency. No depth/protection penalties or extra transport system.
- Unspun Venus without operational mirrors has no local Minerals-coverage requirement for civilization
  under updated D5 approval; imports still do not count as local production. Cloud-only settlements do
  not satisfy diversity. Full tests/build and map updates.

## Out of scope

Terminator commissioning/qualification, pressure/depth simulation, marine-only growth modifiers, automatic surface respec, new power-health systems or cloud import penalties. Keep blocked authoring branches unavailable with honest reasons.