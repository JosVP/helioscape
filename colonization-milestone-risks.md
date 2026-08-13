# Colonization Milestone Risks

## Milestone 8 risks

- No dedicated marine-habitat research node exists. Marine and terrestrial conversion both use the
  existing `venus_sky_city_descent` capability, with ocean coverage and projected basin state adding
  the marine-specific gates. A later research pass may split this into two technologies.
- Venus now has two major authored destinations: Ishtar Highlands and Aphrodite Ocean Basin. This is
  enough to prove hybrid play and simultaneous types, but not a final regional campaign roster.
- Terminator conversion requires and follows the existing `venus_p3a_terminator_rail` phase choice.
  Its settlement conversion cost is additional to that phase project's authored component cost;
  campaign balance may show this combined cost is too high.
- Remain-aloft is treated as a final irreversible civilization choice. Reopening that choice later
  would need an explicit new capability rather than mutating completed transition facts.
- Marine depth/protection and terminator longitude are deterministic abstract values. They do not
  model currents, pressure hull failures, track networks, traffic, or local day/night conditions.
- Surface, marine, cloud, and terminator settlements share growth and output logic. Their authored
  engineered-support modifiers distinguish them, but detailed marine resources and transport remain
  outside this milestone.

## Milestone 7 power decision

Resolved rule: every operational cloud city reports 15 GW critical life-support demand. A city
kept aloft after the buoyancy crisis reports another 60 GW active-lift demand, for 75 GW total.
Critical city supply is guaranteed. The game does not block the choice, simulate shortages, damage
lift equipment, or add infrastructure health. Non-critical loads are assumed to yield if supply
would otherwise become constrained. Demand appears in the Dyson modal without reducing Dyson
coverage percentage.

### Considered options

1. **Hard global headroom reservation.** Derive total global supply from Dyson output and total
   demand from authored infrastructure loads. Require 15 GW base life support plus 60 GW active
   lift per affected city. Block active-lift commitment without headroom and keep committed critical
   loads reserved. Persist city operating choices; derive demand. Infrastructure health remains a
   separate later feature. Smallest change and least punitive behavior.
2. **Priority-based power balance.** Add a canonical supply/demand ledger with authored priority
   tiers and deterministic brownout behavior. Permit overcommitment, but define which non-critical
   systems slow or suspend first and what happens when active lift cannot receive 60 GW. Persist
   forced city operating outcomes. Medium scope; also changes existing Dyson-driven systems.
3. **Full infrastructure health and power system first.** Add persisted 0–100 health per
   infrastructure ID, degradation, repair, CME effects, demand/output scaling, and power priorities.
   Active-lift effectiveness follows delivered power and health, with authored grounding or loss
   thresholds. Largest scope; resolves the whole infrastructure TODO before Venus work.

### Decision and remaining risks

- Chosen rule postpones CME/repair interaction and cleanly separates Milestone 7 from the larger
  infrastructure-health design.
- Option 2 needs an explicit active-lift shortage outcome. Silent suspension would contradict a
  city remaining operational aloft.
- Option 3 materially expands scope beyond Colonization Milestone 7 and needs maintenance/economy
  tuning plus UI across all orbital infrastructure.
- Any option must replace the current `dysonPercent: 5` pseudo-cost with one unit system. Mixing
  coverage percentage, generated watts, and GDD gigawatts would make balance tier-dependent and
  save/load behavior unclear.
- Dyson power-use ledger currently lists Venus cloud-city loads only. Other planetary and orbital
  consumers still need authored GW rows before the modal becomes a complete system-wide balance.
- Cloud-city marker anchors use five reusable atmospheric positions, not simulated winds. Altitude
  changes are deterministic but intentionally stylized relative to planet radius.
- Phase-event occurrence still uses the shared probabilistic terraforming event roll. Once it fires,
  each city receives an exclusive choice; campaigns where it never rolls retain natural buoyancy.

## Milestone 6 risks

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

## Milestone 9 risks

- Save schema changed directly, as required during development. Saves from before Milestone 9 lack
  `historicalFacts` and are intentionally incompatible.
- Capital relocation remains an authored-data hook only. Mars and Venus ship no relocation choice,
  so capitals cannot move in current content.
- Capital-overtaking history records first observed simulation year. A large skipped-year jump can
  make that year later than the unobserved population crossover year.

## Milestone 10 risks

- Balance values are backed by deterministic scenario and interaction tests, but not a complete
  human playthrough with every competing Mercury, Dyson, and terraforming expense. Late-campaign
  resource pressure or a dominant investment preset may still need telemetry-led tuning.
- Automated viewport, lifecycle, keyboard, ARIA, reduced-motion, and marker-density checks cover the
  current supported layouts. Final device QA is still needed for narrow screens, high browser zoom,
  and low-contrast displays.
- Development scenario controls intentionally allow forced years and authored phases that normal
  progression cannot produce. They remain `isDevMode()` gated, but debug snapshots can represent
  impossible campaign histories and should not be used as balance evidence without a clean reset.
