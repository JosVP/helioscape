# Helioscape Research Node Export

Purpose: shareable text snapshot for AI brainstorming.

For canonical game-design context used alongside this export, see `research-hub-brainstorming-basis.md`.

Scope:
- Current authored nodes loaded by the Research Hub: `public/data/research-tracks.json`
- Snapshot size: 43 nodes
- Research arcs loaded by the hub: `public/data/research-arcs.json`
- This export describes the current data catalog. Separate GDD documents contain older or future design concepts that may not exist in the JSON catalog.

## Schema

- **Planet**: where the node is presented in the research tree.
- **Category**: capability, efficiency, reactive, or identity.
- **Tier**: 1, 2, or 3.
- **Duration**: game years. Zero-year entries are milestone-state nodes rather than ordinary timed research.
- **Unlock**: authored prerequisite text.
- **Outcomes**: summary of the visible effects or branch choices.

# Earth

## Launch Mercury Mission
- **ID**: `earth_launch_mercury_mission`
- **Category**: capability | **Tier**: 1 | **Duration**: 0 years
- **Unlock**: Available from the beginning.
- **Description**: We commit to Mercury as the first industrial foothold close enough to the Sun to change what civilisation can build.
- **Outcomes**: Opens the Mercury mission chain; unlocks early Moon research tracks; begins the path toward solar-scale industry.

## Advanced Renewables Integration
- **ID**: `earth_advanced_renewables`
- **Category**: capability | **Tier**: 2 | **Duration**: 20 years
- **Unlock**: Complete Launch Mercury Mission.
- **Description**: We stitch solar, wind, storage, and grid forecasting into a calmer planetary metabolism.
- **Outcomes**: Enables Deuterium Extraction From Seawater; enables Automated Food Systems and Earth branch choices; provides a stable early research foundation.

## Dome Habitat Technology
- **ID**: `earth_dome_habitat`
- **Category**: capability | **Tier**: 2 | **Duration**: 20 years
- **Unlock**: Complete Launch Mercury Mission.
- **Description**: We learn how to make sealed worlds feel like places where ordinary life can take root.
- **Outcomes**: Supports future Mars dome and aerogel habitat options; improves early off-world living; creates a bridge between Earth cities and colony habitats.

## Deuterium Extraction From Seawater
- **ID**: `earth_deuterium_extraction`
- **Category**: capability | **Tier**: 3 | **Duration**: 30 years
- **Unlock**: Complete Advanced Renewables Integration.
- **Description**: We turn the oceans into a fuel source, separating rare hydrogen from abundance.
- **Outcomes**: Enables Fusion Ignition Theory; connects Earth's clean power base to future Type 1 energy systems; prepares civilisation for deuterium-scale industry.

## Ocean Macro-Plastic Cleanup
- **ID**: `earth_ocean_cleanup`
- **Category**: reactive | **Tier**: 1 | **Duration**: 25 years
- **Unlock**: Requires Launch Mercury Mission.
- **Description**: Fleets, microbes, and law begin pulling a century of fragments from the ocean.
- **Outcomes**: Becomes available after the Mercury mission begins; strengthens Earth's Naturalist recovery arc; improves the baseline for later ocean restoration.

## Fusion Ignition Theory
- **ID**: `earth_fusion_ignition_theory`
- **Category**: capability | **Tier**: 3 | **Duration**: 40 years
- **Unlock**: Complete Deuterium Extraction From Seawater.
- **Description**: We push controlled fusion from a promise into an engineering language.
- **Outcomes**: Triggers a landmark culture event; marks the theoretical step toward Type 1 civilisation; enables late Architect research paths.

## Fusion Drives
- **ID**: `earth_fusion_drives`
- **Category**: capability | **Tier**: 3 | **Duration**: 35 years
- **Unlock**: Complete Fusion Ignition Theory.
- **Description**: Sustained fusion becomes dependable interplanetary propulsion.
- **Outcomes**: Automates Earth settlement departures; shortens Mars and Venus settler transits; removes chemical launch-window coordination.

