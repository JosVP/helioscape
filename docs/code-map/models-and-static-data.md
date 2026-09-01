# Models And Static Data Code Map

## Scope

Type contracts, validation helpers, and major JSON/static content files.

## Core Models

- `src/app/core/models/game-state.model.ts`
- `src/app/core/models/colonization.model.ts` - regions, policies, settlements, commitments, persisted Earth settler queues/transits, transition facts, and action evaluations
- `src/app/core/models/earth-settler-transit.model.ts` - persisted Earth settler transit contract
- `src/app/core/models/colonization-cloud-city.model.ts` - cloud-city capability, project, altitude, power, and exclusive operating-state contracts
- `src/app/core/models/colonization-transition.model.ts` - Venus path capabilities, persisted transition facts, evaluations, and marine environment views
- `src/app/core/models/colonization-history.model.ts` - authored identity/history content, persisted irreducible facts, derived tag, and timeline contracts
- `src/app/core/models/colonization-identity.validation.ts` - settlement suggestion, history template, event-reference, and relocation-hook validation
- `src/app/core/models/colonization-surface-visual.model.ts` - authored angular bounds, surface character, and conservation contracts
- `src/app/core/models/colonization-config.model.ts` - growth, Earth route cadence/transit schedules, stage, regional output, and economy tuning contracts
- `src/app/core/models/colonization-config.validation.ts` - shared curve, threshold, preset, and bounds validation
- `src/app/core/models/colonization-projection.model.ts` - typed phase/choice projection variants, timeline, surface state, and unavailable-result contracts
- `src/app/core/models/colonization.validation.ts` - startup colonization content integrity checks
- `src/app/core/models/colonization-projection.validation.ts` - projection phase/path/order and coast/submergence consistency checks
- `src/app/core/models/game-event.model.ts`
- `src/app/core/models/bio-state.model.ts`
- `src/app/core/models/mercury-state.model.ts`
- `src/app/core/models/mercury-destination.model.ts` - typed Mercury shipment destinations, display metadata, and transit times
- `src/app/core/models/terraforming-state.model.ts` - persisted terraforming phase and in-transit action state
- `src/app/core/models/game-content-data.model.ts` - world content contracts, including bio component requirement explanations
- `src/app/core/models/mercury-data.model.ts`
- `src/app/core/models/planet.model.ts`
- `src/app/core/models/planet-static.model.ts` - static planet, axial tilt, menu icon, optional ring, cloud, surface-tint, and selected-view dossier contracts
- `src/app/core/models/planet-state.model.ts`
- `src/app/core/models/planet.validation.ts`
- `src/app/core/models/planet-validation-common.ts`
- `src/app/core/models/planet-data.validation.ts`
- `src/app/core/models/planet-state.validation.ts`
- `src/app/core/models/planet-visual.validation.ts`
- `src/app/core/models/terraforming.model.ts`
- `src/app/core/models/terraforming-common.model.ts`
- `src/app/core/models/terraforming-choice.model.ts`
- `src/app/core/models/terraforming-event.model.ts`
- `src/app/core/models/terraforming-phase.model.ts`
- `src/app/core/models/research-track.model.ts`
- `src/app/core/models/tech-tree.model.ts`
- `src/app/core/models/bio-phase.model.ts`
- `src/app/core/models/culture-event.model.ts`
- `src/app/core/models/research-layout.model.ts`
- `src/app/core/models/research-slot-view.model.ts`
- `src/app/core/models/settings.model.ts`
- `src/app/core/models/save.model.ts`
- `src/app/core/models/moon.model.ts` - moon identity, parent, dimensions, orbital/rotation periods, axial orientation, visual geometry, and operational-location views
- `src/app/core/models/mercury-placement.model.ts`
- `src/app/core/models/logistics.model.ts` - typed per-planet logistics section and item status views
- `src/app/core/models/orrery-infrastructure.model.ts` - authored archetype, placement, per-part texture, and single/all-component activation contracts
- `src/app/core/models/index.ts`

## Major Static Data

- `public/data/planets.json` - inner-planet state seeds, axial tilt/spin, visuals, phases, and Earth/Mars/Venus dossier content
- `public/data/planets/*.json` - split outer-planet presentation/state seeds with axial tilt/spin data
- `public/data/moon.json` - famous Earth, Mars, Jovian, Saturnian, Uranian, and Neptunian moon physical/orbital/visual data
- `public/data/terraforming.json`
- `public/data/orrery-infrastructure.json` - editable planetary logistics-art presets, dedicated visual-model routes, and exact operational activation rules
- `public/data/bio-phases.json`
- `public/data/bio-organisms.json`
- `public/data/research-tracks.json` - authored research nodes, including the Fusion Drives transport unlock
- `public/data/research-layout.json` - authored axial positions for grouped research constellations; debug map editor exports this shape
- `public/data/research-arcs.json`
- `public/data/culture-events.json`
- `public/data/culture-events/colonization-mars.json` - representative Martian settlement-history moments
- `public/data/culture-events/colonization-venus.json` - representative Venusian settlement-history moments
- `public/data/kardashev-milestones.json`
- `public/data/mercury-map.json`
- `public/data/mercury-buildings.json`
- `public/data/mercury-components.json` - Mercury-shipped components and logistics presentation metadata, including laser relay/receiver and Europa redirection hardware
- `public/data/colonization/venus.json` - cloud-city founding plus authored hybrid transition gates and Ishtar/Aphrodite destinations
- `public/data/mercury-destinations.json` - Mercury component destination labels, transit times, and direct component requirements
- `public/data/mercury-upgrades.json`
- `public/data/mercury-onboarding.json`
- `public/data/resources.json`
- `public/data/colonization/shared.json` - release-tuned deterministic growth, Earth settler cadence plus per-route launch/transit timings, four thresholds, output, bounded discounts, adjacency/leap costs, and Mercury presets
- `public/data/colonization/mars.json` - Mars settlement unlocks, starting settlers, and campaign header
- `public/data/colonization/mars-regions.json` - geographic Mars region-file manifest
- `public/data/colonization/mars-regions/*.json` - 14-region Mars roster split into northern, eastern, southern, and western geography with projections, visuals, adjacency, and balance tuning
- `public/data/colonization/venus.json` - Venus cloud-era unlocks, city capability/power/altitude tuning, names, projected surface/coast data, and multi-year hybrid transitions
- `public/assets/ai/svg/components/sky-city-*.svg` - production Mercury queue icons for the three cloud-city components
- `public/assets/ai/svg/orrery/infrastructure/*.svg` - external editable placeholder panel textures for low-poly orrery logistics art
- `public/assets/ai/svg/orrery/{shipment-component,ice-canister,nitrogen-canister,icy-asteroid}.svg` - editable shipment sprite placeholders
