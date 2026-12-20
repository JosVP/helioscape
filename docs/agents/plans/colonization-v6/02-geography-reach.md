# 02 — authored geography, projections and two-step reach

**Owner:** developer + tester. **Depends on:** [01](01-contracts-state.md). **Gates:** D5/D7 for final world eligibility. Production-map approval is release-only; validated AI/POC geography is accepted for POC implementation, tests and plan completion.

## Current status — 2026-12-17

Geography and reach are active for the POC using labelled provisional content. Final maps and sites
remain release work; see the [programme index](README.md) and [TODO](../../TODO.md).
The dated notes below describe earlier stages.

## Implementation history — 2026-11-22

- Implemented ungated preparation: all-region lookup, bounded two-step BFS, shared founding/descent eligibility and immutable singleton first-root reservation reducer. Pure tests cover stale competing requests, nonanchors and JSON round-trip; no new root signals or active save schema.
- Added canonical characteristic read kernel with explicit underwater mineral exception and authored cloud 3/3/0. Completed direct Habitability rename in current models, JSON, callers and templates; extracted Venus's existing two regions through a required manifest. Mars's 14 regions, grants/unlocks and numeric tuning retained; Aphrodite submerged Minerals corrected to zero without changing earlier land potential.
- Added isolated sample-only geometry/properties/recommendation catalogs and focused ring, hole, multipolygon, anchor, topology, coverage, reference and decimal shared-edge regression validation. Synthetic samples do not approve/replace production geography or activate founding.
- **POC exception, 2026-12-11:** user approved provisional Mars/Venus borders for prototype play. Separate `purpose: "poc"` maps now load through `DataService` and provide ordinary founding reach plus globe display/picking. This is valid POC geography and may support implementation/build verification; it does not approve production geography, regional area/capacity authority or release eligibility.
- **Mock geography and size loading, 2026-12-13:** replaceable `purpose: "mock"` maps and their complete region files load through a separate immutable `DataService` catalog. Strict phase/star, manifest-path, geometry, graph and roster checks run before publication; a second purpose-preserving catalog derives area/size reads from every region polygon. These reads are valid for POC calculations and plan work while retaining `purpose: "mock"`; they do not become production authority.
- POC ordinary surface/marine founding, two-step atmospheric cloud reach, singleton pending-root protection, and Venus surface/marine descent preview/commit reach validation are active on explicitly provisional AI geography. Plan02's POC implementation scope is complete; funding/chronology and the coordinated v6 runtime remain owned by later plans. Human-authored production geography is a release replacement only. No production approvals inferred.
- Verification: **54 focused suites / 634 tests**, **274 full suites / 1,946 tests**, production build and editor diagnostics passed. Browser verification unavailable; no external harness used.
- Source-based handoff: [02-handoff.md](02-handoff.md). Next: [03](03-population-focus.md), pure positive-star/population-allocation kernels before gated state integration.

## Goal

Every region remains inspectable. Founding eligibility uses authored adjacency only; later ordinary settlements are within two steps of any existing ordinary regional settlement, including Pioneer. No strategic leap or distance discount.

**Addendum 2 reconciliation:** [10-A](10-a-region-area-contracts.md) owns spherical area of
these same mapped boundaries; [10-B](10-b-region-size-catalog.md) owns complete stable normalization
groups. Both were implemented after this Plan02 handoff. Plan11 consumes the same footprints;
size cannot alter authored adjacency or add reach bonuses.

## Slice 1 — graph and characteristic rules

- **Atmospheric reach approved 2026-11-25:** author a separate cloud-settlement atmospheric
  region/site adjacency graph. First founding can use any otherwise eligible site; later founding
  is within two atmospheric-region steps of an existing aloft cloud settlement. Ordinary settlements
  cannot anchor atmospheric reach; pending cloud projects cannot anchor it either. Apply analogous
  single pending-root protection. Geometry/placeholder coordinates never invent these edges.
  The AI/POC Venus map may supply provisional site links during implementation; human-authored
  geography remains a release replacement, while coordinated runtime integration remains in scope.
