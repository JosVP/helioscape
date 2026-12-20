# Plan 11 handoff — POC complete

## Current status — 2026-12-17

Plan 11 is complete for POC plan closure. The user blind-approved the remaining visual and
device checks for now; this is not evidence that they passed. The user's full playthrough and
feedback may reopen these items. Use the [playtest checklist](playtest-items.md) for the manual
checks and [TODO.md](../../TODO.md) for release work and technical compatibility follow-up.
The provisional maps, atmospheric sites and route are not approved production content.

## Implemented

- Provisional Mars/Venus geography supplies masks, picking, hover/selection and prototype founding
  reach. Mars has 50 provisional regions with inherited gameplay tuning; neither map is approved
  production geography or area/capacity authority.
- CPU masks are cached per immutable planet map and released with the controller; active GPU textures
  are disposed on unbind, including material removal or replacement. An unchanged frame is
  reconciled when its planet mesh or material changes. Region picking excludes nearer visible
  depth-writing scene meshes, considering the intersected face's material rather than other
  materials on the same mesh.
- A drag completed between animation frames preserves its rotation and freezes automatic spin.
- Candidate circles are removed. Ordinary settlement markers scale continuously with population.
  Local night-light intensity scales logarithmically and updates with planet rotation and lighting.
- Mars has provisional optional suggested-start badges and a dismissible list. Reach styling dims
  unreachable regions while keeping them inspectable. A separate compact texture changes only
  with reach/suggestion state; the shared shader uses eight texture samplers.
- The global city-light texture remains enabled while local lights use premultiplied maximum
  blending, avoiding additive overlap without another sampler. Brighter background pixels can
  obscure local lights; a controlled overlap check is recorded below.
- Surface/marine settlements have depth-tested ordinary links resolved from the provisional graph:
  direct and two-step pairs, excluding shortcuts through an occupied intermediate on any shortest
  route. Selection highlights incident edges. Topology changes rebuild geometry; population and
  selection changes reuse it. Ordinary, cloud and Terminator lines draw after the transparent planet
  while retaining depth testing, so the globe cannot paint over visible links and still hides links
  on its far side. Ordinary markers share their network endpoints' radius. Marine settlements
  contribute local night lights without drawing a land footprint.
- Venus cloud markers and dotted links resolve saved `siteId`s against prepared atmospheric-site
  positions and adjacency. Display positions remain stable when record order or another settlement
  changes. The prepared site data is still placeholder POC content and does not authorize founding,
  supply, transport or atmospheric gameplay reach. Cloud links follow the same changing altitude as
  their endpoint markers. The provisional Plan08 route contract drives the Terminator route line
  and year-derived moving marker; final human-authored route and safety approval remain release gates.
- Region overlays now composite after day/night shading and global city lights. Unreachable dimming
  precedes boundary, hover and selected overlays, with additional dimming of hover/selection so an
  unreachable region remains visibly distinct from a reachable one.
- Cloud, marine and Terminator markers use distinct replaceable placeholder SVG glyphs. Cloud marker
  hover and selected scaling preserves its rotated shape. Marine marker labels identify the city
  rather than describing it as an empty candidate.
- Globe and badge selection preserve a selected Venus settlement while choosing a region. An explicitly
  selected region takes precedence over the settlement's current region for the globe highlight.
  Elevated markers remain visible beyond the surface horizon until the globe actually occludes them.
- Timeline revision changes clear transient globe selection, hover, projection and dismissed guidance
  while retaining the active planet and tab.
- The Venus panel can now start the existing funded Terminator base command. It shows the full
  Mercury cost and package fabrication work, keeps route safety authoritative in the root command,
  and reports a rejected request without claiming construction started.
- Colony surfaces, lights, networks and projected markers now reconcile after the current planet
  transform and lighting are updated, but before that frame is rendered.

## Follow-up outside POC closure

The checks below are targeted evidence, not exhaustive coverage of every region, zoom, device or
long session. A physical eight-sampler GPU and longer representative-device resource monitoring
were unavailable. Release geography, route and asset replacements remain separate work. Outpost
POI release validation remains with Plan 12.

## Verification

