# Plan: 27-1 — Europa Launch Window: Priority Event with Game Pause

**Block**: 27-1 | **Agent**: developer
**Depends on**: 26-3 (GameLoopService.pauseFor / resumeFor must already be implemented)
**Priority**: CRITICAL — players miss the Europa launch window because it has no modal

---

## What is broken

The Venus opening decision (`venus_od_europa_impact`) has an implicit window:
available from year 20, closes at year 100 (see `irreversibilityWarning` in `terraforming.json`).
Currently nothing alerts the player. If they are on Mercury or anywhere else, the window passes
silently and `venusOpeningDecision` stays `null` forever.

The `CultureEventService._checkEuropaTrigger()` that already exists handles the **Earth's
Europa impact mission** — that is a separate mechanic. This plan adds a new trigger for the
**Venus spin-up launch window**.

---

## Files to change

| File | What changes |
|---|---|
| `src/app/core/models/culture-event.model.ts` | Add `pauseGame?: boolean` field |
| `src/app/core/systems/culture-event.service.ts` | Pause/resume game for `pauseGame` events; add Venus window trigger |
| `src/app/features/culture-events/culture-event-card/culture-event-card.component.ts` | Block Escape on events where `event.priority && choices.length > 0` |
| `public/data/culture-events.json` | Add `ce_venus_launch_window` event JSON |

---

## Change 1 — Model: add `pauseGame` flag

**File**: `src/app/core/models/culture-event.model.ts`

Find the `CultureEvent` interface. The field `priority: boolean` already exists.
Add `pauseGame` directly after it:

**Before:**
```ts
export interface CultureEvent {
  id: string;
  title: string;
  narratorText: string; // 1-3 paragraphs, \n\n between paragraphs
  portrait: string; // SVG asset path
  choices: CultureEventChoice[];
  tags: ('naturalist' | 'architect')[];
  trigger: CultureEventTrigger;
  presentation?: 'modal' | 'notification';
  priority: boolean; // true = displaces current event
}
```

**After:**
```ts
export interface CultureEvent {
  id: string;
  title: string;
  narratorText: string; // 1-3 paragraphs, \n\n between paragraphs
  portrait: string; // SVG asset path
  choices: CultureEventChoice[];
  tags: ('naturalist' | 'architect')[];
  trigger: CultureEventTrigger;
  presentation?: 'modal' | 'notification';
  priority: boolean; // true = displaces current event
  pauseGame?: boolean; // true = pause loop when showing; resume on close
}
```

---

## Change 2 — CultureEventService: pause/resume on `pauseGame` events

**File**: `src/app/core/systems/culture-event.service.ts`

### 2a — Add GameLoopService injection
At the top of the class (after `private readonly eventBus = inject(EventBusService);`), add:
```ts
private readonly gameLoop = inject(GameLoopService);
```

Add the import at the top of the file:
```ts
import { GameLoopService } from '@app/core/services/game-loop.service';
```

### 2b — Pause in `_displayEvent()`
Find the `private _displayEvent(entry: CultureEventEntry): void` method.
After `this._currentEntry.set(entry);`, add:

```ts
// Pause the game loop if this event requires a player decision.
if (eventDef.pauseGame) {
  this.gameLoop.pauseFor('culture-event');
}
```

Full context for the insertion point:
```ts
  private _displayEvent(entry: CultureEventEntry): void {
    // Guard: skip if the event definition was removed from JSON.
    const eventDef = this.data.getCultureEvent(entry.eventId);
    if (!eventDef) {
      console.warn(
        `[CultureEventService] _displayEvent: event definition not found for "${entry.eventId}" — skipping`,
      );
      return;
    }

    this._currentEntry.set(entry);

    // Pause the game loop if this event requires a player decision.
    if (eventDef.pauseGame) {
      this.gameLoop.pauseFor('culture-event');
    }

    const currentYear = untracked(() => this.gameState.gameYear());
```

