# App Shell Code Map

## Scope

Bootstrap, shell flow, HUD, title screen, pause/settings, lightweight UI routing.

## Files

- `src/app/app.ts` - root component, `<router-outlet>`
- `src/app/app.config.ts` - providers: Router, HttpClient, `APP_INITIALIZER` to `DataService.loadAll()`
- `src/app/app.routes.ts` - `''` to title screen, `'game'` to game shell
- `src/app/features/game-shell/game-shell.component.ts` - top-level view switch, live tick-duration CSS value, user-gesture audio init, shell-owned pause/overlay state, and global game input policy (Escape overlay priority, browser shortcut/context-menu suppression)
- `src/app/features/title-screen/title-screen.component.ts` - new game, continue, load, direct delete, and entry flow; SCSS split into title-screen partials
- `src/app/features/title-screen/save-slot-panel/save-slot-panel.component.ts` - save/load/delete slot picker, including dedicated delete mode; SCSS split into shell/actions partials
- `src/app/features/hud/hud.component.ts` - floating command-chrome host, menu/pause routing, selection-aware orrery overview zoom controls, autosave indicator
- `src/app/features/hud/year-label/year-label.component.ts` - central framed year display
- `src/app/features/hud/time-controls/time-controls.component.ts` - explicit pause, 1×, gated 4×, and debug-only 10× controls
- `src/app/features/hud/dyson-coverage/` - bottom-bar global coverage trigger and Tier 3 swarm ledger modal with shell-controlled visibility and relocated Kardashev progress
- `src/app/features/hud/planets-menu/planets-menu.component.ts` - octagonal left-rail planet navigation with shared menu order and live planet canvases
- `src/app/shared/components/planet-preview/planet-preview.component.ts` - responsive live planet and Moon canvas using shared Earth-rate menu rotation
- `src/app/features/pause-menu/pause-menu.component.ts` - pause overlay and title/save/load actions
- `src/app/features/settings/settings.component.ts` - settings dialog shell, tab routing, reset flow
- `src/app/features/settings/settings-*-tab.component.ts` - audio/video/accessibility/gameplay settings panels
- `src/app/features/settings/settings-tab.component.scss` - shared scoped form styling for settings tab controls
- `src/app/core/systems/notification.service.ts` - research and actionable batched colonization notifications
- `src/app/core/systems/dyson-coverage.service.ts` - allocation ledger, effective coverage/output, composition, and reactive milestone projections

## Key Services

- `src/app/core/systems/game-startup.service.ts` - deterministic fresh-campaign reset/bio seeding/initial save and eager game-system activation
- `src/app/core/services/game-loop.service.ts` - single game clock, pause stack, configurable 1×/4×/10× cadence
- `src/app/core/services/event-bus.service.ts` - cross-feature event bus

## Depends On

- `docs/code-map/core-state-and-data.md`
- `docs/code-map/research-and-culture.md` for Kardashev/research-hub interactions
