# 11 — geographical borders, population markers and selected links

**Owner:** developer for renderer, ui-ux-specialist for visual review. **Depends on:** [02](02-geography-reach.md), [07](07-venus-environments.md), [10](10-colonization-ui.md). **Gate:** D8 approved visible network topology/palette; approved geometry. Terminator rendering depends on 08.

**Status — 2026-12-17:** Plan 11 is complete for POC closure. The user blind-approved the
remaining visual and device checks, pending the [playtest checklist](playtest-items.md); this is not
a claim that those checks passed. Production geography, artwork and technical compatibility follow-up
remain separate release work in [TODO](../../TODO.md). See the [handoff](11-handoff.md) for evidence.

**Historical execution order:** finish [10-A](10-a-region-area-contracts.md), [10-B](10-b-region-size-catalog.md),
[10-C](10-c-population-production-scale.md), [10-D](10-d-region-scale-ui.md) and
[10-E](10-e-reconciliation-validation.md) before starting this plan. Read their executor handoffs
plus source. E admitted renderer **preparation**, not live release. The later POC runtime cutover is
active; final maps and sites remain release work. Use the same authored mapped longitude/latitude footprints as the
spherical-area kernel; CPU/GPU mask pixels never define gameplay area or normalization medians.

## Goal

**Preparation gate passed 2026-12-11:** A–E analytical geometry/group/capacity/economy/UI parity,
immutability/cache and authority regressions validated; [10-E handoff](10-e-handoff.md).
10 new suites / 76 tests, full 409 suites / 3,533 tests and production build passed.
Proceed against labelled synthetic immutable footprints; this does not approve final geography,
live funding/chronology/save cutover or CPU/GPU mask parity. Browser visual verification unavailable.

Visible irregular geography on the existing focused globe, amber population-scaled markers with role icons, selected direct links and logarithmic night lights. No permanent tile grid, holographic city layer or resource route system.

## Implementation status — POC runtime slice, 2026-12-11

This section records the earlier slice; subsequent implementation, verification and outstanding
device checks are recorded in [the handoff](11-handoff.md).

The 10-E preparation work implemented the geometry-to-mask contract over synthetic footprints: default 2048×1024 scanline
rasterization, arrangement-cell interior-overlap rejection, stable 16-bit region slots, holes and
multipolygons, seam-aware boundaries without a false pole edge, zero for unassigned area, and a
private CPU picking buffer. Mask dimensions stay within the 2048-pixel minimum supported texture
axis.
CPU UV lookup and the packed RGBA8 upload share the tested Three.js `SphereGeometry` longitude and
latitude convention. The shared shader now has one nearest-filtered, non-colour mask sampler with
neutral-by-default style uniforms. A compact, separate reach/suggestion lookup adds an eighth surface
sampler, at the WebGL minimum per-fragment-stage limit. The base-sphere pointer
resolver maps the first visible sphere hit's UV to that CPU buffer and does not click through nearer
occluders.

With explicit user approval, a separate `purpose: "poc"` Mars/Venus map set now loads and validates at
startup. The live Orrery binds map masks to the existing planet shader, supports region hover and
selection through CPU picking, clears owned textures on mode/map changes, and uses authored anchors
for settlement markers. Surface/marine founding uses the provisional map's two-step reach graph;
adjacency does not change cost or duration. These rough footprints are temporary gameplay prototypes,
not approved production geography or Plan10 area/capacity authority.

Ordinary settlement markers now scale continuously with population, and local night lights use a
bounded logarithmic population function. Ordinary surface/marine network edges use the approved
two-step rule and highlight edges connected to the selected settlement or region. Network geometry
is reused across selection and population updates. Candidate circles are removed.

Provisional Mars suggestions show in the panel and as globe badges and boundary emphasis until
dismissed or first founding. Reachable neighbors have stronger boundaries; out-of-reach regions
are dimmed but remain inspectable. The global city texture remains enabled alongside local settlement
lights; premultiplied maximum blending prevents additive overlap without another surface sampler.
Local lights can be obscured by brighter existing pixels; visual acceptance was later blind-approved.

Venus cloud markers and dotted links now resolve each saved `siteId` against the prepared
atmospheric-site positions and graph, so settlement order/removal cannot move another city.
Those site definitions remain placeholder POC data and do not implement atmospheric gameplay reach.
The provisional Plan08 route contract now feeds the rendered Terminator route and a moving marker
whose position is derived from game year, commissioning year and Venus's solar day. This is POC
presentation only; it does not approve human-authored release geography or route safety. Focused
route/marker geometry and cleanup coverage passes. Distinct cloud, marine and Terminator marker
glyphs remain distinct from roles. Ordinary settlement markers now show one or two replaceable
placeholder role glyphs from live primary/secondary focus records.