### 2c — Resume in `closeCurrentEvent()`
Find `closeCurrentEvent(): void`. After `this._currentEntry.set(null);`, add:

```ts
// Resume the loop if it was paused for this event.
const def = this.data.getCultureEvent(entry.eventId);
if (def?.pauseGame) {
  this.gameLoop.resumeFor('culture-event');
}
```

Full context for the insertion point:
```ts
  closeCurrentEvent(): void {
    const entry = this._currentEntry();
    if (!entry) return;

    // Capture before nulling so the breather delay is correct.
    const wasInterrupted = entry.wasInterrupted;

    // Use removeEventFromQueue so we find the entry by id regardless of its
    // position — priority re-ordering can shift entries around.
    this.gameState.removeEventFromQueue(entry.eventId);
    this._currentEntry.set(null);

    // Resume the loop if it was paused for this event.
    const def = this.data.getCultureEvent(entry.eventId);
    if (def?.pauseGame) {
      this.gameLoop.resumeFor('culture-event');
    }

    // NOTE: setTimeout in a service is acceptable here — this is a short UI
```

### 2d — Add Venus launch window trigger
At the bottom of the `_checkEuropaTrigger(year: number)` method, call the new method.
But cleaner: add a new private method `_checkVenusLaunchWindowTrigger(year: number)` and
call it from the year-effect `untracked` block alongside the existing `_checkEuropaTrigger`.

**Find this block in `constructor()`:**
```ts
    effect(() => {
      const year = this.gameState.gameYear();
      untracked(() => {
        this._checkYearTriggers(year);
        this._checkEuropaTrigger(year);
      });
    });
```

**Change to:**
```ts
    effect(() => {
      const year = this.gameState.gameYear();
      untracked(() => {
        this._checkYearTriggers(year);
        this._checkEuropaTrigger(year);
        this._checkVenusLaunchWindowTrigger(year);
      });
    });
```

**Add the new private method** (below `_checkEuropaTrigger`):
```ts
  /**
   * Fires a priority event when the Venus Europa launch window is about to close.
   * The window is year 20–100. We warn at year 85 (15 years before close).
   * Only fires if the player hasn't committed a Venus opening decision yet.
   */
  private _checkVenusLaunchWindowTrigger(year: number): void {
    const WARN_YEAR = 85;
    const venusState = this.gameState.terraforming()['venus'];
    if (!venusState) return;
    if (venusState.venusOpeningDecision !== null) return;
    if (year !== WARN_YEAR) return;
    if (this._isAlreadyFired('ce_venus_launch_window')) return;
    this.queueEvent('ce_venus_launch_window', true);
  }
```

---

## Change 3 — CultureEventCard: block Escape on priority choice events

**File**: `src/app/features/culture-events/culture-event-card/culture-event-card.component.ts`

Find the `onKeyDown` handler. When the event has `priority: true` AND has choices (meaning the
player must actively decide), Escape should do nothing.

**Before:**
```ts
  @HostListener('document:keydown', ['$event'])
  onKeyDown(e: KeyboardEvent): void {
    if (!this.isVisible()) return;
    if (this.gameState.interactionLocked()) return;

    const choices = this.event()?.choices ?? [];

    if (e.key === 'Escape') {
      e.preventDefault();
      this.onContinue();
    } else if (e.key === 'Enter' || e.key === ' ') {
```

**After:**
```ts
  @HostListener('document:keydown', ['$event'])
  onKeyDown(e: KeyboardEvent): void {
    if (!this.isVisible()) return;
    if (this.gameState.interactionLocked()) return;

    const ev = this.event();
    const choices = ev?.choices ?? [];

    if (e.key === 'Escape') {
      e.preventDefault();
      // Priority events with choices require a deliberate decision — Escape is blocked.
      if (ev?.priority && choices.length > 0) return;
      this.onContinue();
    } else if (e.key === 'Enter' || e.key === ' ') {
```

---

