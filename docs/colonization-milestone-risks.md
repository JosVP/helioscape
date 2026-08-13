# Colonization Milestone Risks

Known residual risks after Colonization Milestone 5. This file records risks only; deferred
implementation work remains tracked in `docs/agents/TODO.md`.

## Gameplay and Content

- Mars contains a small authored vertical slice, not a complete regional map. Adjacency balance,
  strategic-leap pricing, and regional value may change when more regions are added.
- Current founding costs, establishment durations, growth values, development thresholds, regional
  projections, and surface density tuning remain balance values. Wider progression testing may require
  rebalance without changing deterministic formulas.
- Venus projection data is path-aware, but Venus settlement transitions and cloud gameplay remain outside
  current scope.

## Projection System

- Region contours and footprints use authored angular ellipses, not exact geographic polygons. They may
  need polygonal bounds or overlap resolution when the Mars roster grows.
- Region projection coverage is authored manually. New terraforming phases or path variants require matching
  colonization data; missing entries intentionally appear as unavailable instead of falling back.
- Coast and submergence validation checks authored order and flag consistency, not physical terrain or water
  simulation accuracy.
- Projection selection is transient UI state. It is intentionally absent from saves and resets when region,
  planet, terraforming path, or Colonization mode changes.

## Rendering and Interaction

- DOM markers and Three.js footprints remain separate. Large future region counts may need marker clustering
  plus distance-based footprint detail even though current resources stay compact.
- Back-side occlusion uses the planet depth buffer and front-facing tangent planes. Extreme grazing angles,
  unusual camera near/far planes, or low-resolution displays can still expose aliasing at footprint edges.
- Additive night-light marks prioritize legibility and remain faintly visible on the lit side. Final art may
  need a shader tied to the existing Sun direction if stronger day/night contrast is desired.
- Authored footprint scale, palette, and mark density are programmer art. They need art-direction review on
  every supported display size before production lock.
- Keyboard and screen-reader behavior is implemented through native buttons and ARIA state, but broader
  assistive-technology testing has not been completed.

## State and Compatibility

- Projection lookup is read-only and does not alter serialized gameplay state. Future code must preserve this
  boundary and avoid copying projected values into runtime regions or settlements.
- The development save schema has no migration support by design. Schema changes may require discarding local
  development saves.
- Surface reconciliation relies on immutable GameState records. In-place settlement mutations would bypass
  reference-based update suppression and violate the existing state-service contract.
- Colonization commits are atomic in current service paths. New commitment types must keep validation before
  all settler reservations and Mercury deductions.

## Testing and Tooling

- The full test suite passes, but jsdom reports existing `HTMLCanvasElement.getContext()` warnings because the
  optional canvas package is not installed. Current tests do not treat these warnings as failures.
- Unit resource counts and dispose spies prove controller ownership, not browser GPU-driver reclamation. A
  long-duration browser memory profile remains useful once the full Mars roster and final textures exist.
- Browser verification through authored debug state does not replace a full playthrough from a fresh save
  through every unlock, threshold, save/load, and phase path.
