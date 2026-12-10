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

### Approved hidden-month clock — 10 December 2026; not implemented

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
rounded bills or infer monthly resident proration. The exact monthly/annual producer ordering,
clock representation and coordinated current-schema save cutover require technical design and
validation. No migrations or compatibility defaults. The whole-year diagram below describes the
older architecture, not this approved future clock contract.

One authoritative loop. One service. Nothing else creates timers.

```text
GameLoopService
├── setInterval → advances gameYear signal every tickMs
├── tickMs = computed(() => gameSpeed === 4 ? 500 : 1000)
├── on each tick → emits via EventBusService
└── pause → clears interval, stores remaining time for clean resume
```

System services react to `gameYear` changes via `effect()` and `untracked()`.

**Speed**: 1× = 1 game year per second. 4× = 1 game year per 500ms.
The 4× option is hidden on first playthrough (`isFirstPlaythrough` signal).

## Visual value pattern

All values that change over time are computed from `gameYear` via pure functions.
No transition state is stored. Save/load is safe because the year is state.

Tick-driven bars use the live game-clock interval. Initial panel opens use ease-out.