Region reach, hover and selection overlays now composite after surface lighting and night lights.
Unreachable dimming applies before and, for highlighted areas, after hover/selection, preserving
readable selected identity without making an unreachable region look eligible.

This historical slice was not release completion. Final authored role icon art, authoritative
atmospheric gameplay reach, production geometry and wider device validation remain separate release
work. The Terminator route uses provisional POC data; human-authored route approval remains a release
gate. See [handoff](11-handoff.md) and [TODO.md](../../TODO.md) for current status.

Verification after this POC slice: **422 test files / 3,587 tests passed** and production build passed.
Built-in browser inspection confirmed provisional Mars borders render with the in-panel notice;
pointer selection was covered by unit tests, not manually exercised in-browser. This does not claim
GPU/picking pixel parity or final-art visual approval.

## Slice 1 — boundaries and inspection

- Replace circular contours with the **authored polygons → generated region masks → existing planet shader** pipeline below. Retire candidate/selected `RingGeometry` contours; no CSS polygons, per-region transparent fill meshes, second globe renderer or permanent hex/grid layer.
- Extend [surface controller](../../../../src/app/features/orrery/orrery-colonization-surface-controller.ts), [surface model](../../../../src/app/features/orrery/orrery-colonization-surface.model.ts) and [marker adapter](../../../../src/app/features/orrery/orrery-colonization-markers.ts) with one immutable per-frame snapshot of map identity, eligibility, hovered/selected region IDs, recommendation visibility and projected overlay flags.
- Subtle baseline borders for all regions; stronger near settlements/selection; dim unreachable founding targets while retaining inspection. Hover slightly strengthens boundary and adds faint fill; click gives persistent selected emphasis. Keep selected identity separate from hover, eligibility, recommendation and forecast state; token-driven visual precedence must not make an unreachable region look eligible.
- Preserve [rotation controller](../../../../src/app/features/orrery/orrery-planet-rotation-controller.ts) freeze/drag/restore and UI-safe click handling. Drag gestures never dispatch a region click; pointer leave clears hover only. Native right-click synthesis must select once; no second contextmenu action.
- Actual selection/eligibility separate from optional forecast overlays. Forecast toggle does not mutate climate, visual final textures or colony state.

### 11A — deterministic mask construction

- Add focused mask-model, geography-to-UV, region-rasterization and boundary-mask modules beside the current orrery helpers, with co-located specs. Suggested contracts: `buildRegionMask()` returns dimensions, exact CPU region-slot buffer, stable-ID lookup and derived boundary buffer; `resolveRegionAtUv()` reads that buffer without GPU readback.
- Use 02's canonical GeoJSON-style rings/properties. Start with a documented 2048×1024 map-resolution baseline (rendering tuning, not gameplay); verify narrow regions at maximum supported zoom and supported GPU limits, increasing resolution only when evidence requires it. No full map-authoring editor in this slice.
- Rasterize filled regions into exact integer labels using deterministic scanline/point coverage rules and sorted stable IDs. Reserve label zero for intentional unassigned area. Support concavity, holes, multipolygons and explicitly normalized seam/polar data. Interior overlap is a validation error; shared-edge tie-breaking is deterministic, never accidental JSON iteration order.
- CPU picking buffer and uploaded ID texture must carry the **same labels**. Do not use antialiased Canvas colour painting, linear interpolation, lossy image decoding or blend-generated RGB values as region identity. An offscreen canvas may assist visual boundary coverage only, not provide a different authoritative picking map.
- Encode labels losslessly in a supported data texture (for example RGBA8 packing), nearest filtering, no mipmaps and no sRGB/color-space conversion. Keep GPU decoding/CPU indexing, wrap and pixel-centre/origin conventions identical. Generated labels resolve to stable region IDs; never persist texture slots in game saves.
- Derive the boundary mask from the same label coverage; use seam-aware neighbours and explicit polar handling. It is a presentation coverage field, not a hand-maintained second map. Uniform/config-controlled outline widths must remain legible across zoom and latitude, without drawing seams through region interiors.

### 11B — material integration and picking

