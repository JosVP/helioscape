# Plan: 29-6 — Mercury UX Batch 2

**Block**: 29-6 | **Agent**: developer + ui-ux-specialist
**Depends on**: 28-1 (mercury quick fixes), 28-2 (minimap interaction)
**Priority**: MEDIUM — polish and usability issues found in playtest

---

## Bugs covered

| # | Finding | File |
|---|---|---|
| A | Minimap in zone selection has black lines between tiles | `mercury-zone-map` component |
| B | Hovering a zone card doesn't highlight its rectangle in the minimap | `mercury-zone-map` + sidebar |
| C | Upgrades tab shows ALL upgrades, not just researched ones | `sidebar.component.ts` |
| D | Resources bar overlaps mercury UI / queue lane | `mercury.component.scss` / layout |
| E | Space tab: missing "already queued/built" badge on some components; no max/current count | `sidebar.component.html` |
| F | Space components missing icons (orbital lasers, orbital relay, sky hook) | `public/assets/ai/svg/` |

---

## Bug A — Minimap black lines between tiles

### Root cause
**File**: `src/app/features/mercury/mercury-hud/minimap/minimap.component.ts`

The `draw()` method renders terrain via `ImageData`, setting one pixel per tile:
```ts
const idx = (py * w + px) * 4;
data[idx] = r; data[idx + 1] = g; data[idx + 2] = b; data[idx + 3] = 255;
```

With an isometric grid of 128×128 tiles mapped to a ~200px canvas, adjacent tiles
frequently map to adjacent pixel columns but not always — the `Math.round()` on the
isometric x-coordinate can skip a column, leaving a 1px-wide gap filled by the
`ctx.fillStyle = '#131418'` background drawn at the start of `draw()`.

### Fix

**File**: `src/app/features/mercury/mercury-hud/minimap/minimap.component.ts`

In the terrain `imageData` loop (search for the line `data[idx] = r;`), add a right-neighbour
pixel to fill the gap:

**Before:**
```ts
        if (px >= 0 && px < w && py >= 0 && py < h) {
          const idx = (py * w + px) * 4;
          data[idx] = r; data[idx + 1] = g; data[idx + 2] = b; data[idx + 3] = 255;
        }
```

**After:**
```ts
        if (px >= 0 && px < w && py >= 0 && py < h) {
          const idx = (py * w + px) * 4;
          data[idx] = r; data[idx + 1] = g; data[idx + 2] = b; data[idx + 3] = 255;
          // Also fill right neighbour to prevent 1px gap in isometric projection
          if (px + 1 < w) {
            const idx2 = (py * w + px + 1) * 4;
            data[idx2] = r; data[idx2 + 1] = g; data[idx2 + 2] = b; data[idx2 + 3] = 255;
          }
        }
```

This matches the approach used for slots (`fillRect(x, y, 2, 1)`) and buildings
(`fillRect(x, y, 3, 2)`) which already use wider fills to avoid gaps.

---

## Bug B — Hovering zone card doesn't highlight minimap rectangle

### Root cause
**Files**:
- `src/app/features/mercury/mercury-hud/zone-select/zone-select.component.ts` — has `hoveredZoneId = signal<string | null>(null)`, set by card `(mouseenter)` / `(mouseleave)` events
- `src/app/features/mercury/mercury-hud/minimap/minimap.component.ts` — has `_hoveredZoneId` (PRIVATE signal) set by mouse events on the canvas itself

The zone-select component's `hoveredZoneId` is NOT connected to the minimap. The minimap
only highlights a zone when the user hovers the minimap canvas — not when they hover a card.

### Fix

#### Step 1 — Add `externalHoveredZoneId` input to the minimap

**File**: `src/app/features/mercury/mercury-hud/minimap/minimap.component.ts`

Find the existing inputs (around line 40):
```ts
  readonly viewportRect = input<ViewportRect | null>(null);
  readonly highlightZones = input(false);
  readonly sizeVariant = input<'hud' | 'zone-select'>('hud');
```

Add one more:
```ts
  readonly viewportRect = input<ViewportRect | null>(null);
  readonly highlightZones = input(false);
  readonly sizeVariant = input<'hud' | 'zone-select'>('hud');
  /** External zone to highlight (e.g. from hovering a zone card). Merged with canvas-hover. */
  readonly externalHoveredZoneId = input<string | null>(null);
```

Find the `effect()` in the `constructor()`:
```ts
    effect(() => {
      this.gameState.mercuryBuildings();
      this.viewportRect();
      this.highlightZones();
      this.sizeVariant();
      this._hoveredZoneId();
      untracked(() => this.scheduleRedraw());
    });
```

Add `this.externalHoveredZoneId();` to the tracked values:
```ts
    effect(() => {
      this.gameState.mercuryBuildings();
      this.viewportRect();
      this.highlightZones();
      this.sizeVariant();
      this._hoveredZoneId();
      this.externalHoveredZoneId();
      untracked(() => this.scheduleRedraw());
    });
```

In `draw()`, find (around line 272):
```ts
      const hoveredId = this._hoveredZoneId();
```

Change to:
```ts
      // Canvas hover takes priority; fall back to external hover from zone card list.
      const hoveredId = this._hoveredZoneId() ?? this.externalHoveredZoneId();
```

#### Step 2 — Bind from zone-select template

**File**: `src/app/features/mercury/mercury-hud/zone-select/zone-select.component.html`

Find the `<app-mercury-minimap>` usage:
```html
      <app-mercury-minimap
        [highlightZones]="true"
        [sizeVariant]="'zone-select'"
        (zoneHovered)="hoveredZoneId.set($event)"
        (zoneClicked)="selectZone($event)"
      />
```

