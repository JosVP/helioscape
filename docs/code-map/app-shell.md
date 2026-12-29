# App Shell Code Map

## Scope

Bootstrap, shell flow, HUD, title screen, pause/settings, lightweight UI routing.

## Files

- `src/app/app.ts` - root component, `<router-outlet>`
- `src/app/app.html`, `src/app/app.scss` - root router template and full-viewport host layout
- `src/app/shared/directives/game-browser-input.directive.ts` - root-owned zoom/selection/drag suppression, normal right-click-to-left-click and gated debug native menus across all routes; editor exceptions and destroy cleanup
- `src/app/shared/directives/game-browser-right-click.spec.ts` - one-shot click forwarding, live debug switch, disabled/inert controls and real debug/production gates
- `src/app/shared/utils/text-editing-target.ts` - shared genuine-text-editor detection for browser defaults and game shortcut guards, including contenteditable descendants
- `src/app/app.config.ts` - providers: Router, HttpClient, `APP_INITIALIZER` to `DataService.loadAll()`
- `src/app/app.routes.ts` - `''` to title screen, `'game'` to game shell
- `src/app/features/game-shell/game-shell.component.ts` - session-coordinated startup, unsaved warning/retry, top-level view switch, live tick-duration CSS value, and shell-owned pause/overlay state
- `src/app/features/game-shell/game-shell-selection.ts` - shell selection/focus/zoom presentation base, preserving existing planet navigation behavior
- `src/app/features/game-shell/game-shell-input.service.ts` - shell-provided first-user-gesture audio policy; browser defaults are owned by the root directive
- `src/app/features/game-shell/game-shell-persistence.spec.ts` - visible initial-save failure/retry and partial-startup rendering regressions with the real shell template
- `src/app/features/title-screen/title-screen.component.ts` - save-scan-gated new game, valid-save Continue, visible load/navigation errors, load/delete entry; SCSS split into title-screen partials
- `src/app/features/title-screen/save-slot-panel/save-slot-panel.component.ts` - save/load/delete picker, overwrite confirmation, busy/dismissal guards, saved output and errors; external loads hand off to the title-screen parent before navigation, while in-game loads avoid redundant navigation (`save-slot-panel-router.spec.ts` uses the real router)
- `src/app/features/hud/hud.component.ts` - floating command-chrome host, menu/pause routing, selection-aware orrery overview zoom controls, autosave indicator
- `src/app/features/hud/year-label/year-label.component.ts` - fixed-width year display with tabular digits
- `src/app/shared/components/resource-bar/` - bottom bar with shell-owned notification bell before Dyson coverage, research slots and Mercury resources
- `src/app/features/hud/time-controls/time-controls.component.ts` - speed dropdown with gated 4× and debug-only 10×/25× options
- `src/app/features/hud/dyson-coverage/` - bottom-bar global coverage trigger and Tier 3 swarm ledger modal with shell-controlled visibility and relocated Kardashev progress
- `src/app/features/hud/planets-menu/planets-menu.component.ts` - left-rail planet navigation with shared order and live planet canvases; grouped in the orrery
- `src/app/shared/components/planet-preview/planet-preview.component.ts` - responsive live planet and Moon canvas using shared Earth-rate menu rotation
- `src/app/features/pause-menu/pause-menu.component.ts` - pause overlay, save confirmation, busy-save Escape guard and title/save/load actions
- `src/app/features/pause-menu/pause-menu-focus.ts` - shared keyboard focus trap extracted to keep the pause component under the file-length limit
- `src/app/features/settings/settings.component.ts` - settings dialog shell, tab routing, reset flow
- `src/app/features/settings/settings-*-tab.component.ts` - audio/video/accessibility/gameplay settings panels
- `src/app/features/settings/settings-tab.component.scss` - shared scoped form styling for settings tab controls
- `src/app/core/systems/notification.service.ts` - research and actionable batched colonization notifications
- `src/app/core/systems/dyson-coverage.service.ts` - allocation ledger, effective coverage/output, composition, and reactive milestone projections

## Key Services

- `src/app/core/systems/game-startup.service.ts` - deterministic fresh-campaign reset/bio seeding/initial save and eager game-system activation
- `src/app/core/systems/game-session.service.ts` - component-scoped clock/startup lifetime, unsaved warning/retry, and periodic autosave from year progress/settings (no extra timer)
- `src/app/core/services/game-loop.service.ts` - single game clock, pause stack, configurable 1×/4×/10× cadence
- `src/app/core/services/event-bus.service.ts` - cross-feature event bus

## Depends On

- `docs/code-map/core-state-and-data.md`
- `docs/code-map/research-and-culture.md` for Kardashev/research-hub interactions