Another isolated browser check found a drawing-order bug: five of 12 sampled Terminator route
sections disappeared when rotated to the front because the transparent globe was drawn over them.
Ordinary links, cloud links and the route now draw after the globe while keeping depth tests enabled.
After the fix, all 12 isolated route samples changed front-side GPU pixels and none changed back-side
pixels; WebGL reported no error. Four sampled cloud dashes appeared on the front and disappeared
behind the globe; four other samples fell in the intended dash gaps. Focused network tests passed
**2 files / 11 tests**. A subsequent isolated Mars retry compared five sections of one ordinary link:
all five changed 29–34 pixels when facing the camera and none changed pixels behind the globe.
The link used its normal drawing order and depth test. This is a targeted check on the available
device, not exhaustive visual or hardware coverage.

Latest controlled browser checks used the isolated preview, not the normal game. Overlapping a local
Mars light with a global-texture light at night produced 67 overlapping pixels on a renderer without
antialiasing; none exceeded the brighter individual light and WebGL reported no error. Antialiased
pixel averages can exceed either separately rendered image, even though the blend equation is MAX;
this is not evidence that a natural game phase has been visually approved.

A selected unreachable Olympus region initially had the same night pixel colour as a reachable one.
After the shader fix, unreachable read `[130, 103, 62]` versus reachable `[144, 115, 70]`; the
unselected unreachable pixel read `[19, 2, 1]`. Forced daylight also produced distinct colours for
all three states, with no WebGL error. A controlled boundary check changed 85 pixels for both
near-settlement and suggested styling, and those styles differed from one another. These are targeted
GPU checks, not exhaustive playtesting.

Screenshots at two Venus rotations showed route arcs and Horizon on an arc; they do not show every
segment. The linked Venus surface shader used exactly eight active texture samplers on a WebGL2
device supporting 16, with a 16384 maximum texture axis. This establishes the shader's sampler count,
not compatibility with an actual eight-sampler device.

On the focused Mars globe, an eight-mask-pixel-wide section of Arabia resolved to the same region on
the CPU and GPU: choosing its correct region changed 20 pixels in a 5×5 sample compared with choosing
another region, without a WebGL error. This is one narrow section at the current focus zoom, not every
small region or supported screen/device.

The full suite passed **532 files / 4,269 tests**, including a new repeated canvas-listener cleanup
test. The production build passed with the existing POC geography notice and settlement-detail style
budget warning. Tests reported the existing jsdom canvas warnings.

### Earlier verification history

The following entries describe what was known at each checkpoint. Their open-status wording is
historical; see the current status above.

2026-12-17 continuation: a normally founded Syrtis settlement produced local night lights in Mars
Overview. Hiding its light points changed 230 pixels in a 20×20 GPU readback, with a maximum channel
difference of 80 and no WebGL error. The global city-light intensity was zero in that game phase, so
this does not verify overlap or visual quality. An attempted overlap check later returned no usable
sample after the preview unexpectedly returned to a fresh game; the reason is not established.

At year 12244, Horizon stayed at the same screen position for 1.5 seconds while paused and after
loading isolated slot 3. During normal time progression its marker moved between years 12398 and
12399. A route geometry test now checks marker alignment for 101 years, including the closed seam;
**1 file / 7 tests passed**. The full route's appearance and marker movement along it still need
visual review.

On the available WebGL2 device, four targeted Mars GPU samples at longitudes ±179.8° and latitudes
±89° highlighted for their CPU-resolved region and not for an incorrect region, without WebGL
errors. This supplements the earlier 54 samples, not exhaustive seam/pole/zoom parity or a test of
an eight-sampler device. Five Mars/Venus focus cycles returned to 92 geometries and 46 textures;
three quit-to-title cycles released renderer counts from 79 geometries and 44 textures to zero.
This is not a full performance benchmark or a listener-leak audit. Selected unreachable Olympus
and nearby Borealis reach state were observed, but other style combinations remain unverified.
The full suite passed **531 files / 4,268 tests**, production build passed with the existing POC
geography and settlement-detail style-budget warnings, and `git diff --check HEAD` passed.
The isolated preview server was stopped. Its copied workspace and isolated browser slot 3 remain
available for continuing verification; the normal `localhost:4200` game was not changed.