## Atmospheric CO2 Drawdown
- **ID**: `earth_co2_drawdown`
- **Category**: reactive | **Tier**: 1 | **Duration**: 30 years
- **Unlock**: Venus carbonate-process spillover.
- **Description**: Venus teaches planetary-scale carbonate patience; Earth begins lowering the fever.
- **Outcomes**: Enables Ocean Acidification Reversal; advances Earth's long Naturalist recovery path.

## Soil Restoration Network
- **ID**: `earth_soil_restoration`
- **Category**: reactive | **Tier**: 1 | **Duration**: 30 years
- **Unlock**: Mars soil-study spillover.
- **Description**: Mars makes us humble about dirt; Earth relearns soil as a living fabric.
- **Outcomes**: Enables Rewilding At Scale with Mars coastal stability; improves Earth's ecological recovery arc.

## Ocean Acidification Reversal
- **ID**: `earth_ocean_acidification_reversal`
- **Category**: reactive | **Tier**: 2 | **Duration**: 35 years
- **Unlock**: Complete Atmospheric CO2 Drawdown and require the Venus carbonate process.
- **Description**: We give reefs, shell-builders, and plankton time to breathe again.
- **Outcomes**: Deepens Earth's ocean-restoration branch; supports the Naturalist recovery endpoint; participates in the Deep Ocean Exploration arc.

## Rewilding At Scale
- **ID**: `earth_rewilding`
- **Category**: identity | **Tier**: 2 | **Duration**: 40 years
- **Unlock**: Complete Soil Restoration Network and require Mars coastal stability.
- **Description**: We return room to rivers, forests, pollinators, and migration.
- **Outcomes**: Adds a Naturalist branch decision tag; represents a major Earth recovery milestone.

## Automated Food Systems
- **ID**: `earth_automated_food_systems`
- **Category**: identity | **Tier**: 3 | **Duration**: 25 years
- **Unlock**: Complete Advanced Renewables Integration.
- **Description**: Food production becomes precise enough to free land and labour, raising the question of how freedom should be used.
- **Outcomes**: Presents a fork: Rewild the freed land (Naturalist) or Develop the freed land (Architect). Each choice adds the corresponding tag and culture event.

## Vertical Megacity Initiative
- **ID**: `earth_vertical_megacity`
- **Category**: identity | **Tier**: 3 | **Duration**: 30 years
- **Unlock**: Complete Advanced Renewables Integration.
- **Description**: We build upward with discipline, concentrating people, services, and transit.
- **Outcomes**: Adds an Architect tag; concentrates housing and services; triggers the first 50-million megacity culture event.

## Arcology Framework
- **ID**: `earth_arcology_framework`
- **Category**: identity | **Tier**: 3 | **Duration**: 35 years
- **Unlock**: Complete Vertical Megacity Initiative.
- **Description**: We design cities as complete habitats: dense, efficient, and humane.
- **Outcomes**: Adds an Architect tag; applies the dense-living colonist bonus; enables deeper city and resource-grid research.

## Subsurface City Expansion
- **ID**: `earth_subsurface_city`
- **Category**: identity | **Tier**: 3 | **Duration**: 40 years
- **Unlock**: Complete Arcology Framework.
- **Description**: We live below weather and traffic, turning depth into shelter.
- **Outcomes**: Adds an Architect tag; triggers an underground-communities culture event; transfers protected-habitat confidence to off-world design.

## Planetary Resource Grid
- **ID**: `earth_planetary_resource_grid`
- **Category**: identity | **Tier**: 3 | **Duration**: 40 years
- **Unlock**: Complete Arcology Framework.
- **Description**: Supply, need, weather, harvest, transit, and waste become one visible system.
- **Outcomes**: Adds an Architect tag; makes supply risks visible earlier; triggers a culture event about famine prevented before it starts.

## Geoengineering Coordination Bureau
- **ID**: `earth_geoengineering_bureau`
- **Category**: identity | **Tier**: 3 | **Duration**: 45 years
- **Unlock**: Complete Planetary Resource Grid.
- **Description**: We coordinate climate intervention with public memory and restraint.
- **Outcomes**: Adds an Architect tag; strengthens the bridge between Earth management and terraforming; enables late planetary coordination.

