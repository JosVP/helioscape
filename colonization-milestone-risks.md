# Colonization Milestone 6 Risks

## Balance coverage remains provisional

Automated scenarios compare equal-population openings over 100 game years and prove different
Industry, Self-Sufficiency, growth, and engineered-support winners. They do not simulate the full
Mercury production queue, terraforming component demand, Dyson investment, or player timing. A real
campaign may expose a resource bottleneck that makes one route stronger than formula-level tests show.

## Mars choice-specific projections are not represented

Current projection schema keys Mars regions by terraforming phase, not by the Phase 1 intervention
choice. Orbital-laser surface damage and polar-nuclear access/radiation consequences therefore cannot
produce separate regional projection records. Authored values use the common physical phase targets.
Adding choice-specific projection variants would require a deliberate schema and lookup extension.

## Hellas settlement continuity after submergence

Hellas correctly projects `future_coast` in Magnetic Protection and `submerged` from Water Delivery.
Current colonization simulation does not convert, relocate, or retire a pre-existing surface settlement
when its region submerges. The UI warns the player through surface state and engineered-habitat flags,
but a later milestone needs an explicit inland-sea settlement transition if this route should remain
fully playable after flooding.

## Conservation tension is authored, not yet a policy choice

Arcadia, Borealis, Argyre, and Hellas expose protected edges and real Biosphere ecosystems. This creates
visible expansion tension without an abstract Ecology score. Current systems do not yet ask the player
to protect, integrate, or heavily develop those ecosystems, so conservation has no economic consequence.

## Strategic leaps use one global premium

The graph has four explicit leap targets and blocks the simultaneous-first-colony adjacency exploit.
All leaps still use the same `1.75` connection cost multiplier because the current schema has no
edge-specific cost. Fine-grained route costs would need authored edge data, not TypeScript exceptions.

## Projection changes are phase-stepped

Region values switch by current terraforming phase. They do not interpolate with phase progress, even
though planet environment and renderer values can change continuously. This is consistent with the
current projection API but may make a late-phase settlement estimate feel abrupt.

## Small-screen marker review is incomplete

Manual debug review covered 1024×1024 at current and Biosphere projections, front/back rotation behavior,
selection contours, pending founding, pioneer filtering, and established adjacency. Candidate labels now
appear only on hover, focus, or selection. Narrow phone-sized layouts were not reviewed; marker cores stay
separated by authored angular bounds, but HUD overlap may still need device-specific tuning.