- Replace [region availability](../../../../src/app/core/systems/colonization/colonization-region-availability.ts) with separate all-region lookup and `getRegionFoundingEligibility()` read APIs. New focused colonization-reach.ts module owns bounded BFS over validated neighbour IDs.
- Zero ordinary settlements means any otherwise eligible, unoccupied region can be first. Cloud, Terminator, outposts and **pending founding** are not ordinary anchors. Pending founding/descent reservations still prevent duplicates.
- Prevent several distant pending projects all claiming unrestricted “first” status: reserve exactly one pending ordinary network root (founding or first descent) atomically. Until it becomes an ordinary settlement, other root attempts wait with a specific pending-root reason; pending projects do not become reach anchors. Once complete, other requests use normal two-step reach. If product wants concurrent root projects instead, require explicit approved completion/launch revalidation with retained allocations, never independent distant roots.
- Remove strategic leap, non-Pioneer restriction and adjacency cost/duration multipliers from [action economy](../../../../src/app/core/systems/colonization/colonization-economy.ts), [service evaluation](../../../../src/app/core/systems/colonization.service.ts), request/result types and debug UI.
- The same function validates ordinary founding and cloud descent in [Venus transitions](../../../../src/app/core/systems/colonization/venus-settlement-transition.service.ts). Revalidate at authoritative commit; disable with a specific typed reason, never hide unreachable regions.
- Centralize current/projected characteristics in one pure resolver. Rename `livabilityStars` to `habitabilityStars` directly in current JSON/models/callers; no legacy aliases. Habitability is housing/growth suitability, not breathable air.
- Preserve [projection resolver](../../../../src/app/core/systems/colonization/colonization-projection.ts) real phase/choice/path precedence. Player-facing Current/Water/Life/Green concepts map to approved real milestones, not fabricated new terraforming IDs or blindly relabelled stages.

## Slice 2 — split map content and geometry

- Preserve [Mars manifest](../../../../public/data/colonization/mars-regions.json); its four files contain 14 regions. Expand only with authored/approved geography. Include optional anchor hints, not forced first locations; Jezero/Deuteronilus are suggestions, not automatic additions without content authoring.
- Split [Venus inline regions](../../../../public/data/colonization/venus.json) into a Venus manifest and focused regional files. Add surface/coastal/shallow/deep-water categories and explicit adjacency crossing those categories.
- Proposed data modules: geography manifests plus per-region-family JSON, cloud-sites.json and special-sites.json. Approx. 50 regions/planet is a planning target, not a minimum or exact-count validator.
- Geometry contract: stable boundary ID, GeoJSON-style Polygon/MultiPolygon coordinates in **longitude, latitude** order (degrees), closed exterior rings and optional holes, plus an interior anchor point for labels/settlement marker presentation. Support explicit dateline splitting/polar conventions; do not assume GeoJSON geodesic behaviour from a planar rasterizer. Neighbour graph remains separately authored and authoritative. Geometry never computes gameplay reach.
- Author boundaries over an unwrapped 2:1 planetary reference map aligned to the actual globe surface. Draw/edit shared edges once and export geographic coordinates; hand-authored small polygon fixtures are sufficient for the first slice. No full Angular map editor, GIS tool dependency or procedural map generation is required by this plan. A future authoring editor is separate scope.
- Separate geometry from regional properties by stable region ID: display name/subtitle, environment category, explicit neighbours, current/projected characteristics, biome/coastline and optional anchor recommendation. Center/anchor is not a distance/reach rule or a restriction that settlers must occupy a predefined point.
- Mask generation belongs to 11. It derives CPU region IDs plus GPU region-ID/boundary textures from these same rings; no separately authored mask image, saved texture index or alternative click polygon definition. Texture slot IDs are deterministic per loaded map and resolve back to stable authored region IDs.
- Minerals are fixed per ordinary land region; Fertility/Habitability evolve through authored projections. Underwater effective Minerals is zero and Mining forbidden. When a region changes environment, report the zero-mineral exception explicitly; do not pretend sea-floor potential remains usable mining output.
- Correct Aphrodite's submerged Minerals 3 before underwater mining becomes available. Do not silently zero every surface projection and remove the earlier region's land potential.
- Remove [Mars inundation conversion](../../../../src/app/core/systems/colonization/colonization-inundation.ts). D7 governs future inundated anchors; do not replace with population loss, auto-relocation or an underwater model.

