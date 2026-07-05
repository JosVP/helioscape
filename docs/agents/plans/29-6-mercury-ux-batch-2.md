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
| F | Space components missing icons (orbital lasers, orbital relay, sky hook) | `public/assets/svg/` |

---

## Bug A — Minimap black lines between tiles

### Root cause
The zone selection minimap renders tiles with a 1px gap between them, causing black lines on
non-retina screens when a fractional pixel falls between tiles. The main HUD minimap likely uses
a different rendering approach or tile sizing that avoids this.

**File**: Find the zone-select minimap canvas component (likely `mercury-zone-map.component.ts`
or similar — search for the canvas that renders the zone-select view).

### Fix
In the canvas render function for the zone-select minimap, ensure the tile width and height are
computed as `Math.ceil(canvasWidth / cols)` and `Math.ceil(canvasHeight / rows)` rather than
`Math.floor`. Use `Math.round` for tile positions: `x = Math.round(col * tileW)`. This prevents
sub-pixel gaps.

Alternatively, add `1` to the width/height of each tile rect to bleed into the gap:
```ts
ctx.fillRect(x, y, tileW + 1, tileH + 1); // +1 to bleed into adjacent tile
```

Pick the approach that matches the existing minimap (top-right HUD) and apply the same.

---

## Bug B — Hovering zone card doesn't highlight minimap rectangle

### Root cause
The zone-select minimap already highlights a zone when you hover its rectangle.
The reverse (hover card → highlight minimap) is missing.

**File**: `src/app/features/mercury/mercury-zone-select/` (find the zone selection component).

### Fix

The zone select component needs a `hoveredZoneId` signal shared between the card list and the minimap.

In the parent zone-select component:
```ts
readonly hoveredZoneId = signal<string | null>(null);
```

Pass it down to both:
- Card list: `(mouseenter)` on each card → `hoveredZoneId.set(zone.id)`, `(mouseleave)` → `hoveredZoneId.set(null)`
- Minimap: receives `hoveredZoneId` as an input and highlights the matching zone rect with a brighter border/fill

In the minimap canvas render, add a highlight pass:
```ts
// After drawing all zones, redraw the hovered zone with a highlight
const hovered = this.hoveredZoneId();
if (hovered) {
  const zone = this.zones().find(z => z.id === hovered);
  if (zone) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(zone.x, zone.y, zone.w, zone.h);
  }
}
```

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
Some space components (like Orbital Deployment Network) show "already queued or built" when
`maxInstances` is reached. Others (like Precipitation Engine) do not. The display is inconsistent.

**File**: `src/app/features/mercury/mercury-hud/sidebar/sidebar.component.html`

### Fix

The `canBuildComponent(componentId, targetPlanet)` method already returns `false` when at max.
The template needs to show current count and max consistently for ALL components.

In the component class, add a method:
```ts
componentBuildCount(componentId: string, targetPlanet: string): number {
  return this._countQueuedAndBuilt(componentId, targetPlanet);
}

componentMaxInstances(componentId: string): number | null {
  return this.dataService.getMercuryComponent(componentId)?.maxInstances ?? null;
}
```

Wait — `_countQueuedAndBuilt` is private in `MercuryBuildService`. Expose it:
```ts
// In mercury-build.service.ts, add public method:
countQueuedAndBuilt(componentId: string, targetPlanet: string): number {
  return this._countQueuedAndBuilt(componentId, targetPlanet);
}
```

In the space tab template, for each component card, add a count badge:
```html
@let max = buildService.componentMaxInstances(component.id);
@if (max !== null) {
  <span class="mercury-sidebar__count-badge">
    {{ buildService.countQueuedAndBuilt(component.id, targetPlanet) }} / {{ max }}
  </span>
}
@if (!buildService.canBuildComponent(component.id, targetPlanet)) {
  <span class="mercury-sidebar__max-badge">Max reached</span>
}
```

---

## Bug F — Missing icons for space components

**Files**: `public/assets/svg/mercury/orbital-laser.svg`, `orbital-relay.svg`, `sky-hook.svg`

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