- Extend [shared surface material](../../../../src/app/shared/rendering/planet-surface-material.ts) and [surface shaders](../../../../src/app/shared/rendering/planet-surface-shaders.ts) through focused helpers to bind masks and hover/selection/style inputs. Borders/faint fills composite on the existing sphere: rotation, curvature, depth and hidden-side occlusion remain owned by it. Preserve physical textures, day/night shading, glow, night lights and unlit preview behaviour.
- For supported focused planets in Colonization mode, use the region-ID/boundary masks plus a small per-region style lookup/uniform contract for eligibility/near-settlement/recommendation emphasis. Changing selection or population updates compact style/uniform state, **not the map textures every frame**. Non-colonization views disable this overlay; other shared-material consumers must have explicit disabled/neutral inputs.
- Audit existing sampler/uniform budget before adding texture reads; choose the smallest compatible representation and test supported GPU/browser limits. Don't claim two textures are free on a shader already at its sampler limit.
- Reuse [pointer/raycaster helper](../../../../src/app/features/orrery/orrery-pointer.ts) and existing interaction controller. Raycast the visible **base planet sphere**, take the intersection UV (not cloud-shifted or forecast UV), apply the shared texture orientation/wrap convention and read the CPU region label. No `readPixels()` or GPU picking render pass per hover.
- Match mask UV to actual sphere geometry/material and existing longitude/latitude anchors using a known-coordinate fixture. Don't guess texture longitude sign, vertical inversion or equate scene-world position with planet-local geographic coordinates. UV lookup naturally follows the planet's actual transform.
- Emit only changed `hoveredRegionId`/`selectedRegionId` into transient UI state; Angular panel/tooltips react to IDs and immutable catalogs. GPU highlight uses the same slot lookup as CPU picking. Gameplay commands still revalidate eligibility/reach in services, never from a mask colour.
- Existing settlement/cloud/outpost/Terminator marker interactions take precedence over the underlying region when intentionally clicked; UI overlays and non-planet occluders cannot click through onto the sphere. Clear hover/selection safely on planet/mode changes and timeline reset.

### 11C — replacement markers and suggested-start annotations

- Remove empty candidate-location circles/dots and their clickable-point-only flow. Ordinary geographic targets are the drawn regions themselves. Keep actual amber settlement markers, funded project status and distinct authored special-site markers; not every region needs another permanent central icon.
- Render 02's optional suggestions as a small badge/label at the region anchor plus modest outline emphasis while first-foundation guidance is active. Do not fill suggested regions with a large new colour or reuse an ordinary settlement marker for an unoccupied site.
- Badge/tooltip explains “Suggested start” and its authored reason; it is not a mandatory coordinate or mechanically superior bonus. Badge clicks, region clicks and 10's suggestion-list selection resolve to the same region ID without auto-choosing focus/funding. Explicit list selection may reorient the existing globe to its anchor; respect reduced motion and never move the camera merely on hover/ticks.
- After first founding/root commitment or dismissal, return to normal region/settlement presentation. Unreachable suggestions remain inspectable/disabled for founding exactly like other regions. No invented Venus recommendation roster; show only authored applicable metadata.

## Slice 2 — markers, focus and light scaling

- Update [marker layer](../../../../src/app/features/orrery/colonization-marker-layer.component.ts) and [surface selection](../../../../src/app/features/orrery/orrery-colonization-surface-selection.ts): amber circular ordinary markers sized **continuously** by population; tier has discrete rings/notches/detail; one/two role icons independent of colour.
- Distinct authored cloud-site marker, underwater identity and Terminator linear module marker; research outpost small POI glyph. Do not derive cloud positions from runtime ID hashes or force every special type into an ordinary tier marker.
- Replace age/tier-only light pulses with a pure logarithmic population light function. Night-only lighting remains in existing surface/material ownership; ordinary role markers and global planet night texture must not double-count the same settlement light.
- Reuse [surface builder](../../../../src/app/features/orrery/orrery-colonization-surface-builder.ts), [shared surface shaders](../../../../src/app/shared/rendering/planet-surface-shaders.ts) and approved basic geometry. Do not reintroduce a holographic city layer or expand into miniature detailed city maps.
- Update population/light uniforms without rebuilding region masks or settlement geometry on every tick. Map changes rebuild keyed masks once; settlement topology/material changes rebuild only affected resources. No resource signature omits role/geometry changes.

## Slice 3 — deterministic visible network

