# CODE_MAP.md — Helioscape
> LLM-optimized. Update: new public fn/signal/service/file rename. Skip: private helpers, trivial refactors.
> **Cursor context**: mirrored in `.cursor/rules/code-map.mdc` (`alwaysApply`). After editing this file, sync the body into that rule.

## Path aliases
$F  = src/app/features
$CS = src/app/core/services
$CY = src/app/core/systems
$CM = src/app/core/models
$SH = src/app/shared
$PP = src/app/features/planet-panel
$MH = src/app/features/mercury/mercury-hud
$RH = src/app/features/research-hub
$D  = public/data

Default = GameStateService + DataService + EventBusService. Files using only these write `default` in Depends.

## App Bootstrap
src/app/app.ts — root component, `<router-outlet>`
src/app/app.config.ts — providers: Router, HttpClient, APP_INITIALIZER→DataService.loadAll()
src/app/app.routes.ts — ''→TitleScreen, 'game'→GameShell (lazy)

## Title Screen / Save-Load
$F/title-screen/title-screen.component.ts — new game/continue/load; save existence resolved async on init
$F/title-screen/save-slot-panel/save-slot-panel.component.ts — slot picker (new/load/delete)
$CS/save.service.ts — Tauri fs/localStorage; slots 0–3 (0=autosave) [SHARED: Save/Load]

## Game Shell
$F/game-shell/game-shell.component.ts — view switch orrery↔mercury; audio init; pause/hub toggle
$CS/game-loop.service.ts — single game clock; named pause stack
$CS/game-state.service.ts — all mutable runtime state; private signals + typed mutations
$CS/event-bus.service.ts — typed RxJS Subjects for cross-service events

## HUD
$F/hud/hud.component.ts — top bar host: year, kardashev, time controls, autosave indicator
$F/hud/year-label/year-label.component.ts — formatted year display
$F/hud/time-controls/time-controls.component.ts — pause/1×/4× buttons
$F/hud/kardashev-bar/kardashev-bar.component.ts — Kardashev progress bar display
$F/hud/planets-menu/planets-menu.component.ts — planet nav buttons; emits planetSelected$
$SH/components/research-slot-strip/research-slot-strip.component.ts — HUD slots with progress/ETA [SHARED: Research]

## Orrery
$F/orrery/orrery.component.ts — Three.js canvas; RAF; planet render; post-processing; click/hover
$F/orrery/orrery-scene.builder.ts — pure Three.js builders (no Angular): renderer/camera/lights/planets/disposal
$F/orrery/orrery-scene.config.ts — orbit radii, sizes, speeds (constants only)
$F/orrery/orrery-scene.types.ts — Three.js object shape interfaces
$CY/planet-unlock.service.ts — unlock planets on year/tech/phase/Mercury zone [SHARED: Planet Panel]

## Planet Panel
$PP/planet-panel.component.ts — side panel host; tab routing; initial-load animation
$PP/overview/overview.component.ts — planet stats overview tab
$PP/moon/moon-overview.component.ts — Moon (Artemis Base) facilities
$PP/research/research.component.ts — research slot display [SHARED: Research]
$PP/research/research-track-item.component.ts — single research track row [SHARED: Research]

## Terraforming
$PP/terraforming/terraforming-panel.component.ts — tab host; phase nav, choices, boosts, sliders
$PP/terraforming/terraforming-phase-tracker/terraforming-phase-tracker.component.ts — phase progress + criteria
$PP/terraforming/terraforming-choice-panel/terraforming-choice-panel.component.ts — choice buttons
$PP/terraforming/terraforming-boost-panel/terraforming-boost-panel.component.ts — active boosts display
$PP/terraforming/terraforming-conditions/terraforming-conditions.component.ts — physical condition bars
$PP/terraforming/terraforming-slider/terraforming-slider.component.ts — slider input for slider-type choices
$PP/terraforming/venus-opening-decision/venus-opening-decision.component.ts — Venus path fork (cool/heat)
$F/terraforming-phase-event/terraforming-phase-event.component.ts — blocking modal for phase narrative events
$CY/terraforming.service.ts — year-tick; progress=f(startYear,duration,currentYear); no stored floats
$D/terraforming.json — phase trees, choices, costs, visual targets (Mars + Venus)

