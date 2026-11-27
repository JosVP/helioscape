# Technical Implementation Plan: Orrery Interplanetary Transit Visualisation

## Goal and scope

Make the orrery show every **authoritatively active physical transfer** as a moving object with a short trail:

- Earth → Mercury first-mission craft (white).
- Earth → Mars/Venus recurring cargo (green).
- Mercury → every supported destination component delivery (materials colour).
- Mercury → Mars/Venus terraforming action and Dyson-shade deliveries (materials colour).
- Asteroid belt → Mars/Venus ice deliveries (ice colour).
- Jupiter → Mars/Venus committed icy-moon transfers, including Europa → Venus impact (large moving moon plus trail).
- Future probe missions only when their own persisted mission state exists.

Do **not** draw permanent links merely because two bodies are related. A route exists only while state says an object is in transit. This keeps the orrery readable and prevents invented gameplay.

The first Mercury mission already has the correct underlying route: `mission:earth:mercury`, a white `ship` dot while Mercury is `in_transit`. Preserve it and add regression coverage rather than rebuilding it.

## 1. Architecture and strategy

### Current fault to correct

`MercuryQueueEntry.progressYears` currently combines fabrication and transport timing. The scheduler renders it as if the component left Mercury at `gameYear - progressYears`, while `MercuryBuildService` applies arrival effects and removes the entry the same tick it completes. This is only a visual proxy, not an actual delivery record, and it cannot faithfully show all destinations. It also silently hides a route when neither endpoint is a planet mesh.

Moon relocation is currently represented only by completed Terraforming flags. `MoonSystemService` and `updateOrreryMoons()` therefore re-parent a moon instantaneously; no canonical departure/arrival state exists to render a journey. Europa has an additional special-case start-year flag, but it is not a reusable moon transit model.

### System context

This extends the original Three.js orrery work from Block 6. It must first complete the dependency already recorded in the outer-system TODO: typed persisted Jovian-moon state, then the orrery transit visualisation. It also corrects Mercury logistics so the existing shipment layer renders real post-launch deliveries rather than queue progress.

All mutable truth remains in `GameStateService`. The scheduler is a read-only projection from that state. The orrery owns the RAF loop and reads one snapshot at the start of each frame; all spatial progress derives from persisted years plus the local fractional visual clock.

```mermaid
graph TD
  DATA[Mercury destination and component JSON] --> MBS[MercuryBuildService]
  MBS -->|fabrication complete| GS[GameStateService persisted signals]
  TFS[Terraforming moon commit flow] --> GS
  GS -->|component deliveries, moon missions, action deliveries| SCHED[Orrery shipment scheduler]
  GS -->|moon mission state| MOON[MoonSystemService and moon frame resolver]
  SCHED --> ADAPTER[Orrery render adapter]
  MOON --> ADAPTER
  ADAPTER --> RAF[Orrery RAF snapshot]
  RAF --> SHIP[dot and trail pool]
  RAF --> TRANSIT[moon mesh and trail controller]
```

### Key design decisions

1. **Separate fabrication from flight.** A Mercury queue entry is manufacturing work only. On completion, it creates one persisted `MercuryComponentDelivery` with `launchedYear`, `arrivalYear`, origin, destination, component ID, and optional project ID. Arrival effects execute only when this delivery reaches `arrivalYear`. Do not expose a fictitious in-flight route while fabrication is still happening.
2. **Use a typed moon mission as the sole moon-location truth.** Add one state record per relocatable Jovian moon. Status must distinguish `native`, `committed`, `in_transit`, `captured`, and `destroyed`. Do not add more generic string flags or another Europa-only renderer path.
3. **Retain the existing shipment dot layer for small craft.** It receives only resolvable, active transfers. Give it a resolver registry for planets, asteroid belt, and moon bodies. A missing endpoint is an explicit programmer error in development/test, never a silently invisible route.
4. **Render transit moons as the existing moon mesh, not a dot.** During a mission, detach its normal parent/orbit presentation and position the same mesh on a pure curve from Jupiter’s live system position to the target planet’s live position. Re-enable parent orbit only after capture. Europa remains on the curve through the impact year and is disposed/hidden only then.
5. **Use authored mission durations.** Put moon-transfer minimum/maximum or selected duration in data/state at commitment. Do not use Mars/Venus one-year component transit values for a 20–40 year Jovian moon transfer.
6. **No compatibility layer.** This is a current-schema save change. Serialize/hydrate/reset the new fields directly; old development saves may be discarded.