- **D8 approved 2026-11-25:** add focused network-edge resolver and renderer modules showing all
  ordinary-settlement pairs within two region steps, except shortcuts through another ordinary
  settlement on a shortest route. A–B–C has A–B/B–C only; retain qualifying branches/loops and draw
  each undirected edge once. Derive from canonical geography/settlements, not a persisted parent tree.
  Recompute on settlement/geography changes, not population ticks.
- **Atmospheric network approved 2026-11-25:** cloud settlements have their own dotted network
  over authored atmospheric regions, using the same two-step/no-intermediate-shortcut edge rule.
  Do not connect cloud sites through the ordinary surface graph or infer adjacency from placeholder
  coordinates. These lines never gate planetary supply sharing; live graph authoring remains pending.
- Selected ordinary settlement highlights its direct connected edges; optional full-network toggle. No all-to-all theoretical reach graph, separate Food/Minerals/Components links or per-resource network computations.
- Cloud automatic network may use a separately approved sparse representation; Terminator route is its own megaproject, not a regional edge. Outposts do not join ordinary network.
- If optional resource pulses are implemented, selected edges only with wheat/ore/cog glyphs and motion setting support. Static links are sufficient; pulses are not a delivery simulation.
- Terminator route/city position reads 08's pure authored route output; no renderer-side gameplay speed/latitude decisions.

## Lifecycle and performance

- Existing Orrery owns RAF; read all signals once into frame locals at callback start, no getters halfway through rendering. Freeze/hidden modes preserve selection while respecting existing visibility/RAF lifecycle.
- Build/cache mask buffers per immutable map identity; renderer owns bounded GPU texture lifetime (only active supported worlds as needed). Avoid duplicate masks per settlement, tooltip or frame; retain CPU picking buffers only with a clear map/cache owner. ~100 regions and limited markers need no workers or external geo library unless a demonstrated requirement warrants one.
- Dispose owned geometries/materials/textures/labels/listeners/observers on route/world/controller destruction through [disposal helpers](../../../../src/app/features/orrery/orrery-colonization-surface-disposal.ts) and [orrery disposal](../../../../src/app/features/orrery/orrery-disposal.ts).
- Tokens feed renderer palettes through [style config](../../../../src/app/features/orrery/orrery-style-config.ts). Preserve existing contrast/readability/scaling/reduced motion; no broad a11y framework.

## Tests / acceptance

- New pure polygon rasterization/UV lookup/boundary-mask/population-light/network tests plus existing orrery colonization controller/marker/material/disposal specs. Known-label pixel fixtures assert lossless GPU packing/decoding and CPU/GPU UV conventions; never substitute a separately implemented picking polygon test for parity.
- Dateline/polar shapes, front/back hemisphere occlusion, selected unreachable region, transition region ID selection, dense authored map and planet-switch stale selection.
- Concave rings, holes, islands, edge ties, seam wrapping, unassigned label zero and malformed overlaps; no phantom IDs from filtering/antialiasing. Known lat/longitude fixture aligns borders, region picking and settlement anchors after rotation/zoom.
- Hover leaves selection/draft intact; click selects anywhere within the region; drag doesn't select; marker/UI/foreground occluders block accidental underlying picks; right-click produces one selection only. No candidate circles remain, while actual settlement and special markers still work.
- Suggested badge/list/globe identity agrees, recommendation metadata changes no eligibility, dismissal/first founding restores normal emphasis, and no automatic region/focus/camera choice occurs. Day/night hover/selected/dim/recommended visual states remain readable and distinct.
- Shared planet previews/non-colonization views keep overlays disabled; masks rebuild only on map changes, texture memory stays bounded and owned textures dispose on controller destruction. No per-frame rasterization/GPU readback or sampler-budget overflow.
- Population continuously changes size/light below and above tier boundaries; discrete tier glyph changes only at threshold; role icons independent of colour.
- Approved deterministic local topology: all qualifying links visible, no shortcut through an
  intermediate settlement; test chain/branch/loop and equal-shortest-route cases. Cloud/Terminator/
  outposts excluded from ordinary adjacency as appropriate.
- Reduced motion disables optional pulses; pause/load preserve year-derived route/visual position; repeated focus/destroy does not leak resources or listeners.
- Build/focused/full tests. Built-in screenshots and manual day/night/rotation checks when available; no TEMP browser harness. Update orrery domain map.

## Assets / exclusions

Reuse 10's 32×32 role/type SVG placeholders. Authored region geometry is required data, not fabricated final artwork; placeholder biome forecasts remain clearly marked. No per-region final illustrations, grid, resource routes or physical link construction UI.