## Bio Phase
$PP/bio-phase/bio-phase.component.ts — tab host; phase progress, action buttons
$PP/bio-phase/ecosystem-composer/ecosystem-composer.component.ts — organism composer; slot fill, palette filter
$PP/bio-phase/ecosystem-composer/composer-slots/composer-slots.component.ts — slot grid display
$PP/bio-phase/ecosystem-composer/composer-palette/composer-palette.component.ts — organism palette (tolerance-filtered)
$PP/bio-phase/ecosystem-composer/composer-conditions/composer-conditions.component.ts — condition compatibility display
$CY/bio-phase.service.ts — phase progression; speedup=1−clamp((actions−1)×0.08,0,0.4)
$D/bio-phases.json — phase defs Mars/Venus (actions, composer configs)
$D/bio-organisms.json — organisms (tolerances, contributions)

## Research Hub
$RH/research-hub.component.ts — full-screen hex tree; node state, fork modal, arc panels
$RH/research-hex-map/research-hex-map.component.ts — hex grid + SVG prereq lines; positions from layout JSON
$RH/research-hex-tile/research-hex-tile.component.ts — single tile; state→CSS (available/locked/completed/in-progress/fork)
$RH/research-node-details/research-node-details.component.ts — costs, effects, arc membership, unlock button
$RH/fork-choice-modal/fork-choice-modal.component.ts — fork decision modal; emits choiceId
$RH/research-arc-progress-panel/research-arc-progress-panel.component.ts — arc findings log + completion bar
$RH/research-hub-view.model.ts — view model types (ResearchMapNode, ResearchMapLine, ResearchArcPanelView, ResearchNodeDetailsViewModel)
$CY/research.service.ts — slot-based progress; canStart, startTrack, processYear tick
$CY/tech-tree.service.ts — prereq check, unlock, fork resolution, effect dispatch
$CY/research-arc.service.ts — arc findings on node complete; emits culture event requests
$SH/components/research-slot-strip/research-slot-strip.component.ts [SHARED: HUD]
$D/research-tracks.json — all ResearchNode defs (1000+ lines)
$D/research-layout.json — hexSize, hexGap, regions[{id,nodes[{id,q,r}]}]
$D/research-arcs.json — arc collections with findings

## Dyson Sphere
$CY/dyson.service.ts — panel add, tier upgrade, CME, energy output, milestones
$SH/components/resource-power-bar/resource-power-bar.component.ts — Mercury resource + Dyson power bar [SHARED: Mercury]

## Kardashev / Milestones
$CY/kardashev.service.ts — level=0.73+coverage/100×1.27; milestone checks
$F/hud/kardashev-bar/kardashev-bar.component.ts [SHARED: HUD]
$D/kardashev-milestones.json — milestone defs

## Culture Events
$F/culture-events/culture-event-card/culture-event-card.component.ts — modal (portrait, text, choices)
$F/culture-events/culture-event-toast/culture-event-toast.component.ts — non-blocking toast
$F/culture-events/culture-event-bell/culture-event-bell.component.ts — HUD bell (queued count)
$CY/culture-event.service.ts — queue driver; year+dyson watch; display lifecycle
$D/culture-events.json — event defs (triggers, choices, effects)