## Change 4 — Culture events JSON: add `ce_venus_launch_window`

**File**: `public/data/culture-events.json`

Add a new entry to the root array (or wherever existing entries are stored). Follow the narrator
voice: calm, measured, advisory. Do NOT use the word "you" — narrator speaks to the civilisation.

```json
{
  "id": "ce_venus_launch_window",
  "title": "The Europa Window",
  "narratorText": "The trajectory window for Europa is open. The ice moon hangs in a corridor that will not repeat for another century.\n\nThe question has always been whether Venus should inherit Europa's water, its minerals, its angular momentum — or whether the search for life should take precedence. There is no third option. The window closes at year 100.\n\nThis is the moment to commit, or to let it pass.",
  "portrait": "assets/ai/svg/culture-events/ce_venus_launch_window.svg",
  "choices": [
    {
      "id": "ce_vlw_commit",
      "label": "Commit Europa to Venus",
      "tag": "architect",
      "effects": [
        { "type": "set_venus_spin", "value": "europa_impact" }
      ]
    },
    {
      "id": "ce_vlw_pass",
      "label": "Let the window pass",
      "tag": "",
      "effects": []
    }
  ],
  "tags": ["architect"],
  "trigger": {
    "type": "year_reached",
    "year": 85
  },
  "presentation": "modal",
  "priority": true,
  "pauseGame": true
}
```

**Note**: The `"set_venus_spin"` effect type is not yet handled by `TechEffect` — add it to the
effect type union in `tech-tree.model.ts` OR handle it in `CultureEventService.applyChoice()`:

In `applyChoice()` in `culture-event.service.ts`, after the tag-based tag handling, add:
```ts
    for (const effect of choice.effects) {
      if (effect.type === 'set_venus_spin' && (effect.value === 'wild' || effect.value === 'europa_impact')) {
        this.gameState.setVenusOpeningDecision(effect.value);
      }
    }
```

If `TechEffect` doesn't support `set_venus_spin` yet, use a discriminated union extension:
```ts
// In tech-tree.model.ts, add to the TechEffect type union:
| { type: 'set_venus_spin'; value: 'wild' | 'europa_impact' }
```

---

## Change 5 — Placeholder portrait SVG

Create `public/assets/ai/svg/culture-events/ce_venus_launch_window.svg`.
Use the `create-placeholder-svg` skill. Suggested: 400×300, deep space / Venus glow scene.
Mark with `<!-- PLACEHOLDER -->` comment and a visible label.

Minimum viable placeholder:
```svg
<!-- PLACEHOLDER: ce_venus_launch_window.svg — replace with final art -->
<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
  <rect width="400" height="300" fill="#0a0a1a"/>
  <circle cx="200" cy="150" r="80" fill="#e8b060" opacity="0.6"/>
  <circle cx="200" cy="150" r="60" fill="#c07030"/>
  <circle cx="320" cy="80" r="20" fill="#b0d8f0" opacity="0.7"/>
  <text x="200" y="280" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#666">PLACEHOLDER — Europa Launch Window</text>
</svg>
```

---

## Verification checklist

1. Advance game year to 85 with `venusOpeningDecision === null`.
   **Expected**: `ce_venus_launch_window` modal appears over whatever screen is active.
2. **Expected**: Game is paused (year counter stops). Speed controls disabled.
3. Press Escape. **Expected**: Nothing happens (priority choice event blocks Escape).
4. Click "Commit Europa to Venus". **Expected**: `venusOpeningDecision` set to `'europa_impact'`. Modal closes. Game resumes.
5. New save/load. Advance to year 85. **Expected**: Event fires again IF decision was not yet committed; does not fire again if already committed.
6. Save at year 84, reload, advance to year 85 with `venusOpeningDecision = null`. **Expected**: event fires exactly once.
7. Click "Let the window pass". **Expected**: Modal closes. Game resumes. `venusOpeningDecision` stays `null`.
8. `ng build` — zero TypeScript errors.