### Required state contracts

Create focused model files so none exceeds the 200-line rule.

```ts
export type InterplanetaryTransitStatus = 'in_transit' | 'arrived';

export interface MercuryComponentDelivery {
  readonly id: string;
  readonly componentId: string;
  readonly targetPlanet: MercuryDestinationId;
  readonly projectId?: string;
  readonly launchedYear: number;
  readonly arrivalYear: number;
}

export type JovianMoonMissionStatus =
  | 'native'
  | 'committed'
  | 'in_transit'
  | 'captured'
  | 'destroyed';

export type JovianMoonOutcome = 'capture' | 'impact';

export interface JovianMoonMissionState {
  readonly moonId: 'europa' | 'ganymede' | 'callisto';
  readonly status: JovianMoonMissionStatus;
  readonly destinationPlanetId: 'mars' | 'venus' | null;
  readonly outcome: JovianMoonOutcome | null;
  readonly committedYear: number | null;
  readonly departureYear: number | null;
  readonly arrivalYear: number | null;
  readonly extractionRate: number;
}
```

`committed` exists to preserve a chosen mission before launch; display no path until `departureYear` is set. Given the current gameplay, commitment may start flight immediately, but the distinction makes that explicit and supports a queue/launch prerequisite later. Do not use the interface sketch verbatim if an existing domain model supplies a better narrow type.

### Authoritative rules

- Europa may only target Venus with `impact`; it becomes `destroyed` at arrival and is never a captured satellite.
- Ganymede and Callisto may target Mars or Wild Venus with `capture`; they become `captured` only at arrival.
- Each moon has one immutable committed mission; a captured moon cannot be reassigned.
- Wild Venus gets at most one captured icy moon and cannot use a captured moon if the Europa impact path was chosen.
- No duplicate assignment of a moon, no Europa→Mars route, and no Callisto/Ganymede impact route.
- Capture/impact duration is the committed 20–40 year authored duration. Select it deterministically at commit (for example from data plus a seeded/state-stored chosen duration), never from renderer timing or `Math.random()` during render.

## 2. Milestones and file-by-file work

### Milestone 1 — Persisted Mercury deliveries

- [ ] `src/app/core/models/mercury-state.model.ts` — change `MercuryQueueEntry` to fabrication-only progress and add `MercuryComponentDelivery`. Preserve `projectId`; add a delivery ID generated by the state layer or dedicated pure ID helper. Add `mercuryComponentDeliveries` to `SerializedGameState` in `src/app/core/models/game-state.model.ts`. Add focused model tests only if the project has model-contract tests.
- [ ] `src/app/core/services/game-state/game-state-signals.ts` — add the private writable delivery signal and readonly public view.
- [ ] `src/app/core/services/game-state/mercury-state.reducer.ts` — add atomic immutable mutations: enqueue delivery, remove delivery, and (if needed) replace one queue entry. The reducer must not calculate physical arrival effects.
- [ ] `src/app/core/services/game-state.service.ts` — expose typed facade methods only; no direct writable signal exposure. Update its focused specs.
- [ ] `src/app/core/services/game-state/game-state.defaults.ts`, `game-state-hydration.ts`, and `game-state-serialization.ts` — reset to `[]`, hydrate the exact field, and serialize it. Do not add defaults/migrations for old saves.
- [ ] `src/app/core/systems/mercury-build.service.ts` — on manufacturing completion:
  1. calculate the destination transit duration from `DataService`;
  2. append one delivery with launch/arrival years;
  3. remove the completed fabrication queue entry;
  4. do not call `applyComponentArrival()` yet.

  In its existing `effect()` processing, separately process due deliveries before/after fabrication in a documented deterministic order, apply arrival effects once, then remove the delivery. Keep `untracked()` around state mutation as it is today. Keep miner-only work local to Mercury and never create a transit record for it.
- [ ] `src/app/core/systems/mercury-build.service*.spec.ts` — prove a component does not arrive while fabricated or in flight; it creates exactly one persisted delivery; it arrives once at `arrivalYear`; it survives serialize/hydrate; project-tagged Venus cloud-settlement components retain their project linkage; and queue priority still works.
- [ ] `docs/code-map/core-state-and-data.md` and `docs/code-map/mercury.md` — add short routing entries for the persisted delivery ledger and its lifecycle.