## Neural-Digital Integration Research
- **ID**: `earth_neural_digital_integration`
- **Category**: identity | **Tier**: 3 | **Duration**: 60 years
- **Unlock**: Complete Planetary Resource Grid and Fusion Ignition Theory.
- **Description**: We study the boundary between mind and planetary system, because faster thought still needs wise judgment.
- **Outcomes**: Adds an Architect tag; frames debate over human judgment inside planetary systems; triggers a neural-digital integration culture event.

## Planetary Coordination Network
- **ID**: `earth_planetary_coordination_network`
- **Category**: identity | **Tier**: 3 | **Duration**: 70 years
- **Unlock**: Complete Neural-Digital Integration Research.
- **Description**: Planetary logistics gain steadier intelligence, changing the question of what humans choose to do next.
- **Outcomes**: Adds an Architect tag; coordinates planetary logistics as a mature civic system; triggers a culture event about life after planetary automation.

# Moon

## Low-Gravity Medicine
- **ID**: `moon_low_gravity_medicine` | **Category**: reactive | **Tier**: 1 | **Duration**: 30 years
- **Unlock**: Requires Launch Mercury Mission.
- **Outcomes**: Opens Radiation Resilience; improves off-world medical foundations; supports future Mars colonists.

## Closed-Loop Life Support
- **ID**: `moon_closed_loop_life_support` | **Category**: efficiency | **Tier**: 1 | **Duration**: 35 years
- **Unlock**: Requires Launch Mercury Mission.
- **Outcomes**: Opens Isolation Psychology; improves sealed-habitat reliability; supports dome and cloud-settlement living; participates in Understanding the Universe.

## Regolith Construction
- **ID**: `moon_regolith_construction` | **Category**: efficiency | **Tier**: 1 | **Duration**: 25 years
- **Unlock**: Requires Launch Mercury Mission.
- **Outcomes**: Opens Early He-3 Extraction; improves local construction knowledge; reduces dependence on Earth-shipped materials.

## Organism Library Tier 1
- **ID**: `moon_organism_library_t1` | **Category**: reactive | **Tier**: 1 | **Duration**: 35 years
- **Unlock**: Requires Launch Mercury Mission.
- **Outcomes**: Provides early biological candidates for terraforming; supports Mars Biological Seeding; opens Tier 2 after Mars confirms open water.

## Radiation Resilience
- **ID**: `moon_radiation_resilience` | **Category**: capability | **Tier**: 2 | **Duration**: 30 years
- **Unlock**: Complete Low-Gravity Medicine.
- **Outcomes**: Improves long-duration crew safety; transfers protective knowledge to Mars and Mercury planning.

## Isolation Psychology
- **ID**: `moon_isolation_psychology` | **Category**: capability | **Tier**: 2 | **Duration**: 25 years
- **Unlock**: Complete Closed-Loop Life Support.
- **Outcomes**: Improves social resilience for colonies and missions where evacuation is not simple.

## Early He-3 Extraction
- **ID**: `moon_he3_extraction` | **Category**: capability | **Tier**: 2 | **Duration**: 30 years
- **Unlock**: Complete Regolith Construction.
- **Outcomes**: Adds a lunar bridge toward fusion-era resource handling; strengthens the Moon's role as research outpost and proving ground.

## Organism Library Tier 2
- **ID**: `moon_organism_library_t2` | **Category**: reactive | **Tier**: 2 | **Duration**: 45 years
- **Unlock**: Complete Organism Library Tier 1 and require Mars Ocean Confirmed.
- **Outcomes**: Broadens the library toward early ecosystems; improves Mars and Venus seeding options; creates a living terraforming catalogue.

# Mars

## Polar Detonation
- **ID**: `mars_polar_detonation` | **Category**: identity | **Tier**: 1 | **Duration**: 20 years
- **Unlock**: Requires Launch Mercury Mission.
- **Outcomes**: Applies the permanent Mars polar-detonation terraforming choice; adds an Architect tag; triggers a culture event.