## Mercury RTS
$F/mercury/mercury.component.ts — view host; placement/inspect mode; zone select; tutorial flow
$F/mercury/mercury-grid/mercury-grid.component.ts — isometric canvas RAF; placement, hit detect, render
$MH/sidebar/sidebar.component.ts — building palette; emits buildingSelected
$MH/building-info/building-info.component.ts — selected building detail; demolish
$MH/queue-bar/queue-bar.component.ts — build queue display (in-progress + queued, years-remaining)
$MH/zone-select/zone-select.component.ts — zone picker; one-time irreversible selection
$MH/ore-tooltip/ore-tooltip.component.ts — ore resource hover tooltip
$MH/energy-bar/energy-bar.component.ts — Mercury energy budget bar
$MH/minimap/minimap.component.ts — canvas minimap; click→jump viewport
$MH/test-queue-panel/test-queue-panel.component.ts — debug queue panel
$CY/mercury-build.service.ts — orbital component build queue; 1 tick=1 yr
$CY/mercury-launch.service.ts — computed: operationalPadCount, effectiveShippingThroughput
$CY/mercury-upgrade.service.ts — upgrade purchase; overdrive tier; penalty tick
$CY/mercury-starting-build.service.ts — tutorial flow state machine; emits mercury_first_days
$SH/components/resource-power-bar/resource-power-bar.component.ts [SHARED: Dyson]
$D/mercury-map.json — gridCols, gridRows, terrainRules[], slots[], noBuildZones[]
$D/mercury-buildings.json — MercuryBuilding[] (id, displayName, category, cost, energyDelta, effects, slotType)
$D/mercury-components.json — MercuryComponent[] (id, buildTime, targetPlanet, effect)
$D/mercury-upgrades.json — {upgrades[], overdrive:{tiers[]}}
$D/resources.json — ResourceData[] (commonOre, rareMetals, polarVolatiles)

## Save / Load
$CS/save.service.ts [SHARED: Title Screen]
$F/pause-menu/pause-menu.component.ts — pause overlay; save/load/settings/quit; focus trap
$F/title-screen/save-slot-panel/save-slot-panel.component.ts [SHARED: Title Screen]

## Settings
$F/settings/settings.component.ts — 4-tab settings (audio/video/accessibility/gameplay)
$CS/settings.service.ts — persisted settings signals; localStorage

## Notifications
$CY/notification.service.ts — research-completion notifications; filters modal events

## Shared / Utilities
$SH/components/progress-bar/progress-bar.component.ts — 0–1 bar; stability color variant
$SH/components/confirm-dialog/confirm-dialog.component.ts — irreversible action confirm modal
$SH/pipes/game-year.pipe.ts — number→"Year XXXX"
$SH/utils/math.utils.ts — clamp, lerp, inverseLerp, getValueAtYear, lerpColor
$SH/utils/confirm-lock.ts — useConfirmLock() composable (locked=true for N ms)
$SH/utils/hex-grid.utils.ts — axialToPixel, hexAnchor
$SH/utils/mercury-isometric.utils.ts — toScreen, toGrid, isInBounds, isInHex, clampToGrid; TILE_W=64 TILE_H=32

## Core Models
$CM/game-state.model.ts — SerializedGameState + all nested types
$CM/planet.model.ts — PlanetId, PlanetData, PlanetState, PlanetVisualParams, unlock defs; isPlanetId(), validatePlanetData()
$CM/research-track.model.ts — ResearchNode(37 props), ResearchEffect union, ForkChoice, ActiveResearch
$CM/tech-tree.model.ts — TechNode, TechEffect, ActiveResearchTrack; wraps research-track.model
$CM/bio-phase.model.ts — Organism, BioComposerPlanetConfig, CompositionSlot, PlanetBioState
$CM/culture-event.model.ts — CultureEvent, CultureEventChoice, trigger union, history entry
$CM/terraforming.model.ts — TerraformingPlanetId, PhasePathVariant, TerraformingPhase, cost/criteria types
$CM/research-layout.model.ts — ResearchLayoutData, ResearchAxialCoord, ResearchHexSide
$CM/research-slot-view.model.ts — ResearchSlotPosition, ResearchSlotView
$CM/moon.model.ts — MoonFacility, MoonData
$CM/mercury-placement.model.ts — PlacementReason, PlacementResult
$CM/index.ts — barrel re-export of all models

## Audio
$CS/audio.service.ts — AudioContext lifecycle; initialise() must be called from user event handler

## Debug
$CS/debug.service.ts — debugEnabled signal; localStorage + ?debug=1

