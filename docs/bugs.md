# BUGS

## Deferred

- when macbook battery is low, animations are throttled and the orrery planets move much slower. maybe we can circumvent this by positioning a planet based on gameyear instead, then have a lower framerate naturally?

## TODO
- Save/load extensive testing. can save 1 have an impact on save 2? (e.g. save 2 has an earlier year than save 1, and different research unlock) - can we just save all game states to a json file, then when you load a game, all is reset to a "name game" state, clear any timeouts and then apply all states from the loaded json?

## Fixed in code — 2026-10-30

- Atmosphere disappearing near the Sun in flat view: removed whole-glow culling; fragment depth handles partial occlusion.
- Atmosphere overlapping foreground planets: glow now depth-tests against scene geometry.
- Mars wider than its glow at orbit edges: atmosphere follows the perspective-projected sphere silhouette.
- Follow-up, zoomed vertical shadow bands: replaced the fixed glow-depth offset with a screen-space depth-slope bias covering antialiasing subsamples; numerical regressions cover planet sizes, zoom levels, and foreground moons. GPU visual confirmation remains pending.
- Orrery height-only resize: camera fits both viewport axes; canvas sizing no longer feeds its intrinsic dimensions back into layout.
- Refinery placement: any footprint tile can cover its matching slot. Site lookup also drives commissioning, miner assignment, output, adjacent unlocks, and building details.
- Building caps: placement enforces limits, including construction in progress and stale selections. Capped buildings stay visible but disabled with count/reason feedback.
- Save/load: repaired pause reconciliation, same-route in-game loading, Windows native paths/runtime detection, storage failure reporting, overwrite confirmation, and stale async-save completion. Current-schema validation rejects malformed saves before hydration.
- New-game save failures now show an unsaved warning and retry action. Periodic autosave is connected to the active session and configured game-year interval.

## Clarified — Mercury panel throughput

- Eight base factories produce 32 trillion panels/year; current maximum overdrive raises production to 48 trillion/year.
- Each mass driver launches up to 32 trillion panels/year; two provide 64 trillion/year capacity. There is no separate global 32-trillion clamp.
- Queue HUD now separates factory production, launch capacity, actual launched rate, backlog, and construction-priority pauses. Balance unchanged.

## Validation — 2026-10-30 (historical)

- Production build passes; affected subsystem suite passes all 263 tests across 45 files.
- Full suite still has 50 failures across 11 files. Review traced their causes to existing incomplete mocks/outdated expectations; unrelated tests were not rewritten as part of these fixes.
- Flat-view atmosphere conjunctions and resizing still need visual confirmation on a real WebGL renderer; unit tests do not verify GPU output.
- Native persistence paths and errors are covered with mocked Tauri APIs. The native scaffold lacks application configuration/source needed for desktop runtime verification.

## Repository audit — 2026-10-31

- Consumed Europa no longer appears as a disabled Venus/Jupiter navigation entry or Mercury target.
	Current moon flow uses dedicated Europa impact state; Ganymede/Callisto remain in native Jovian
	orbits with permanent water-export networks, not captured or relocated moons. Stale destination
	selections are cleared, and authoritative fabrication commands cannot spend on destroyed targets.
- Fixed unbound bio-composer calls and restored production Biosphere access in the Terraforming
	dossier. Fixed immutable phase interpolation baselines and replayable/double-counted research forks.
- Fixed repeated partial-tick pause timing, backward visual-year reconciliation and instanced-mesh
	disposal. Incremental systems rebase on exact hydrate/reset instead of replaying a simulation tick.
- Save/read/delete operations are ordered per slot; stale queued native writes are guarded before
	invocation. Native writes are not yet crash-atomic.
- Initially preserved browser-style shortcuts; superseded by the native-game policy below on 2026-11-01.
	Required events render above Research Hub; paused research inspection/close works. Shell decorative
	tint no longer intercepts pointer events during filtered interaction-lock transitions.
