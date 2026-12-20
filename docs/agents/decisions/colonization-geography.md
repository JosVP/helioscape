# Colonization — geography and Venus

- **Sea-level design approved 2026-12-20:** use separately authored ocean artwork, including
  coastlines crossing region borders; do not clip oceans to those borders. Select the nearest 40%,
  50%, 60% or 70% layer, with ties down, while preserving actual coverage. At each layer, whole-number
  height bands below, equal to or above its 4/5/6/7 water band mean submerged, coastal or land.
  Gradual imports share a saved 48–52% cap and reveal the 50% layer progressively. Keep occupied
  sites safe at the maximum reachable tier; a coastal region can contain an authored dry site.
  POC dry and submerged Fertility/Habitability values inherit the phase projection unless an
  explicitly authored environment-specific override applies; underwater Minerals are always zero.
  Final heights, traits, coastlines and artwork need human authoring. Implementation and
  verification status belong in [Plan 13](../plans/colonization-v6/13-venus-moons-water-life.md).
- **Fresh cloud root approved 2026-12-10:** no settlements aloft means a fresh first root
  may use any otherwise eligible atmospheric site, one pending root at a time. Otherwise retain
  current-aloft two-step reach; no historical anchor or supply/disappearance penalty for gaps.
  [Owning record](../plans/colonization-v6/07-venus-environments.md#slice-1--cloud-founding-and-economy).
- **Venus site survival approved 2026-12-10:** inhabited land/coastal sites do not flood;
  underwater sites remain submerged across their selected planned path. Regional traits may
  change and affect output/tiers; no forced conversion, relocation or focus switch. Final safe
  geography still requires authoring/validation.
  [Owning record](../plans/colonization-v6/07-venus-environments.md#slice-2--ordinary-venus-founding-and-descent).
- **Fixed Venus surface/coastal entry updated 2026-12-16:** physically spun Venus, or unspun
  Venus with operational day/night mirrors, may found after applicable branch stabilization,
  `venus_cloud_settlement_descent` and a safe authored site. Allow direct founding or cloud
  descent; retain ordinary reach/claims/funding. Unspun Venus without operational mirrors cannot
  found surface/coastal settlements. The shared POC landing gate now requires local water and
  phase-by-phase site safety for coastal as well as underwater environments; production geography
  still requires human-authored site validation.
  [Owning record](../plans/colonization-v6/07-venus-environments.md#slice-2--ordinary-venus-founding-and-descent).
- **Underwater physical access approved 2026-12-10:** require completed selected branch
  stabilization (`venus_phase_3_wild` / `venus_phase_3_europa`), Marine Habitats, and an authored
  physically safe underwater site with local water. Remove prototype 20% planetary ocean gate;
  phase completion/averages alone do not certify safety. No during-phase access/pressure minigame.
  Coastal sites also require local water through every remaining phase; only underwater entry
  requires Marine Habitats.
  [Owning record](../plans/colonization-v6/07-venus-environments.md#slice-2--ordinary-venus-founding-and-descent).
- **Underwater entry approved 2026-12-10:** `venus_marine_habitats` permits both direct
  funded founding and cloud descent at eligible physically safe authored sites; no need to
  construct a cloud settlement first. Existing research chain, ordinary reach/funding and
  single-focus rules remain. Physical timing follows the separate stabilization/site approval above.
  [Owning record](../plans/colonization-v6/07-venus-environments.md#slice-2--ordinary-venus-founding-and-descent).
- **D5 updated 2026-12-16:** unspun Venus without operational mirrors does not require local
  Minerals coverage for civilization. Normal Minerals demand remains and imports never count as
  local production. Operational mirrors activate the full spun civilization profile.
  [Record](../plans/colonization-v6/09-decisions.md#d5--unspun-venus-and-daynight-mirrors).
- **Partial D7 approval 2026-11-24:** descent tier derives immediately from population/destination
  thresholds, not a forced Established tier or retained cloud-tier minimum.
  **Mars coastline approval 2026-11-25:** author ordinary settlement locations on land surviving
  every planned coastline stage. Regions may become coastal; no flooding/adaptation mechanic,
  relocation cost/timer, marine conversion or population loss. Actual changing traits still affect
  output/tiers. No ordinary founding without a surviving authored land location.
  Venus surface/coastal/underwater entry permissions are approved above.
  **Venus surface/coastal secondary-focus policy approved 2026-12-17:** use the ordinary
  secondary-focus rules. Underwater and cloud settlements remain single-focus.
  **Underwater star policy approved 2026-11-25:** Venus underwater Agriculture/City has no extra
  Fertility/Habitability minimum. Zero matching stars means zero output; approved imports cover
  funded shortfalls. Required technology, physical ocean safety and authored site permissions remain
  separate gates. Underwater Mining remains unavailable at fixed Minerals 0.
  **Underwater focus policy approved 2026-11-25:** underwater settlements remain single-focus,
  Agriculture or City. No secondary-focus activation, even at Developed or higher; ordinary
  population-derived tiers, production and planetary-pool participation still apply.
- **Open geography:** actual shared-edge planetary boundaries, final atmospheric names/positions,
  environment/POI permissions and recommendations. Samples/placeholders are not production geography.
  [Geography plan](../plans/colonization-v6/02-geography-reach.md).
- **Partial D8 approval 2026-11-24:** Venus forecasts use labelled teal like Mars; Plan10 economic
  labels and existing green/warm-warning status tokens approved.
  **Ordinary network approved 2026-11-25:** show all local ordinary-settlement connections within
  two region-graph steps, omitting a pair if another settlement lies on a shortest route between
  them. A–B–C shows A–B and B–C, not A–C. Branches/loops retain all qualifying edges.
  Recompute on settlement/geography changes, not population ticks; no one-parent historical tree.
  **Cloud network approved 2026-11-25:** use the name cloud settlements to
  distinguish environment from City focus. Show their own dotted network over a separately authored
  atmospheric region graph. First cloud settlement may use any otherwise eligible site; later
  founding is within two atmospheric-region steps of an existing cloud settlement, not a surface
  anchor. Keep planetary supply pooling; lines/proximity do not gate supplies or add import costs.
  Atmospheric geography/adjacency still needs authoring; do not infer edges from placeholder sites.
  Connections are presentation, not supply routes. [D8 detail](../plans/colonization-v6/11-globe-rendering.md).
