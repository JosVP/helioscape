# State and game loop

## State architecture

### Single source of truth: GameStateService

All mutable game state lives in `GameStateService`. No other service stores game state.
`PlanetState` is canonical for pressure, temperature, atmospheric composition, water coverage,
vegetation coverage, wind speed and solar-day length. Terraforming phases list the exact physical
fields they own. Water/green texture visibility and spin speed update atomically from those values;
phase visuals never mutate physical conditions.

Services compute derived values or call mutation methods — they never hold their own state copies.

```text
GameStateService (signals)
       │
       ├── read by → Components (via computed())
       ├── read by → System services (via effect() or direct read in methods)
       ├── written by → System services (via mutation methods)
       └── serialised by → SaveService
```

### Signal hierarchy

State signals live in `GameStateService`: year, pause state, speed, planets, completed tech,
active research, Dyson coverage, Kardashev level, culture queue, Mercury resources/buildings,
bio phases, naturalist/architect counts and first-playthrough/current save slot.

### Derived values

Never store a derived value as a signal. Use `computed()` from current state.

## Game loop

### Approved hidden-month clock — 10 December 2026; full contract incomplete

The full contract remains incomplete. Its active clock foundation tracks 12 hidden months per game year,
persists month-of-year, fractional-month progress and pending catch-up, and flushes elapsed time before
saves. It processes one pending month per timer task. When a real-time task lands with exactly one
month already due, that month is advanced before the task callback so its date uses the reached
boundary. A shared chronology coordinator now owns registered annual processors, reconciles Mercury
arrivals at the timeline origin, and catches up years in a stable provisional order. Startup
activates it only after annual owners register; participating commands and saves flush elapsed time
and drain pending months first. Catch-up stops after the annual cycle that raises a configured
`phase-choice` pause, retaining later months; the command that reached the choice is rejected, while
the phase response and saving remain available. Mercury deliveries, surface construction and one active fabrication
head now process at each month boundary before year-end annual processors. Mercury output remains
annual and unprorated; a building completed during an interval contributes its full output at that
interval's next annual settlement. Component transit uses whole months from its actual launch date,
with arrival months persisted and used by processing, completion estimates and shipment visuals.
Current year-producing owners use the shared coordinator, and time-sensitive commands synchronize
before mutation; the active codebase has no independent `timelineYearEffect()` consumers. Repairs/timed
upgrades have no active implementation. The hidden-month engine and 05A chronology are implemented,
but funding and the coordinated colonization runtime cutover remain separate gates.

Use 12 internal simulation months per game year, without a player-facing month calendar.
Construction, repairs and timed upgrades complete at monthly boundaries, rounding completion
up to the next whole simulation month rather than the next year. Normal queued work starts
its next job when the preceding job completes. Preserve earned work when throughput changes;
do not repeatedly round or reset accumulated progress. Research and all other timed systems
must also resolve every due completion/event; acceleration must never skip their outcomes.

Persist authoritative month position, job progress and partial-month clock position for exact
save/load and pause/resume continuity. Speed changes alter real-time pacing, not earned work.
Three seconds per year is a possible future pace, not an approved replacement for current tuning.
Support a possible 20x speed correctly; this is a correctness requirement, not approval of a
new speed control. At 3 seconds/year and 20x, a simulation month lasts only 12.5 real ms.

Simulation time and work are owned by the authoritative game loop, not rendering RAF callbacks.
Rendering interpolates from simulation facts. A late frame/timer may require processing several
elapsed months; process every crossed boundary/event chronologically and exactly once, including
newly due follow-on jobs, research, repairs and required decisions. Never equate one frame with
one month, discard excess elapsed time, skip intermediate effects, or advance through a mandatory
decision/pause. Bounded catch-up may retain outstanding time rather than discard it. Hidden-window
pause policy remains unchanged; this does not approve offline progression.

Annual imports, grants and colony accounting remain annual: do not introduce twelve separately
rounded bills or infer monthly resident proration. The provisional monthly/annual producer order is
implemented and chronology-validated; funded allocation and the coordinated colonization runtime
cutover still require design and validation. No migrations or compatibility defaults. The whole-year
diagram below describes the older architecture.

One authoritative loop. One service. Nothing else creates timers.

```text
GameLoopService
├── setTimeout → processes one due month; retains excess elapsed months as backlog
├── tickMs = computed game-year duration; divide by 12 for each hidden month
├── saves flush partial-month progress and pending backlog into exact current state
└── pause → clears clock timer; resume continues from persisted fractional progress
```

System services react to `gameYear` changes via `effect()` and `untracked()`.

**Speed**: 1× = 1 game year per second. 4× = 1 game year per 500ms.
The 4× option is hidden on first playthrough (`isFirstPlaythrough` signal).

## Visual value pattern

All values that change over time are computed from `gameYear` via pure functions.
No transition state is stored. Save/load is safe because the year is state.

Tick-driven bars use the live game-clock interval. Initial panel opens use ease-out.