## Orbital Mirrors
- **ID**: `mars_orbital_mirrors` | **Category**: identity | **Tier**: 1 | **Duration**: 35 years
- **Unlock**: Requires Launch Mercury Mission.
- **Outcomes**: Applies the Mars orbital-mirrors terraforming choice; adds an Architect tag; provides reusable warming infrastructure.

## Magnetic Umbrella
- **ID**: `mars_magnetic_umbrella` | **Category**: identity | **Tier**: 1 | **Duration**: 40 years
- **Unlock**: Requires Launch Mercury Mission.
- **Outcomes**: Applies the Mars magnetic-umbrella terraforming choice; adds a Naturalist tag; enables Comet Water Delivery.

## Aerogel Domes
- **ID**: `mars_aerogel_domes` | **Category**: reactive | **Tier**: 1 | **Duration**: 20 years
- **Unlock**: Requires Launch Mercury Mission and Earth Dome Habitat Technology.
- **Outcomes**: Applies the Mars aerogel-domes terraforming choice; creates a gentler bridge toward open habitats.

## Comet Water Delivery
- **ID**: `mars_comet_water_delivery` | **Category**: reactive | **Tier**: 2 | **Duration**: 35 years
- **Unlock**: Complete Magnetic Umbrella and require Launch Mercury Mission.
- **Outcomes**: Applies the comet-water terraforming choice; enables Mars Ocean Confirmed.

## Mars Ocean Confirmed
- **ID**: `mars_ocean_confirmed` | **Category**: capability | **Tier**: 3 | **Duration**: 0 years
- **Unlock**: Complete Comet Water Delivery.
- **Outcomes**: Triggers the first liquid-water culture event; unlocks Moon Organism Library Tier 2; enables Biological Seeding; participates in Hunt for Life.

## Biological Seeding
- **ID**: `mars_biological_seeding` | **Category**: identity | **Tier**: 3 | **Duration**: 30 years
- **Unlock**: Complete Mars Ocean Confirmed and require Moon Organism Library Tier 1.
- **Outcomes**: Applies the Mars biological-seeding terraforming choice; adds a Naturalist tag; enables Mars Soil Study Complete; participates in Hunt for Life.

## Mars Soil Study Complete
- **ID**: `mars_soil_study_complete` | **Category**: capability | **Tier**: 3 | **Duration**: 0 years
- **Unlock**: Complete Biological Seeding.
- **Outcomes**: Spillover unlocks Earth's Soil Restoration Network; enables Mars Coastal Ecosystems Stable; turns Mars ecology into Earth restoration knowledge.

## Mars Coastal Ecosystems Stable
- **ID**: `mars_coastal_stable` | **Category**: capability | **Tier**: 3 | **Duration**: 0 years
- **Unlock**: Complete Mars Soil Study Complete.
- **Outcomes**: Spillover unlocks Earth's Rewilding At Scale; marks a major Mars biosphere stability step; closes the early Mars ecological chain.

# Venus

## Orbital Shade Mirror
- **ID**: `venus_orbital_shade_mirror` | **Category**: identity | **Tier**: 1 | **Duration**: 40 years
- **Unlock**: Requires Launch Mercury Mission.
- **Outcomes**: Applies the Venus orbital-shade terraforming choice; adds an Architect tag; triggers the Venus cooling culture event.

## Carbonate Sequestration
- **ID**: `venus_carbonate_sequestration` | **Category**: identity | **Tier**: 2 | **Duration**: 35 years
- **Unlock**: Complete Orbital Shade Mirror.
- **Outcomes**: Applies the Venus carbonate-sequestration terraforming choice; adds a Naturalist tag; enables Venus Carbonate Process Started.

## Venus Carbonate Process Started
- **ID**: `venus_carbonate_process_started` | **Category**: capability | **Tier**: 3 | **Duration**: 0 years
- **Unlock**: Complete Carbonate Sequestration.
- **Outcomes**: Spillover unlocks Atmospheric CO2 Drawdown and Ocean Acidification Reversal on Earth; begins Venus-to-Earth climate knowledge transfer.

## Europa Impact
- **ID**: `venus_europa_impact` | **Category**: identity | **Tier**: 2 | **Duration**: 50 years
- **Unlock**: Complete Orbital Shade Mirror.
- **Outcomes**: Applies the permanent Europa-impact choice; adds an Architect tag; represents the high-commitment ocean-and-spin Venus path.