**Exit:** the data model distinguishes a factory job from a flight. A Mars or Venus component has a real active delivery record for the entire authored transfer window.

### Milestone 2 — Complete, defensive small-transfer visual coverage

- [ ] `src/app/core/models/orrery-shipment.model.ts` — rename endpoint fields only if needed for clarity; otherwise preserve public API. Extend endpoint IDs to cover an explicit moon-body endpoint type only if future probe/component destination data needs it. Do not broaden to arbitrary strings.
- [ ] `src/app/core/systems/orrery-shipment-scheduler.ts` — remove the queue-progress proxy. Build `materials` dots from `mercuryComponentDeliveries`, plus existing action deliveries, shade orders, asteroid ice, Earth cargo, and Mercury unlock mission. Filter by $0 \le progress < 1$ before density limiting. Retain the Earth→Mercury `ship` route and its white style.
- [ ] `src/app/core/systems/orrery-shipment-scheduler.spec.ts` — add a route matrix: Earth→Mercury white mission; Mercury→Mars/Venus and every other authored Mercury destination; Mars/Venus actions; shade; asteroid ice; Earth cargo; no dot before launch or after arrival. Verify deterministic IDs/dates and route caps do not discard the only critical mission craft.
- [ ] `src/app/features/orrery/orrery-shipments.ts` — replace the current planet-or-asteroid conditional with typed endpoint resolvers supplied by the render adapter. For an active route that has no registered resolver, fail visibly in development and return a testable diagnostic result; do not silently set both objects invisible. Keep pooling, fading, trail shader, and disposal ownership.
- [ ] `src/app/features/orrery/orrery-render-adapter.ts` and `orrery-runtime-state.ts` — pass resolver inputs without adding signal reads inside the renderer. Capture current planet and moon positions once at the top of the RAF frame.
- [ ] `src/app/features/orrery/orrery-shipment-style.model.ts` / existing visual config owner — retain white `ship`, green `cargo`, blue ice, and materials colour. Add a distinct but token-driven high-contrast colour only if playtesting shows materials trails merge into Mercury/planet visuals; do not hardcode a new colour in rendering code.
- [ ] `src/app/features/orrery/orrery-shipments.spec.ts` and `orrery-shipment-curve.spec.ts` — test Mercury→Mars and Mercury→Venus material dots at mid-flight, white mission colour/trail, asteroid anchor, endpoint resolver failure policy, no restart at arrival, pause, fractional 1×/4× movement, and state reset after a load jump.
- [ ] `docs/code-map/orrery-and-planet-panel.md` — amend the shipment entry to state that it renders persisted component deliveries, not queue work.

**Exit:** every active transfer represented by current state has a registered visual endpoint or a deliberate test-visible rejection. The requested Mercury→Mars/Venus movement no longer depends on fabrication progress.

### Milestone 3 — Typed Jovian moon mission foundation

- [ ] `src/app/core/models/jovian-moon-state.model.ts` — add the narrow contracts above plus target/outcome type guards. Export from `src/app/core/models/index.ts`.
- [ ] `src/app/core/models/game-state.model.ts`, `game-state-signals.ts`, `game-state.defaults.ts`, `game-state-serialization.ts`, and `game-state-hydration.ts` — add `jovianMoonMissions: Record<JovianMoonId, JovianMoonMissionState>` to exact root state, initialise all three native, expose readonly signal, serialize and hydrate it directly.
- [ ] `src/app/core/services/game-state/jovian-moon-state.reducer.ts` — implement immutable, validated state transitions: commit, start transit if separate, capture, destroy. Reject illegal targets/outcomes, duplicate commitment, reassignment, and conflicting Venus assignments. Keep all validation in this reducer/service boundary, not in components.
- [ ] `src/app/core/services/game-state.service.ts` — provide typed mutation facade methods that the terraforming systems call. Add focused reducer/state facade specs covering all legal and illegal transitions and reset/hydration.
- [ ] `public/data/terraforming.json` and the matching terraforming data model — replace generic relocation-effect strings with authored moon-mission directives: permitted moon IDs, target, outcome, launch prerequisite, and duration range or fixed years. Validate each directive during data load. Do not hardcode moon selection rules in TypeScript.
- [ ] `src/app/core/systems/terraforming/terraforming-action-transit.service.ts` — when a moon action is approved, ask a focused moon-mission system to commit the authored mission. Remove `capturedMoonId`, `moon_relocated_*`, and `moon_captured_*` as transport truth. It must not mark capture complete immediately.
- [ ] `src/app/core/systems/terraforming/terraforming-venus.service.ts` and Europa callers — route Europa authorisation through the same moon-mission API. Preserve current game consequences and priority event timing, but derive impact from the mission record rather than `stateFlags['europaTransitStartYear']`.
- [ ] `src/app/core/systems/moon-system.service.ts` — derive `MoonOperationalState` exclusively from `jovianMoonMissions` for these three moons. Extend presentation status to include `committed` and `in_transit` if the Moon panel exposes it; native/captured/destroyed behavior for all other moons stays unchanged.
- [ ] `src/app/core/systems/moon-system.service.spec.ts`, terraforming action transit specs, and Venus specs — cover current source state, departure, mid-transit, capture, impact, invalid selection, mutual exclusion, and save/load mid-flight.
- [ ] `docs/code-map/core-state-and-data.md`, `docs/code-map/terraforming-and-bio.md`, and `docs/code-map/orrery-and-planet-panel.md` — update concise entries for the mission state as the authoritative source.