Add the new input binding:
```html
      <app-mercury-minimap
        [highlightZones]="true"
        [sizeVariant]="'zone-select'"
        [externalHoveredZoneId]="hoveredZoneId()"
        (zoneHovered)="hoveredZoneId.set($event)"
        (zoneClicked)="selectZone($event)"
      />
```

The card `(mouseenter)` / `(mouseleave)` bindings already set `hoveredZoneId` — no changes
needed in `zone-select.component.ts`.

---

## Bug C — Upgrades tab shows all upgrades, not just researched

### Root cause
`readonly upgrades = computed(() => this.dataService.getAllMercuryUpgrades())` — returns
ALL upgrades from JSON, unfiltered.

**File**: `src/app/features/mercury/mercury-hud/sidebar/sidebar.component.ts`

### Fix

Change the `upgrades` computed to filter by `unlockCondition`:
```ts
readonly upgrades = computed(() => {
  const completedTechs = this.gameState.completedTechs();
  return this.dataService.getAllMercuryUpgrades().filter(
    (u) => u.unlockCondition === null || completedTechs.includes(u.unlockCondition),
  );
});
```

Also update `hasAnyUpgrade` to just check if `upgrades().length > 0`:
```ts
readonly hasAnyUpgrade = computed(() => this.upgrades().length > 0 || this.overdriveResearched());
```

---

## Bug D — Resources bar overlaps mercury UI

This was already in plan 28-1. If still not fixed, the issue is that Mercury's viewport height
includes area behind the resources bar.

**File**: Check `src/app/features/mercury/mercury.component.scss` or the global layout.

### Fix
The Mercury feature component root should have:
```scss
:host {
  display: block;
  height: calc(100vh - var(--resources-bar-height, 48px));
  overflow: hidden;
}
```

Check what the resources bar height CSS variable is called. Use `48px` as a fallback. If the
`--resources-bar-height` token is not defined in `tokens.scss`, add it as `48px`.

---

## Bug E — Space tab: missing "already queued/built" state + no max/current count

### Root cause
Some space components show "already queued or built" when `maxInstances` is reached; others
don't. The count display is missing.

### Fix

#### Step 1 — Expose `_countQueuedAndBuilt` as a public method

**File**: `src/app/core/systems/mercury-build.service.ts`

Find the private method `_countQueuedAndBuilt` (around line 308). Add a public wrapper directly
above or below it:
```ts
/** Returns the number of instances of this component currently in-queue or already built. */
countQueuedAndBuilt(componentId: string, targetPlanet: string): number {
  return this._countQueuedAndBuilt(componentId, targetPlanet);
}
```

#### Step 2 — Add helpers to the sidebar component

**File**: `src/app/features/mercury/mercury-hud/sidebar/sidebar.component.ts`

The sidebar already injects `MercuryBuildService` as `private readonly mercuryBuild`.
Add two methods (use the existing private field, not the service directly in the template):
```ts
componentBuildCount(componentId: string, targetPlanet: string): number {
  return this.mercuryBuild.countQueuedAndBuilt(componentId, targetPlanet);
}

componentMaxInstances(componentId: string): number | null {
  return this.dataService.getMercuryComponent(componentId)?.maxInstances ?? null;
}
```

#### Step 3 — Add count badge to the space tab template

**File**: `src/app/features/mercury/mercury-hud/sidebar/sidebar.component.html`

In the Space tab section, for each component card, add a count badge inside the card:
```html
@let max = componentMaxInstances(component.id);
@if (max !== null) {
  <span class="mercury-sidebar__count-badge">
    {{ componentBuildCount(component.id, targetPlanet()) }} / {{ max }}
  </span>
}
@if (!mercuryBuild.canBuildComponent(component.id, targetPlanet())) {
  <span class="mercury-sidebar__max-badge">Max reached</span>
}
```

Note: `mercuryBuild` must be changed from `private` to `protected` or the template calls should
go through wrapper methods. Simplest fix: change `private readonly mercuryBuild` to
`protected readonly mercuryBuild` in the component class, OR wrap `canBuildComponent` the same
way as `componentBuildCount` above.

---

## Bug F — Missing icons for space components

**Files**: `public/assets/ai/svg/mercury/orbital-laser.svg`, `orbital-relay.svg`, `sky-hook.svg`

### Fix
Create placeholder SVGs using the `create-placeholder-svg` skill.
Suggested size: 64×64.

Orbital Laser: dark background, diagonal line (beam) with a small circle at top.
Orbital Relay: dark background, satellite dish shape (semicircle + stick).
Sky Hook: dark background, arc shape with a vertical line descending.

Add `<!-- PLACEHOLDER -->` marker to each.

Then in `public/data/mercury-components.json`, ensure the `icon` field for these three
components points to the new SVG paths.

---

## Verification checklist

1. Open zone-select minimap. **Expected**: no black gap lines between tiles.
2. Hover a zone card in the list. **Expected**: the corresponding yellow rectangle in the minimap gets a bright white border highlight.
3. Open Upgrades tab with no researched upgrades. **Expected**: empty state message only.
4. Research an upgrade. **Expected**: it appears in the Upgrades tab.
5. Open Mercury. Resources bar. **Expected**: the mercury view ends at the top of the resources bar, no overlap.
6. Open Space tab. **Expected**: every component shows current/max count. If at max, shows "Max reached". All components that have `maxInstances` display it consistently.
7. Open Space tab. **Expected**: Orbital Laser, Orbital Relay, and Sky Hook all have visible icons (placeholder SVGs).
8. `ng build` — zero TypeScript errors.