- Text scaling applies across shared typography; readable status/instruction tokens, valid focus and
	transitions, native scale selection and narrow dossier tabs are repaired. Two missing locked-research
	SVG silhouettes have explicit replaceable placeholders and asset-integrity coverage.
- Full test baseline was 50 failures plus unhandled mock errors. Current complete suite passes
	**1,334 tests across 220 files with zero unhandled errors**; production build and whitespace checks pass;
	stale fixtures were repaired without dropping tests or relaxing production checks.
- Real Chrome checked impact/navigation/logistics, biosphere entry, event stacking, settings, keyboard
	shortcuts and dossier layouts at 1440, 1280, 1024 and 800px widths. Native Tauri runtime and full
	high-scale/screen-reader/motion matrix remain unverified.

Detailed results and evidence: [repository audit](agents/audits/repository-audit-2026-10-31.md).
Deferred findings have one owner: [TODO tracker](agents/TODO.md).

## Native-game interaction correction — 2026-11-01

- Root-owned input policy covers title, gameplay and settings: browser zoom keys, Ctrl/Meta-wheel,
	page-wide selection, mouse text selection, native context menus, image/link dragging and middle-click
	browser actions are suppressed. Text inputs/editors retain normal selection, copy/paste and undo.
- Original no-synthetic-click/debug-menu suppression was superseded by the clarification below.
- Culture card shortcuts no longer intercept Space/Enter/Tab while typing in a genuine editor, or
	repeat an already-consumed game shortcut; this was caught in real Chrome on the gameplay route.
- Browser refresh/history remain guarded; ordinary scroll, game keys, camera zoom and Settings scaling
	are not replaced by browser defaults. Browser chrome/OS-reserved commands still require desktop
	runtime controls rather than claims of page-JavaScript enforcement.
- Always-on agent instructions and UI agent/skill now prioritize a near-final game before broad a11y
	expansion, without removing working accessibility basics or ignoring broken game usability.
- Validation: **1,349 tests pass across 222 files**, zero unhandled errors; production build and
	whitespace checks pass. Real Chrome verifies zoom keys/Ctrl-wheel, page select-all, mouse selection,
	native context-menu suppression, no synthetic button action and field select/replace/undo on both
	title and debug gameplay routes. Ordinary scrolling remains available; zero page/asset errors.

## Right-click and validation workflow clarification — 2026-11-01

- Normal right-clicks once again act as one left-click across title/game/settings, preserving target,
	coordinates and modifiers. The original context event is consumed to avoid duplicate canvas actions;
	disabled/inert controls remain inactive.
- `DebugService.enableRightClick()` restores native right-click without primary activation. The debug
	master, development availability and configured feature flag must all permit it. Browser zoom and
	page selection remain blocked independently of debug right-click. `enableAllClicks` must not bypass
	default browser-input suppression or act as an implicit native-right-click exception.
- Routine validation no longer uses TEMP browser scripts, external Playwright harnesses or redirected
	audit logs. Prefer built-in browser interactions/screenshots, existing tasks and direct test/build
	commands with visible output. Historical audit evidence is not a mandatory future workflow.
- Validation: direct production build passes; **1,357 tests pass across 223 files**, including one-shot
	forwarding, disabled/inert targets, live debug changes and actual master/development/feature gates.
	Browser interaction/screenshot tools were unavailable; no external browser harness was used.

## Incoming feature documentation — 2026-11-22

- Orrery space-component rendering is implemented, including mirrors, skyhooks, laser relays,
	Venus shades/regulators and export shipments; do not restore the old generic implementation bug.
- Rendering retains the exact tangent-contour atmosphere halo, analytic sphere/halo depth with MSAA
	bias, and independent sunlit inset glow without hex overlays. Venus regulator lighting adds an
	optional whole-planet override; it does not replace those local rendering fixes.
- Incoming atmosphere, resize, refinery-footprint, building-cap and panel-throughput reports are
	covered by the fixes/clarification above. Historical validation counts are not a merge validation.


# Notes/TODO
- Don't handhold player, let them explore a bit
- Likewise, funnel a player through a gameplay loop instead of showing a tutorial and explaining everything
