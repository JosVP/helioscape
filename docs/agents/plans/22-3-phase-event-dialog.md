# Plan: 22-3 — Terraforming Phase-Event Dialog

**Block**: 22-3 | **Agent**: developer + ui-ux-specialist  
**Depends on**: 22-0 (data shapes), 22-1 (pending event state + `resolvePhaseEvent()`)  
**Parallel with**: 22-2 (panel UI) — can start simultaneously after 22-1  
**Unlocks**: nothing downstream in Block 22

---

## Before you start

Read `src/app/core/services/game-state.service.ts` — find the `terraforming` signal and `PendingPhaseEvent` shape added in 22-1.  
Read `src/app/core/systems/terraforming.service.ts` (22-1 output) — specifically `resolvePhaseEvent()` and how `ignoredEffect` is applied when `deadlineYear` passes.  
Read `src/app/features/culture-events/culture-event-card/` — understand the existing non-blocking card pattern for stylistic consistency.  
Read `docs/agents/ARCHITECTURE.md` § "Visual value pattern" — the countdown bar must follow this pattern (no `setInterval`).

---

## Files to create

| File | Purpose |
|---|---|
| `src/app/features/terraforming-phase-event/terraforming-phase-event.component.ts` | Main dialog component |
| `src/app/features/terraforming-phase-event/terraforming-phase-event.component.html` | Template |
| `src/app/features/terraforming-phase-event/terraforming-phase-event.component.scss` | Styles |

## Files to modify

| File | Change |
|---|---|
| `src/app/features/game-shell/game-shell.component.html` | Mount the event dialog so it overlays the full game |
| `src/app/features/game-shell/game-shell.component.ts` | Import the component |

---

## Component specification

**Selector**: `app-terraforming-phase-event`  
**Change detection**: `OnPush`  
**Standalone**: yes  
**Injects**: `GameStateService`, `TerraformingService`, `DataService`

### What to show

Show one dialog per pending phase event. If events are pending for multiple planets simultaneously, show the earliest-deadline one first (computed). When the active one resolves, show the next.

### Signals

```ts
// All planets' pending events, filtered to non-null
private pendingEvents = computed(() =>
  Object.values(this.gameState.terraforming())
    .map(t => t.pendingPhaseEvent)
    .filter((e): e is PendingPhaseEvent => e !== null)
    .sort((a, b) => a.deadlineYear - b.deadlineYear)
);

activeEvent = computed(() => this.pendingEvents()[0] ?? null);

// The TerraformingPhaseEvent data for the active event
activeEventData = computed(() => {
  const e = this.activeEvent();
  if (!e) return null;
  // Look up from DataService: terraformingData.planets[planetId].phases
  //   .flatMap(p => p.events).find(ev => ev.id === e.eventId)
});

activePlanetId = computed(() => {
  const e = this.activeEvent();
  if (!e) return null;
  return Object.entries(this.gameState.terraforming())
    .find(([_, t]) => t.pendingPhaseEvent?.eventId === e.eventId)?.[0] ?? null;
});

currentYear = this.gameState.gameYear;   // signal alias

/** 0.0–1.0 fraction of deadline remaining. 0 = expired. */
deadlineFraction = computed(() => {
  const e = this.activeEvent();
  if (!e) return 0;
  const total = e.deadlineYear - e.firedYear;
  const remaining = e.deadlineYear - this.currentYear();
  return Math.max(0, Math.min(1, remaining / total));
});

yearsRemaining = computed(() => {
  const e = this.activeEvent();
  if (!e) return 0;
  return Math.max(0, e.deadlineYear - this.currentYear());
});
```

### Countdown bar

Use the visual-value pattern. In an `effect()`:
```ts
effect(() => {
  const pct = this.deadlineFraction() * 100;
  this.el.nativeElement.style.setProperty('--deadline-fill', `${pct}%`);
});
```
CSS:
```scss
.event-dialog__countdown-track { width: 100%; height: 4px; background: var(--bg-elevated); }
.event-dialog__countdown-fill {
  width: var(--deadline-fill, 100%);
  height: 100%;
  background: var(--color-warn);
  transition: width 1s linear;   // tick-driven — matches game year pace
}
```
The bar naturally freezes when game is paused (game year signal stops advancing). No `setInterval` needed.

### Progressive option grey-out