**Exit:** there is one save-safe, data-driven answer to “where is Europa/Ganymede/Callisto now?” No moon appears at Jupiter and Mars/Venus simultaneously.

### Milestone 4 — Move actual moon meshes and trails in the orrery

- [ ] `src/app/features/orrery/orrery-moon-transit.model.ts` — define a compact render snapshot and resolver contract. It must contain moon ID, outcome, departure/arrival years, progress, and resolved live endpoints; it must not own state.
- [ ] `src/app/features/orrery/orrery-moon-transit-curve.ts` — pure curve and trail sampling for a large body. Reuse only the safe shared mathematical primitives from `orrery-shipment-curve.ts`; use named tuning/config constants instead of magic numbers. Test start, midpoint, end, degenerate duration, and moving source/destination positions.
- [ ] `src/app/features/orrery/orrery-moon-transit.controller.ts` — update the already-built moon mesh, hit area, and trail line each RAF frame. During transit: hide the native orbit track, detach from parent logic, position at the curve, preserve selection/raycast behavior, and show a scale-appropriate alpha trail. At capture: return control to normal Mars/Venus orbit logic. At Europa impact: hide/dispose only the transit trail; normal moon logic marks it destroyed. Use one controller-owned group and explicit disposal for its geometry/materials.
- [ ] `src/app/features/orrery/orrery-moons.ts` — delete duplicated `findCapturedParent()` flag logic. Consume the snapshot/resolver result so a transit moon is not overwritten by ordinary orbit positioning later in the same frame. Do not mutate state from RAF.
- [ ] `src/app/features/orrery/orrery-frame.ts`, `orrery-render-adapter.ts`, `orrery-runtime-state.ts`, and `orrery.component.ts` — construct one frame snapshot at the beginning of RAF: game year, pause state, terraforming/missions, mesh positions, selected body, and visibility. Hand snapshot to both normal moon update and transit controller in a defined order. Do not call signals after rendering starts. Ensure route changes, component destruction, canvas visibility pause, and scene teardown remove all moon transit resources.
- [ ] `src/app/features/orrery/orrery-moon-transit*.spec.ts` — test: exactly one mesh; native Jupiter view before departure; midpoint curve/trail; capture reparenting after arrival; Europa visible until impact then destroyed; paused position stable; load reconstructed identically; no trail/mesh leak after mission completes or component destruction.
- [ ] `src/app/features/planet-panel/moon/moon-overview.component.ts` and its spec, only if status text currently claims an in-transit moon is already orbiting Mars/Venus. Add accessible, data-derived transit status and ETA; do not add a timer.

**Exit:** a committed icy moon visibly leaves Jupiter, travels with a trail, and appears in the destination orbit only after capture. Europa is visibly in flight until its Venus impact, then no longer renders as a satellite.

### Milestone 5 — Consolidated correctness pass

- [ ] Confirm all static data validation tests accept every authored Mercury destination and moon directive.
- [ ] Ensure max-file length: split any service/controller above 200 code lines before adding more logic.
- [ ] Remove obsolete transport flags and references only after state/model migration compiles and tests prove equivalent post-arrival gameplay. Do not retain legacy aliases.
- [ ] Update [docs/agents/TODO.md](../TODO.md): move the outer-system persisted-state and orrery-visualisation entries out only when all their acceptance checks pass. Keep probe state/visual work deferred.

## 3. Assets