2026-12-17 continuation: an isolated preview copy with only `crashEuropa` disabled used the normal
unspun Venus opening, debug-accelerated cooling and the live panel to fund Horizon. All three
packages arrived and construction completed in year 2126. The Horizon marker and part of the
provisional route appeared on the globe; this does not establish the entire route or its motion
through pause/load. Two cloud cities were also funded and populated through normal gameplay. After
rotating the globe and selecting Ishtar, both cloud markers and the selected dotted connection
appeared. The Terminator relocation button was unreadable against its background; the shared
colonization button style now makes it readable, confirmed in the isolated preview. The normal
`localhost:4200` game and repository debug configuration were not changed.

Another normal Mars founding produced Arcadia and its marker. Overview screenshots after changing
the view did not clearly establish local night lights or their overlap with global lights.
The preview reports WebGL 2, 16 fragment texture slots and a 16384 maximum texture axis. This is not
an eight-slot minimum-device test or exhaustive GPU/CPU seam and pole parity. Night-side lights,
overlap with global lights, region-state readability across zoom and day/night, actual hardware
resource behavior over repeated focus/destroy, and full route/motion checks remain open. The
provisional maps, sites, route and glyphs are not approved release content. The focused panel tests
passed **2 files / 4 tests**, the full suite passed **531 files / 4,268 tests**, and production build
passed with the existing POC geography notice and settlement-detail style-budget warning.

2026-12-17 continuation: a fresh isolated slot also started with Venus already spun. The checked-in
debug configuration has `crashEuropa: true`, so it cannot produce the required unspun route case
without changing that configuration or using another valid scenario. No debug configuration or
`localhost:4200` save was changed. After the same-frame rendering fix, an isolated browser showed
the Mars colonization globe and provisional borders, but the fresh slot had no settlements; this
does not verify local lights. The focused renderer run passed **3 files / 17 tests** and the full
suite passed **531 files / 4,268 tests**. Production build passed with the existing POC geography
and settlement-detail style-budget warnings.

2026-12-17 continuation: reloaded the isolated autosave with two normally commissioned cloud cities.
Both cloud markers appeared together; a selected dotted link segment was visible, but the complete
link between both endpoints was not clearly established in the screenshots. A new Arcadia settlement
was then founded through the normal Mars panel; its marker and selected region appeared, but the
marker covered the area needed to judge local night lights. The isolated autosave advanced; the
normal `localhost:4200` origin was not touched.

The Terminator construction form displayed the full cost and rejected a request on the isolated
spun-Venus game without changing it into a started project. The available save does not satisfy the
unspun, post-cooling route gate, so no valid Terminator route/city screenshot was obtained.
Focused panel and real player-command tests passed **2 files / 10 tests**. Before the final added
integration case, the full suite passed **531 files / 4,267 tests** and the production build passed
with the existing POC geography and settlement-detail style-budget warnings.

2026-12-17: fixed a Terminator city disappearing when no cloud city exists, stale markers when the
focused planet mesh is missing, and stale outpost marker data when changing planets. The focused
renderer run passed **6 files / 29 tests**; the full suite passed **530 files / 4,263 tests**;
production build and `git diff --check HEAD` passed. The build reported the existing POC geography
and settlement-detail style-budget warnings.

On isolated `127.0.0.1:4211`, normal gameplay founded Arcadia and Utopia on Mars. Screenshots showed
their distinct city/agriculture placeholder icons and a visible connecting line, with the selected
region highlighted. This does not verify night lights or the other visual and hardware checks above.
The isolated slot autosaved while time was advanced; `localhost:4200` was not touched.

The live Venus panel had no controls to start a cloud project. A provisional-site form now submits the
existing funded project action and shows component and passenger costs. In the isolated preview, two
projects were funded and their settlers arrived; the cloud marker was visible, but a screenshot did
not show both endpoints or establish the dotted link's appearance. Focused panel tests passed
**3 files / 25 tests**; the subsequent full suite passed **531 files / 4,265 tests** and the production
build passed with the same POC-geography and settlement-detail style-budget warnings.

Latest focused renderer regression: **8 files / 39 tests passed**, covering mask packing/UVs,
controller ownership, pointer picking, surface/network reconciliation, markers, population scaling
and texture binding.

