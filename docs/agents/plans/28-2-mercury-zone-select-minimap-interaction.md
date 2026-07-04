# Plan: 28-2 — Mercury: Zone Select & Minimap Interaction

**Block**: 28-2 | **Agent**: developer
**Depends on**: 25-3 (MercuryMinimapComponent), 25-8 (MercuryZoneSelectComponent + starting flow)
**Priority**: MEDIUM — zone selection is confusing and misleading

---

## Before you start

Read `src/app/features/mercury/mercury-zone-select/mercury-zone-select.component.ts` and `.html`.
Read `src/app/features/mercury/mercury-hud/minimap/minimap.component.ts`.
Read `public/data/mercury-map.json` — `startingZones` structure (names, bounds, etc.).

---

## Problem statement (from playtest)

1. **Minimap stretches full-width** inside the zone-select modal. It must respect its own aspect
   ratio (128×64 tiles → 2:1 ratio). The minimap should be shown at a fixed width/height, not
   stretched.
2. **Three yellow zone rectangles with crosshair cursors appear clickable** but clicking them does
   nothing. The expected interaction is:
   - Hovering a zone rectangle in the minimap highlights the corresponding zone card below.
   - Clicking either the minimap zone OR the zone card selects the zone (sets `mercuryActiveZone`
     and points the camera there).
3. The selected zone's card should show a highlighted/active state.
4. After zone selection the player can still scroll the map and build elsewhere — zone selection
   only determines the **starting camera position**.

---

## Architecture & Strategy

### Minimap aspect ratio

The minimap canvas `width` and `height` attributes (and CSS dimensions) must enforce 2:1.
In zone-select mode, a reasonable display size is `320×160 px` (doubled from the HUD minimap).

In `minimap.component.scss`, add a zone-select size variant:
```scss
.minimap--zone-select {
  width: 320px;
  height: 160px;
}
```

Pass `[sizeVariant]="'zone-select'"` as an input (or use a CSS class from the parent).

### Zone hover / click wiring

Add two new signals to `MercuryZoneSelectComponent`:
```ts
hoveredZoneId = signal<string | null>(null);
selectedZoneId = signal<string | null>(null);
```

The minimap component in `highlightZones` mode emits:
- `zoneHovered = output<string | null>()` — zone id under pointer (null when not over any zone).
- `zoneClicked = output<string>()` — zone id clicked.

In `MercuryZoneSelectComponent`:
- Wire `(zoneHovered)` → `hoveredZoneId.set($event)`.
- Wire `(zoneClicked)` → `selectZone($event)`.
- Zone cards: add `[class.zone-card--hovered]="hoveredZoneId() === zone.id"` and
  `[class.zone-card--selected]="selectedZoneId() === zone.id"`.
- `(click)` on zone card: `selectZone(zone.id)`.

### Minimap zone hit detection

In `minimap.component.ts` `onClick()` (already exists for HUD mode):
- In `highlightZones` mode: determine which zone (if any) the click maps to.
  Each zone has `bounds: { col, row, cols, rows }` in the map JSON.
  Map click pixel → tile → check containment in each zone's bounds.
  Emit `zoneClicked` with the matched zone id.

Add `onMouseMove(e: MouseEvent)` listener in `ngAfterViewInit` (remove in `ngOnDestroy`):
- Same tile → zone containment check.
- Emit `zoneHovered` with zone id (or null if none).
- Update cursor: `canvas.style.cursor = zoneUnderMouse ? 'pointer' : 'default'`.

### Zone selection flow

`selectZone(zoneId: string)`:
1. `selectedZoneId.set(zoneId)`.
2. Find the zone's centre tile from `bounds`.
3. Call `gameState.setMercuryActiveZone(zoneId)`.
4. Emit `zoneSelected = output<{ col: number; row: number }>()` with the centre tile — parent
   wires this to `MercuryGridComponent.jumpTo` to point camera.
5. Close zone-select modal (or show a "Confirm" button — use confirm pattern for clarity).

---

## Files to modify

| File | Change |
|---|---|
| `src/app/features/mercury/mercury-hud/minimap/minimap.component.ts` | Add `sizeVariant` input; add `zoneHovered` output; add `zoneClicked` output; `onMouseMove` handler; cursor update; zone hit detection in `onClick` |
| `src/app/features/mercury/mercury-hud/minimap/minimap.component.html` | Pass `class.minimap--zone-select` from `sizeVariant` |
| `src/app/features/mercury/mercury-hud/minimap/minimap.component.scss` | Add `.minimap--zone-select` size variant |
| `src/app/features/mercury/mercury-zone-select/mercury-zone-select.component.ts` | Add `hoveredZoneId`, `selectedZoneId` signals; `selectZone()` method; wire minimap outputs |
| `src/app/features/mercury/mercury-zone-select/mercury-zone-select.component.html` | Add hover/selected classes to zone cards; add click handler on zone cards; set minimap `sizeVariant` |
| `src/app/features/mercury/mercury-zone-select/mercury-zone-select.component.scss` | Add `.zone-card--hovered` and `.zone-card--selected` styles (token-based accent border/bg) |

---

## Subtasks

### Milestone 1 — Minimap size
- [ ] Add `sizeVariant = input<'hud' | 'zone-select'>('hud')` to minimap.
- [ ] CSS variant `.minimap--zone-select { width: 320px; height: 160px; }`.
- [ ] Pass `sizeVariant="zone-select"` from zone-select component.

### Milestone 2 — Minimap zone hit detection
- [ ] In minimap, implement `private getZoneAtPixel(x, y): string | null`.
- [ ] `onClick` in `highlightZones` mode: emit `zoneClicked`.
- [ ] `onMouseMove` in `highlightZones` mode: emit `zoneHovered`; update cursor.

### Milestone 3 — Zone select wiring
- [ ] Wire minimap outputs to zone-select signals.
- [ ] Zone cards: hover/selected styles; click handler.
- [ ] `selectZone()`: sets state, emits centre tile for camera jump.

### Milestone 4 — Verify
- [ ] Zone-select minimap renders at 2:1 ratio, not stretched.
- [ ] Hovering a minimap zone highlights matching zone card.
- [ ] Clicking minimap zone selects it; camera jumps to zone centre.
- [ ] Clicking zone card has same effect.
- [ ] Player can still pan the camera after zone selection.
