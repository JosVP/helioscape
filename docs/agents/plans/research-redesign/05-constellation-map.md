# Plan 05 — Connected constellation map

**Depends on:** Plan 02's stable node/gate contract. **Exit:** players can trace why a research
project is available and what it opens. Presentation owns no gameplay, unlocks or effects.

**Status:** Implemented. All current nodes appear in a single map with five science clusters and
three tier bands. The dossier uses live gate checks and links to real prerequisites and dependent
projects. Overview and cluster framing leave the inspected node selected. No gameplay or save
changes. Selecting a node or following a dossier link does not pan or zoom; the zoom label remains
an explicit center-on-selection control. Automated map and research checks cover framing, scaled dragging and world milestones;
an in-game visual pass at the largest UI scale remains outstanding.

## 05A — Authored topology with truthful links

- [Research layout model](../../../../src/app/core/models/research-layout.model.ts),
  [layout data](../../../../public/data/research-layout.json) and
  [catalogue](../../../../src/app/core/services/data/research-data.catalog.ts): keep authored
  hex coordinates and add science-cluster membership/labels. Sketch the five proposed clusters
  with the three tier bands and validate membership, unique coordinates, valid IDs and layout
  coverage for all playable nodes. Review membership, framing and readable link crossings
  before committing final coordinates. Planet is contextual metadata, not a separate tree.
- [Hub presenter](../../../../src/app/features/research-hub/research-hub-presenter.ts),
  [view model](../../../../src/app/features/research-hub/research-hub-view.model.ts) and
  [map geometry](../../../../src/app/features/research-hub/research-hex-map/research-map-geometry.ts):
  derive edges from authored logic, never from adjacency. Distinguish hard prerequisites,
  labelled alternative knowledge (explain “either”), milestone/world-gate badges and dotted
  non-functional influence. For example, when Stellar Engine Engineering actually ships,
  both Fusion Drives and Molecular Fabrication connect directly to it, not to each other.
  No filler, placeholder gates, false symmetry or numerical knowledge-transfer bonus.

## 05B — Navigation and dossier

- [Hex map](../../../../src/app/features/research-hub/research-hex-map/research-hex-map.component.ts),
  [layout editor](../../../../src/app/features/research-hub/research-hex-map/research-layout-editor.ts),
  [hex tile](../../../../src/app/features/research-hub/research-hex-tile/research-hex-tile.component.ts)
  and their templates/SCSS: cluster navigation with safe panning/zoom, selected prerequisites
  and downstream highlights across clusters; action, project and milestone markers stay distinct.
  Keep debug export aligned with current shape. No new event subscriptions or animation loop
  unless the existing lifecycle owns cleanup. Scope style changes to the map and use tokens.
- [Details presenter](../../../../src/app/features/research-hub/research-hub-details.presenter.ts)
  and [node details](../../../../src/app/features/research-hub/research-node-details/research-node-details.component.ts):
  show Capability / Applied Improvement / Culture or Discovery, actual blockers, timing,
  and paid installation vs acquired knowledge. Preserve navigation, `New`, research progress,
  modal layering and Settings scaling. Only the shared command can start research; achievements
  and findings never show a research CTA. Reuse approved icons and follow the asset plan of
  the release that introduces a new node.

## Verification

- Extend geometry/presenter and hub specs for cross-cluster and alternative edges, absence of
  fictitious links, live action/milestone states, and selection persistence. Add a layout-data
  failure test for collision or omitted playable node.
- Run `npm test -- --watch=false --include='**/research-hub*.spec.ts' --include='**/research-map-geometry*.spec.ts' --include='**/data-service-research.spec.ts'`;
  include editor tests when touched. Build. Inspect cluster edges, selection highlight, pan/zoom,
  planet labels, and usable inspector at supported high UI scale. Existing native-game input
  rules and motion/contrast preferences stay intact.