Isolated `localhost:4211` visual check: a fresh Mars game selected Arcadia from the suggestion list;
the screenshot showed the matching candidate-region detail, selected region overlay and
“SUGGESTED START” globe annotation. No settlements existed, so settlement lights and cloud markers/
links remain visually unverified. `localhost:4200` was not touched.

Region-mask regression now compares every packed texel's 16-bit label with CPU resolution at the
corresponding SphereGeometry UV pixel center, including unassigned pixels, longitude wrapping and a
slot above 255. Focused test: **1 file / 9 tests passed**. This verifies the packing and
sample-coordinate contract; actual GPU fragment output parity remains unverified.

Latest continuation on 2026-12-16: focused Venus renderer, surface and persistence tests passed
(**5 files / 44 tests**). Full suite passed (**479 files / 3,971 tests**) and production build passed
with the expected AI/POC geography warning. An isolated browser screenshot confirmed selected Ishtar
region rendering and region detail on Venus. The fresh game had no settlements, so cloud markers,
links and settlement lights could not be visually exercised; seam/pole/GPU parity and lifecycle
performance remain unverified. This is not full browser acceptance. `git diff --check HEAD` still
reports seven existing blank lines at EOF in unrelated colonization files.

Latest continuation on 2026-12-16: full suite passed (**524 files / 4,193 tests**) and production build
passed with the expected AI/POC-geography and settlement-detail style-budget warnings. The approved
isolated `localhost:4211` slot-2 check displayed the live Mars colonization panel and provisional-map
notice, but the save had no settlements; populated markers, local lights, links and eligible-founding
visuals remain unverified. The running simulation advanced its isolated autosave; no manual save was
issued, slot 1 and `localhost:4200` were untouched, and the preview was stopped.

Prior continuation on 2026-12-15: focused marker/interaction tests passed (**4 files / 13 tests**),
the full suite passed (**477 files / 3,909 tests**), and production build passed. Role SVG requests
return HTTP 200 on the isolated preview server. Slot 2 remained a fresh 2033 game without settlements,
so role glyphs and local lights could not be visually inspected there; the direct SVG browser view was
blank because the VS Code browser preload failed. `localhost:4200` was not touched. Focused
`git diff --check HEAD` for the marker slice passed; repository-wide diff check still reports eight
EOF blank lines in unrelated already-modified files.

Earlier full suite: 423 files / 3,607 tests passed; production build and `git diff --check HEAD`
passed after the research chronology change. Focused Venus route tests also passed earlier. The latest
prerequisite slice dates skipped research completions at each track's first due year, orders them
chronologically, preserves that year for tech-triggered terraforming choices, and persists phase
completion years. It does not close 05A's historical-input or shared-coordinator gates.
An isolated browser run
confirmed region rendering, an unreachable region's blocked founding, and founding a second
settlement. Its network line and local night lights were not visually confirmed. The prior
texture-update warnings did not recur in the observed run after removing a premature texture upload.
Venus provisional notices, cloud projects, a cloud marker and a dotted line were observed on the
isolated origin. A region click preserved a synthetic selected cloud settlement and updated the
region. The synthetic state did not pass save validation; this check does not verify saving.
Both link endpoints and the Terminator route were not visually confirmed; focused tests cover their
marker/geometry alignment. A rotated and zoomed raycast fixture also checks the picked region against
its packed texture label. On one WebGL2 device with 16 fragment samplers, 54 Mars samples across
three rotations and two camera distances highlighted for their CPU-picked ID and remained unchanged
for an incorrect ID. These covered 21 regions, not exhaustive seam, pole or minimum-GPU parity.
Placeholder glyphs and cloud hover scaling have focused component tests but have not yet been visually
checked with a populated city. A later isolated browser run founded a Mars settlement and rendered
the globe, but did not establish visibility or pixel correctness of its local night lights.
The latest continuation used a separate `127.0.0.1:49167` origin, never `localhost:4200`.
After reloading the isolated app, its in-memory test progress reset; a fresh provisional Arcadia
founding completed and reached 10,782 residents. A built-in screenshot confirmed provisional
geography on the globe, but did not clearly show the settlement marker or local night-light
emission. This is not a visual acceptance pass. The preview server was stopped afterward.