No external image or audio asset is required. Small craft dots, trails, and transit-moon trails are procedural Three.js resources. Existing moon meshes/textures remain in use.

## 4. Cross-cutting requirements

### Determinism, pause, and save/load

- Authoritative `$gameYear` determines each transit’s state. Visual fractional progress may advance only while unpaused using the existing fractional clock.
- A save loaded mid-transit must rebuild the same moon position, trail direction, destination, and remaining ETA from persisted fields.
- At `$gameYear = departureYear`, show the moon at Jupiter/start with zero visible trail. At `$gameYear = arrivalYear`, complete arrival before rendering the next frame; do not show two copies.
- Exact current schema only. No save versions, missing-field fallbacks, or legacy `stateFlags` aliases.

### Performance and cleanup

- Keep small shipment dots/trails pooled and density-capped as today.
- Use one per-transiting-moon trail resource, not a new geometry every frame. Update buffer attributes or bounded geometry in place.
- `OrreryComponent.ngOnDestroy()` must dispose controller-owned geometries/materials/textures and remove groups, in addition to the existing scene disposal. RAF, resize observer, and canvas listeners keep existing cleanup guarantees.
- Render-state changes cannot read Angular signals mid-frame. Read once into locals at the top of the RAF callback.

### Visual and accessibility

- Maintain colour plus shape/scale distinction: cargo dot, materials dot, ice dot, mission craft dot, and large moon mesh must not rely on colour alone.
- Trails remain short and transparent, never full permanent route lines. Respect existing focus/hidden-body opacity behavior so focused mode does not reveal unrelated clutter.
- Moon panel status must be text-based and announce destination/ETA accessibly; no new audio is needed.

### Required manual scenarios

1. Start a new game and research/launch Mercury: verify exactly one white Earth→Mercury craft during 2033–2037, then none after unlock.
2. Build a Mercury component for Mars and Venus: verify no dot while it is fabricated, one materials dot after launch, and arrival effect only when the dot reaches target.
3. Exercise every authored component destination, including non-inner-system destinations. Each must render or be explicitly prevented by data validation before it can be queued.
4. Queue Mars/Venus actions, shade orders, asteroid ice, and observe Earth cargo below self-sufficiency threshold. Verify active dots have correct origin/colour/trail and stop after arrival.
5. Commit Ganymede/Callisto to Mars and Wild Venus; pause at midpoint, save/load, resume, and confirm identical placement/trail. At arrival, confirm it orbits only its new parent.
6. Commit Europa to Venus; observe transit until impact, then confirm Europa disappears and is not offered again.
7. Switch 1×/4×/10× and focus/unfocus worlds while transfers are active. Verify smooth movement, no duplicate trail, no leaked objects, and no frame-rate degradation.

## 5. Explicitly out of scope

- Gameplay design for future probe missions. It needs its own typed `ProbeMissionState`, service, JSON, panel UI, and then can register an orrery route.
- New permanent interplanetary trade lanes, route drawing controls, resource flow simulation, or a global “connectivity map.”
- Mercury local infrastructure paths, miner movement, and power-health TODOs.
- Revising the GDD’s whole-moon engineering premise. This plan implements the approved game fiction; science realism changes need an explicit GDD decision first.
- Visual impact debris halo beyond its existing planned state; it should be a separate visual task after the authoritative Europa impact result is stable.

## 6. Verification checklist

- [ ] `npm run build` succeeds with zero errors.
- [ ] `npm test -- --run` passes; run the focused state, Mercury, shipment, moon-system, and orrery test files while implementing.
- [ ] Static JSON/data integrity coverage rejects unsupported destinations and illegal moon directives.
- [ ] No source file exceeds 200 lines after extracting focused helpers/controllers.
- [ ] Manual scenarios above pass in browser development mode.
- [ ] Ask for a manual playtest of Mercury delivery, moon capture, and Europa impact flows. Do not add E2E tests.

## 7. References

- [AGENTS.md](../../../AGENTS.md)
- [Architecture](../ARCHITECTURE.md)
- [Outer-system TODO](../TODO.md)
- [Orrery code map](../../code-map/orrery-and-planet-panel.md)
- [Mercury code map](../../code-map/mercury.md)
- [Core state code map](../../code-map/core-state-and-data.md)
- [Economy and logistics GDD](../../GDD/economy-logistics.md)
- [Terraforming options GDD](../../GDD/terraforming-options.md)
- [Prompt sequence](../PROMPTS.md)