Each `EventResponseOption` in the data has `availableForFirstYears?: number` (how many years from `firedYear` the option remains available). Compute per-option availability:

```ts
isOptionAvailable(option: EventResponseOption): boolean {
  const e = this.activeEvent();
  if (!e) return false;
  if (!option.availableForFirstYears) return true;
  return this.currentYear() <= e.firedYear + option.availableForFirstYears;
}
```

Computed as a signal per option array in the template using `@for`. Unavailable options are shown but disabled (`[disabled]="true"`) and greyed — not hidden. `ignore` tier option is never disabled.

### Template structure

```html
@if (activeEvent() && activeEventData()) {
  <div class="event-dialog event-dialog--{{ activeEventData()!.sign }}">
    <header class="event-dialog__header">
      <span class="event-dialog__sign-badge">{{ signLabel() }}</span>
      <h3 class="event-dialog__title">{{ activeEventData()!.name }}</h3>
      <span class="event-dialog__planet">{{ activePlanetId() | titlecase }}</span>
    </header>

    <p class="event-dialog__description">{{ activeEventData()!.description }}</p>

    <div class="event-dialog__countdown">
      <span class="event-dialog__years">{{ yearsRemaining() }} yr remaining</span>
      <div class="event-dialog__countdown-track">
        <div class="event-dialog__countdown-fill"></div>
      </div>
    </div>

    <div class="event-dialog__options">
      @for (option of activeEventData()!.responseOptions; track option.id) {
        <button
          class="event-dialog__option event-dialog__option--{{ option.tier }}"
          [disabled]="!isOptionAvailable(option)"
          (click)="selectResponse(option.id)">
          <span class="event-dialog__option-label">{{ option.label }}</span>
          <span class="event-dialog__option-effect">{{ option.description }}</span>
          @if (option.cost) {
            <span class="event-dialog__option-cost">{{ formatCost(option.cost) }}</span>
          }
        </button>
      }
    </div>
  </div>
}
```

### `selectResponse(responseId: string): void`

```ts
selectResponse(responseId: string): void {
  const planetId = this.activePlanetId();
  if (!planetId) return;
  this.terraformingService.resolvePhaseEvent(planetId, responseId);
  // The service clears pendingPhaseEvent from state; activeEvent() re-derives to next or null
}
```

No manual dismissal — the dialog disappears when `activeEvent()` becomes null.

### Deadline auto-expiry

The service (22-1) checks in `processYear()` whether `deadlineYear` has passed. When it does, the service applies `ignoredEffect` and clears `pendingPhaseEvent`. The dialog component sees `activeEvent()` become null and collapses automatically. No component-side timer needed.

### Pause/interaction-lock interplay

The game clock (gameYear signal) stops advancing when paused. Since `deadlineFraction` and `yearsRemaining` derive from `currentYear()`, they freeze automatically. The countdown bar CSS transition property is `width 1s linear` — it transitions during active play, is frozen during pause. No special handling needed.

If the pause/interaction-lock (Block 23) adds a `gameLocked` signal to `GameStateService`, bind `[disabled]="gameLocked() || !isOptionAvailable(option)"` on the option buttons.

---

## Positioning and z-index

The dialog mounts in `game-shell.component.html`, outside the planet panel:
```html
<!-- bottom-right corner, non-blocking -->
<app-terraforming-phase-event />
```

SCSS position: `fixed`, `bottom: var(--spacing-xl)`, `right: var(--spacing-xl)`, `z-index: var(--z-overlay)` (or a token slightly below the pause menu z-index). Max-width: `480px`. Does NOT cover the full screen — it is a card, not a modal blocker.

---

## Multiple events (stacking)

Show only the frontmost event prominently. If `pendingEvents().length > 1`, show a small indicator below: "1 more event pending". No complex queue UI needed.

---

## Assets (placeholder)

An optional event illustration area (60×60px icon) per event. If data includes an `illustrationPath`, show the image; otherwise show a small coloured sign badge (positive = green glow, negative = amber glow). No blocking on art.

---

## Narrator voice note

`description` text in the JSON must be in the calm, factual, first-person-plural narrator voice. The UI renders it verbatim — no transformation. If events authored in 22-4 need voice correction, that is 22-4's job.

---

## Out of scope

- Event roll logic + deadline application (22-1)
- Culture event content fired after resolution (22-4)
- Terraforming panel (22-2)
- Bio composer (22-5)