### Optional first-settlement recommendations

- Add optional authored recommendation metadata: short strategic/narrative reason, display order and applicable planet/profile/path. No hardcoded region names or recommendation copy in TypeScript; no automatic weighted “best location” score or focus selection.
- GDD Mars candidates are Arcadia Planitia, Deuteronilus Mensae, Jezero Crater and Hellas Planitia. Include only candidates actually authored into the approved map, with their stated trade-offs; do not manufacture missing regions solely to fill a four-entry list. Venus suggestions need authored approval, not copied Mars logic.
- Recommendation is explanatory metadata, not extra eligibility, cost modifier, exclusive founding site or optimal-choice promise. Panel/renderer combine it with actual current eligibility; locked suggestions remain inspectable with reasons and never become eligible through a badge.
- First-foundation guide from 10 uses this list and 11 renders an optional badge/outline at the region anchor. The entire region remains selectable; a badge is not the old candidate circle in disguise. Dismissing recommendations changes only transient UI presentation.

## Slice 3 — catalog validation and read adapters

- Extend split validators from 01: duplicate IDs, symmetric references, missing/self/repeated edges, finite boundary coordinates, closed/nondegenerate/non-self-intersecting rings, valid holes/multipolygon pieces, interior anchors and current/projection permissions/cloud/POI references. Adjacent geometries must share authored edges consistently; unexpected overlaps/gaps are authoring errors, not silently auto-fixed geography. Intentional unassigned areas are explicit and non-foundable.
- Validate recommendation references/profile applicability/order and nonempty explanatory copy. Missing optional metadata is valid; unknown suggested region IDs are not.
- Report disconnected graph components for author review. Never auto-connect or synthesize neighbours; current validator's fail-fast behaviour can remain until reviewed disconnected components are deliberately allowed.
- Update [projection facade](../../../../src/app/core/systems/colonization-projection.service.ts), [UI selection](../../../../src/app/core/services/colonization-ui-state.service.ts), [panel state](../../../../src/app/features/planet-panel/colonization/colonization-panel-state.service.ts) and renderer read adapters to consume eligibility separately from selection.
- D8 may later choose visual parent edges. Do not persist a theoretical dense adjacency-to-settlement network in this step.

## Tests / completion

- Extend [reach specs](../../../../src/app/core/systems/colonization/colonization-region-availability.spec.ts), [projection specs](../../../../src/app/core/systems/colonization/colonization-projection.spec.ts), [unlock specs](../../../../src/app/core/systems/colonization/colonization-unlock.spec.ts) and data validation coverage.
- First arbitrary eligible region; one/two steps pass; third fails; empty intermediate allowed; Pioneer anchors count; pending/outpost/cloud/Terminator anchors do not.
- Repeated stale submissions cannot occupy one region twice; first descended cloud establishes network anywhere, subsequent descent shares two-step rule.
- Simultaneous distant founding/first-descent requests cannot bypass reach via multiple pending roots; pending root survives save/load and is released only by approved completion/edit semantics.
- Land/coast/underwater chain works; zero-mineral underwater cannot mine; Mars has no underwater action or automatic conversion.
- Selecting unreachable or missing-projection regions is read-only; changing projection never changes state/time/eligibility based on actual conditions.
- Geometry fixtures cover concave regions, holes, islands, shared edges, dateline/poles and intentional unassigned areas. Recommendation metadata cannot change reach/focus/affordability and cannot reference unauthored candidates.
- Full catalogs load; build/focused/full tests green under shared verification contract.

## Not owned here

Final artwork, boundary rendering, connection topology, economic costs, underwater star minima or unapproved Mars survival rules. If map policy blocks a case, stop that authoring slice and report D5/D7; do not invent eligibility to make a test pass. Update smallest data/planet-panel maps.