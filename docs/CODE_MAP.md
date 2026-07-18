# CODE_MAP.md — Helioscape
> Master index only. Load this first, then open the smallest relevant sub-map in `docs/code-map/`.

## How To Use

- Start here for routing.
- Then load only the domain map(s) relevant to the task.
- If a change spans multiple domains, load multiple sub-maps instead of the full set.

## Domain Maps

- `docs/code-map/app-shell.md` — bootstrap, shell, HUD, pause, title screen, settings, notifications
- `docs/code-map/orrery-and-planet-panel.md` — orrery, planet panel, shared planet unlock flow
- `docs/code-map/terraforming-and-bio.md` — terraforming, bio phase, Venus opening flow, phase events
- `docs/code-map/research-and-culture.md` — research hub, tech tree, research arcs, culture events, Kardashev
- `docs/code-map/mercury.md` — Mercury RTS, placement, build queue, upgrades, minimap, sidebar
- `docs/code-map/core-state-and-data.md` — game state, data catalogs, save/settings/audio/debug, shared utilities
- `docs/code-map/models-and-static-data.md` — model files and major JSON/static data files

## Update Rule

When public file responsibilities, services, signals, or routing change:

- update affected sub-map(s)
- update this master index only if domain boundaries or file locations change

## Quick Routing

- Terraforming choice, phase, visuals, Venus path, bio composer:
  `docs/code-map/terraforming-and-bio.md`
- Research unlocks, RP tracks, culture triggers, milestones:
  `docs/code-map/research-and-culture.md`
- Mercury building, grid render, zone logic, upgrades:
  `docs/code-map/mercury.md`
- Orrery camera/render/hover, planet panel tabs:
  `docs/code-map/orrery-and-planet-panel.md`
- Save/load, settings, root state, data loading:
  `docs/code-map/core-state-and-data.md`