| File | Responsibility | Key fns | Signals | Depends |
|------|----------------|---------|---------|---------|
| $CS/game-state.service.ts | Single source of truth; private writable signals + typed mutations | ensureInitialised(); hydrate(state); reset(); serialize(); advanceYear(); setPaused(v); setSpeed(v); unlockTech(nodeId); startResearch(...); pauseResearch(...); applyTerraformingChoice(...); updateMercuryResources(...); queueMercuryBuild(...); setBioPhase(...); startBioPhase(...) | All game state (readonly views) | — |
| $CS/data.service.ts | Load+cache all static JSON; single access point | loadAll(); getPlanetData(id); getTechNode(id); getResearchNode(id); getResearchTrack(id); getResearchArc(id); getCultureEvent(id); getMercuryBuilding(id); getMercuryComponent(id); getMercuryMapData(); getTerraformingData(); getBioPhases(planetId); getKardashevMilestones() | — | HttpClient; $D/*.json |
| $CS/game-loop.service.ts | Single game clock; named pause stack | start(); stop(); pauseFor(reason); resumeFor(reason) | tickMs | GameStateService.advanceYear() |
| $CS/save.service.ts | Serialize/persist to Tauri fs or localStorage; slots 0–3 | hasSave(); getAllSlotInfos(); save(slot); load(slot); autosave(slot); deleteSlot(slot) | autosaveCompleted | GameStateService; Tauri plugin-fs or localStorage |
| $CS/event-bus.service.ts | Typed RxJS Subject bus | — | techUnlocked$; researchCompleted$; researchTrackStarted$; terraformingChoiceApplied$; terraformingPhaseChanged$; cultureEventTriggered$; cultureEventRequested$; milestoneReached$; dysonEnergyUpdated$; bioPhaseAvailable$; bioPhaseStarted$; bioPhaseCompleted$; bioPhaseCollapsed$; mercuryBuildCompleted$; planetSelected$; planetTransitStarted$; planetUnlocked$ | — |
| $CS/settings.service.ts | Persisted settings signals | set(key,value) | masterVolume; musicVolume; sfxVolume; fullscreen; vsync; uiScale; textSizeMultiplier; colorblindMode; reducedMotion; highContrast; autosaveIntervalYears; confirmIrreversible; pauseOnSubPhaseChoice | localStorage |
| $CS/audio.service.ts | AudioContext lifecycle | initialise() | — | Web Audio API |
| $CS/debug.service.ts | Debug mode flag | setDebugEnabled(v); toggleDebugEnabled() | debugEnabled | localStorage; URL ?debug=1 |
| $CY/research.service.ts | Slot-based research progress; year-tick | canStartTrack(trackId); startTrack(trackId,planetId); pauseTrack(trackId); resumeTrack(trackId); processYear(year); getAssignableSlotId(node) | — | default + TechTreeService |
| $CY/tech-tree.service.ts | Prereq check, unlock, fork resolution, effect dispatch | canUnlock(planetId,nodeId); unlockTech(planetId,nodeId); completeForkChoice(planetId,nodeId,choiceId); getResearchForks() | — | default + TerraformingService |
| $CY/terraforming.service.ts | Year-tick for Mars/Venus; progress derived, no floats stored | applyChoice(planetId,...); addBoost(...); buildAlwaysAvailable(...); commitVenusOpeningDecision(decision); setSliderValue(planetId,sliderId,val); resolvePhaseEvent(planetId,responseId); getPhaseProgress(planetId,year); processYear(year) | — | default |
| $CY/kardashev.service.ts | Recompute level each year; milestone checks | _processYear() | — | default + TechTreeService |
| $CY/culture-event.service.ts | Narrative event queue; display lifecycle | queueEvent(eventId,priority?); closeCurrentEvent(); resumeQueueAfterLoad() | currentEvent; isDisplayingEvent | default + GameLoopService |
| $CY/notification.service.ts | Research-completion notifications | markRead(notificationId) | unreadNotifications | default |
| $CY/mercury-build.service.ts | Orbital component build queue; 1 tick=1 yr | queueComponent(componentId,targetPlanet); processYear(year) | — | default |
| $CY/bio-phase.service.ts | Bio phase progression; speedup from actions | canStartPhase(planetId,phaseId); startPhase(...); performAction(planetId,phaseId,actionId); getPhaseProgress(planetId,phaseId,year); collapsePhase(planetId); processYear(year) | — | default |
| $CY/research-arc.service.ts | Arc findings on node complete | isTransferActive(toNodeId,fromNodeId); getActiveTransfersForNode(nodeId) | — | default |
| $CY/dyson.service.ts | Panel add, tier upgrade, CME damage, energy output | addPanels(count); upgradeTier(newTier); processYear(year) | — | default |
| $CY/planet-unlock.service.ts | Unlock planets on year/tech/phase/zone | processUnlocks(year,completedTechs,planets,unlocks,selectedZone?) | — | default |
| $CY/mercury-launch.service.ts | Computed pad count + shipping throughput | — | operationalPadCount; effectiveShippingThroughput | GameStateService |
| $CY/mercury-upgrade.service.ts | Upgrade purchase; overdrive tier | buyUpgrade(upgradeId); setOverdriveTier(tier); applyOverdrivePenalty(year) | — | GameStateService; DataService |
| $CY/mercury-starting-build.service.ts | Mercury tutorial flow state machine | beginFlow(); advanceStep(); completeFlow() | steps; totalSteps; isActive; currentStepDef | default |
| $F/game-shell/game-shell.component.ts | Top-level view; audio init, view switch, pause/hub toggle | ngOnInit(); _handleUserInteraction() | selectedPlanetId; activeView; isPauseMenuOpen; isResearchHubOpen | GameLoopService; GameStateService; EventBusService; AudioService; PlanetUnlockService; ResearchArcService |
| $F/title-screen/title-screen.component.ts | New game/continue/load; save async resolve on init | onNewGame(); onContinue(); onLoadGame(slot) | _hasSave; _mostRecentSlot; showSavePanel; saveMode; loaded | SaveService; GameStateService; Router |
| $F/title-screen/save-slot-panel/save-slot-panel.component.ts | Slot list CRUD UI | — | — | SaveService |
| $F/orrery/orrery.component.ts | Three.js canvas; RAF; planet render; post-processing | ngAfterViewInit(); ngOnDestroy(); _animate(); _onCanvasClick(); _onOrbitHover() | viewMode; selectedOrbitPlanetId | GameStateService; DataService; EventBusService; OrrerySceneBuilder |
| $F/orrery/orrery-scene.builder.ts | Pure Three.js builders; no Angular deps | createRenderer(canvas); createCamera(aspect); createLights(); buildSun(); buildAtmosphereGlow(planetData); buildEclipticGrid(config); buildPlanetObjects(planetData); updatePlanetLayerRotations(objects,gameYear,visualParams); updateCameraAspect(camera,w,h); disposeScene(scene) | — | Three.js only |
| $F/pause-menu/pause-menu.component.ts | Pause overlay; save/load/settings/quit; focus trap | onResume(); onSave(slot); onLoad(slot); onReturnToTitle() | activeView; pendingConfirm | SaveService; GameStateService; Router |
| $F/settings/settings.component.ts | 4-tab settings panel | tab-specific handlers (onMasterVolume, onFullscreen, onUiScale, etc.) | activeTab; resetConfirming | SettingsService |
| $F/mercury/mercury.component.ts | Mercury view host; placement/inspect/zone/tutorial | effect: zone+startingBuild→beginFlow() | selectedBuildingId; activeBuildingInfo; minimapJumpTarget | GameStateService; DataService; MercuryStartingBuildService |
| $F/mercury/mercury-grid/mercury-grid.component.ts | Isometric canvas RAF; placement, hit detect, render | ngAfterViewInit(); ngOnDestroy(); _renderFrame(); _hitDetect(screenX,screenY) | — | GameStateService; DataService; mercury-isometric.utils |
| $MH/zone-select/zone-select.component.ts | Zone picker; one-time irreversible selection | onZoneSelected(zone) | — | GameStateService |
| $MH/minimap/minimap.component.ts | Canvas minimap; click→jump viewport | — | — | GameStateService |
| $F/hud/hud.component.ts | Top bar host; autosave effect | constructor effect: watches autosaveCompleted, sets showAutosave 2s | showAutosave | GameStateService; SaveService |
| $F/hud/planets-menu/planets-menu.component.ts | Planet nav buttons; emits planetSelected$ | onPlanetClick(id) | — | GameStateService; DataService; EventBusService |
| $F/hud/time-controls/time-controls.component.ts | Pause/speed buttons | onSpeed1x(); onSpeed4x(); onPause(); onResume() | gameSpeed | GameStateService |
| $PP/planet-panel.component.ts | Side panel host; initial-load animation; tab routing | ngOnDestroy() | isOpen; initialLoad | default |
| $PP/terraforming/terraforming-panel.component.ts | Terraforming tab; phase nav, choices, boosts, sliders | — | — | default + TerraformingService |
| $PP/terraforming/venus-opening-decision/venus-opening-decision.component.ts | Venus path fork UI | onDecision(decision) | — | TerraformingService |
| $F/terraforming-phase-event/terraforming-phase-event.component.ts | Blocking modal for phase narrative events | onResponse(responseId) | — | TerraformingService; GameStateService; GameLoopService |
| $PP/bio-phase/bio-phase.component.ts | Bio phase tab; progress, action buttons | — | — | BioPhaseService; GameStateService; DataService |
| $PP/bio-phase/ecosystem-composer/ecosystem-composer.component.ts | Organism composer; slot fill, palette filter | — | — | BioPhaseService; GameStateService; DataService |
| $RH/research-hub.component.ts | Hex research tree; node state, fork modal, arc panels | onNodeSelected(nodeId); onNodeUnlocked(nodeId); onForkResolved(choiceId) | nodeDetailsViewModel; researchNodes; prerequisiteLines; arcPanels | default + TechTreeService + ResearchService + ResearchArcService |
| $RH/research-hex-map/research-hex-map.component.ts | Hex grid + SVG prereq lines; positions from layout JSON | — | — | DataService; GameStateService (parent inputs) |
| $RH/fork-choice-modal/fork-choice-modal.component.ts | Fork decision modal | onChoiceSelected(choiceId) | — | — |
| $RH/research-node-details/research-node-details.component.ts | Node costs, effects, arc membership, unlock button | — | — | GameStateService; TechTreeService; ResearchService |
| $RH/research-arc-progress-panel/research-arc-progress-panel.component.ts | Arc findings log + completion bar | — | — | ResearchArcService; GameStateService |
| $RH/research-hub-view.model.ts | View model types (ResearchMapNode, ResearchMapLine, ResearchArcPanelView, ResearchNodeDetailsViewModel) | — | — | — |
| $F/culture-events/culture-event-card/culture-event-card.component.ts | Culture event modal; choices | onChoice(choiceId); onClose() | — | CultureEventService; GameStateService; SettingsService |
| $SH/components/resource-power-bar/resource-power-bar.component.ts | Mercury resource + Dyson power HUD bar | — | resources(); resourceRates(); dysonPowerTw(); powerBarPercent(); powerBarColor() | GameStateService; DataService |
| $SH/components/research-slot-strip/research-slot-strip.component.ts | HUD slot strip; progress+ETA; click→hub | onSlotClick(slot) | slotViews | default |
| $SH/components/progress-bar/progress-bar.component.ts | 0–1 bar; stability color variant | — | valuePct(); stabilityColor() | — |
| $SH/utils/math.utils.ts | Pure math helpers | clamp(v,min,max); lerp(s,e,t); inverseLerp(s,e,v); getValueAtYear(cur,start,end,sv,ev); lerpColor(s,e,t) | — | — |
| $SH/utils/confirm-lock.ts | Lock signal composable | useConfirmLock(destroyRef,delayMs?): Signal | — | — |
| $SH/utils/hex-grid.utils.ts | Axial hex math for research hub | axialToPixel(q,r,size,gap); hexAnchor(center,side,size) | — | — |
| $SH/utils/mercury-isometric.utils.ts | Isometric grid math; TILE_W=64 TILE_H=32 | toScreen(col,row,oX,oY); toGrid(sX,sY,oX,oY); isInBounds(col,row); clampToGrid(col,row); isInHex(sX,sY,cX,cY,r) | — | — |
| $CM/game-state.model.ts | SerializedGameState + all nested runtime types | — | — | — |
| $CM/planet.model.ts | PlanetId, PlanetData, PlanetState, PlanetVisualParams, unlock defs | isPlanetId(v); validatePlanetData(data) | — | — |
| $CM/research-track.model.ts | ResearchNode(37 props), ResearchEffect union, ForkChoice, ActiveResearch | — | — | — |
| $CM/tech-tree.model.ts | TechNode, TechEffect, ActiveResearchTrack; wraps research-track.model | — | — | — |
| $CM/bio-phase.model.ts | Organism, BioComposerPlanetConfig, CompositionSlot, PlanetBioState | — | — | — |
| $CM/culture-event.model.ts | CultureEvent, CultureEventChoice, trigger union, history entry | — | — | — |
| $CM/terraforming.model.ts | TerraformingPlanetId, PhasePathVariant, TerraformingPhase, cost/criteria types | — | — | — |
| $CM/research-layout.model.ts | ResearchLayoutData, ResearchAxialCoord, ResearchHexSide | — | — | — |
| $CM/research-slot-view.model.ts | ResearchSlotPosition, ResearchSlotView | — | — | — |
| $CM/moon.model.ts | MoonFacility, MoonData | — | — | — |
| $CM/mercury-placement.model.ts | PlacementReason, PlacementResult | — | — | — |

| File | Shape | Used by |
|------|-------|---------|
| $D/planets.json | PlanetData[] (id, displayName, phases, visualParams, unlockCondition, orbitalPeriod) | DataService.getPlanetData(); OrrerySceneBuilder; PlanetPanelComponent |
| $D/research-tracks.json | ResearchNode[] (id, trackId, duration, prerequisites, effects, arcIds, visualOrder, category) | DataService; ResearchService; TechTreeService |
| $D/research-layout.json | hexSize, hexGap, regions[{id,nodes[{id,q,r}]}] | DataService; ResearchHexMapComponent |
| $D/research-arcs.json | ResearchArcDefinition[] (id, label, nodes[], findings[]) | DataService; ResearchArcService |
| $D/culture-events.json | CultureEvent[] (id, trigger, choices[], effects[], portraitAsset) | DataService; CultureEventService |
| $D/kardashev-milestones.json | KardashevMilestone[] (level, label, effects[]) | DataService; KardashevService |
| $D/terraforming.json | {planets:{mars:TerraformingPlanetData, venus:TerraformingPlanetData}} | DataService; TerraformingService |
| $D/mercury-map.json | gridCols, gridRows, terrainRules[], slots[], noBuildZones[] | DataService; MercuryGridComponent |
| $D/mercury-buildings.json | MercuryBuilding[] (id, displayName, category, cost, energyDelta, effects, slotType) | DataService; Mercury sidebar/placement |
| $D/mercury-components.json | MercuryComponent[] (id, displayName, buildTime, targetPlanet, effect) | DataService; MercuryBuildService |
| $D/mercury-upgrades.json | {upgrades[], overdrive:{tiers[]}} | DataService; MercuryUpgradeService |
| $D/bio-phases.json | {mars:BioPhaseDef[], venus:BioPhaseDef[]} | DataService; BioPhaseService |
| $D/bio-organisms.json | Organism[] (id, tier, tolerances, contributions) | DataService; EcosystemComposerComponent |
| $D/resources.json | ResourceData[] (id, displayName, category, icon) | DataService; ResourcePowerBarComponent |
| $D/moon.json | {id, displayName, facilities[]} | DataService; MoonOverviewComponent |