## Cloud Settlements
- **ID**: `venus_cloud_settlements` | **Category**: identity | **Tier**: 2 | **Duration**: 25 years
- **Unlock**: Complete Orbital Shade Mirror.
- **Outcomes**: Applies the Venus sky-settlement choice; adds a Naturalist tag; enables Cloud Settlement Descent.

## Cloud Settlement Descent
- **ID**: `venus_cloud_settlement_descent` | **Category**: identity | **Tier**: 3 | **Duration**: 30 years
- **Unlock**: Complete Cloud Settlements.
- **Outcomes**: Applies the cloud-settlement-descent choice; adds an Architect tag; moves the cloud-settlement path toward surface transition.

## Marine Habitats
- **ID**: `venus_marine_habitats` | **Category**: capability | **Tier**: 3 | **Duration**: 35 years
- **Unlock**: Complete Cloud Settlement Descent.
- **Outcomes**: Unlocks marine and submersible cloud-settlement conversion; keeps terrestrial descent as a separate capability; adds a Naturalist tag.

# Research Arcs

## Hunt for Life
- **Type**: open | **Progress**: ongoing
- **Current unlock nodes**: Mars Ocean Confirmed, Biological Seeding
- **Description**: Connect every clue about water, chemistry, and biology into one patient search for living worlds.
- **Known findings**: Mars gives us a water baseline; pioneer ecologies become a reference.

## Deep Ocean Exploration
- **Type**: open | **Progress**: ongoing
- **Current unlock nodes**: Ocean Macro-Plastic Cleanup, Ocean Acidification Reversal
- **Description**: Pressure, darkness, chemistry, and patience shape oceans we cannot easily touch.
- **Known finding**: Earth's oceans become a living laboratory.

## Solar Gravitational Lens
- **Type**: closed | **Progress**: finite
- **Current unlock nodes**: Fusion Ignition Theory
- **Description**: Turn stellar gravity into an instrument and use the Sun itself as part of the telescope.
- **Known finding**: Fusion makes deep-space instrumentation plausible.

## Understanding the Universe
- **Type**: open | **Progress**: ongoing
- **Current unlock nodes**: Fusion Ignition Theory, Closed-Loop Life Support
- **Description**: Practical breakthroughs also change the questions we are capable of asking.
- **Known finding**: Closed worlds teach us how to ask larger questions.

# GDD-Only Future or Reference Concepts

These concepts appear in the research design documents but are not all present as nodes in `research-tracks.json`. Treat them as design backlog, not as current implemented catalog data.

- **Mercury**: Ore Sorting Optimisation, Polar Extraction Protocols, Mass Driver Dual-Planet Routing, CME/solar-weather hardening, Overdrive Systems, Deep Space Power Relay Design, Panel Tier Upgrade Streamlining.
- **Earth fusion ladder reference**: Advanced Renewables, Deuterium Extraction, Fusion Ignition, Fusion Drives, Dome Habitat Technology.
- **Naturalist/Architect identity chains**: Rewilding, Automated Food Systems fork, vertical megacities, arcologies, subsurface cities, resource grids, geoengineering coordination, neural-digital integration, planetary coordination.
- **Post-V1 identity/capstone concepts**: Hadal Exploration Programme, Hunt for Life Probe Programme, Outer Ring Research Stations, Solar Gravitational Lens, Stellar Engine, Seed Ship Programme.
- **Insight / Civilisational tier concepts**: Programmable Matter, Distributed Simulation Clusters, Designed Human Speciation, Frontier Physics Programme.
- **Outer-ring science**: Jupiter/He-3 research, Saturn/Titan cryogenics, Uranus/Neptune research stations.

# Primary Sources

- `public/data/research-tracks.json`
- `public/data/research-arcs.json`
- `docs/GDD/research-hub-gdd.md`
- `docs/GDD/research-hub-gdd-addendum.md`
- `docs/GDD/research-arcs-gdd.md`
- `docs/GDD/research-insight-economy-gdd.md`
