# Colonization Milestone Risks

Known residual risks after Colonization Milestones 2 and 3. This file records risks only; deferred
implementation work remains tracked in `docs/agents/TODO.md`.

## Gameplay and Content

- Mars contains a small authored vertical slice, not a complete regional map. Adjacency balance,
  strategic-leap pricing, and regional value may change when more regions are added.
- Current founding costs, establishment durations, growth values, development thresholds, and regional
  projections are provisional. Wider progression and economy testing may require rebalance.
- Only one development threshold is proven end to end. Later consolidation stages may expose pacing or
  resource-scaling issues.
- Growth curves, Self-Sufficiency, and notification cadence are not final.
- Venus projection data is path-aware, but Venus settlement transitions and cloud gameplay remain outside
  current scope.

## Projection System

- Projection overlays are compact marker rings. They prove future coastline and submergence states but do
  not show exact geographic boundaries or persistent surface footprints.
- Region projection coverage is authored manually. New terraforming phases or path variants require matching
  colonization data; missing entries intentionally appear as unavailable instead of falling back.
- Coast and submergence validation checks authored order and flag consistency, not physical terrain or water
  simulation accuracy.
- Projection selection is transient UI state. It is intentionally absent from saves and resets when region,
  planet, terraforming path, or Colonization mode changes.

## Rendering and Interaction

- Marker overlays use the existing orrery projection loop and DOM layer. Large future region counts may need
  visibility culling, clustering, or performance work.
- Markers represent stable latitude/longitude anchors, not persistent decals or region polygons.
- Headless verification covered selection, paired values, phase changes, and a coastal overlay. Full manual
  checks across all camera angles, zoom levels, day/night boundaries, and supported display sizes remain useful.
- Keyboard and screen-reader behavior is implemented through native buttons and ARIA state, but broader
  assistive-technology testing has not been completed.

## State and Compatibility

- Projection lookup is read-only and does not alter serialized gameplay state. Future code must preserve this
  boundary and avoid copying projected values into runtime regions or settlements.
- The development save schema has no migration support by design. Schema changes may require discarding local
  development saves.
- Colonization commits are atomic in current service paths. New commitment types must keep validation before
  all settler reservations and Mercury deductions.

## Testing and Tooling

- The full test suite passes, but jsdom reports existing `HTMLCanvasElement.getContext()` warnings because the
  optional canvas package is not installed. Current tests do not treat these warnings as failures.
- Browser verification used the debug flow and authored test state. It does not replace a full playthrough from
  a fresh save through every unlock path.
- Temporary Angular dev-server log files may remain locally if sandbox permissions prevent stopping the spawned
  process. These files are verification artifacts, not product risks, and must not be committed.
