# Plan: 28-1 — Mercury: Batch Quick Fixes

**Block**: 28-1 | **Agent**: developer
**Depends on**: Block 9 (MercuryGrid), Block 25 (placement, minimap, starting flow, units)
**Priority**: MEDIUM-HIGH — many individually small but collectively important UX/data bugs

---

## Before you start

Read the relevant source files before touching each item below. Most fixes are isolated.
Read `public/data/mercury-buildings.json` and `public/data/mercury-map.json`.
Read `src/app/features/mercury/` directory structure.

---

## Fix inventory

Work through these in order. Each is a small, isolated change. Commit logically.

---

### Fix 1 — "Landing Pad" → "Launch Pad" (rename throughout)

The landing pad serves both incoming and outgoing rocket traffic. Rename to **Launch Pad** everywhere.

**Files:**
- `public/data/mercury-buildings.json` — change `id: "landing_pad"` → `"launch_pad"`, `name: "Launch Pad"`.
- `public/data/mercury-map.json` — `startingBuildSequence` step 1: `"buildingId": "launch_pad"`.
- Any TS constant or string literal referencing `"landing_pad"` in:
  - `src/app/core/systems/mercury-build.service.ts`
  - `src/app/features/mercury/` components
- Search with `grep -r "landing_pad" src/ public/` to catch all occurrences.

---

### Fix 2 — Launch Pad costs 0 GW

**File:** `public/data/mercury-buildings.json` → Launch Pad entry: set `"powerCost": 0`.
Remove any "launch costs X volatiles" display if it exists in the template.

---

### Fix 3 — Step 4 is a Factory, not Rare Metals Refinery

**Files:**
- `public/data/mercury-map.json` → `startingBuildSequence` step 4: change `"buildingId"` to the
  factory building id (check `mercury-buildings.json` for the exact id, e.g. `"factory"`).
- If the factory building does not exist in `mercury-buildings.json`, add it now with reasonable
  placeholder values: `powerCost`, `buildCost: { common_ore: X }`, correct footprint, `category: "buildings"`.

---

### Fix 4 — Rare Metals Refinery & Volatiles Extractor: cost only Common Ore

These must be buildable with early-game resources only.

**File:** `public/data/mercury-buildings.json`
- `rare_metals_refinery`: remove `rare_metals` from `buildCost`. Set `buildCost: { common_ore: N }`.
- `volatiles_extractor`: same — remove `rare_metals`. Set `buildCost: { common_ore: N }`.
  (Choose a reasonable N — suggest 20–40 common ore each, consistent with other buildings.)

---

### Fix 5 — Launch Pad: placeable only on yellow tiles

Yellow tiles are `slotType: "buildable"` (or whatever the map JSON calls the yellow zones).

**File:** `public/data/mercury-buildings.json` → Launch Pad: set `"allowedSlotType": "buildable"`.
**File:** `src/app/core/systems/mercury-build.service.ts` → `validatePlacement()`: enforce
`allowedSlotType` check. If `building.allowedSlotType` is set, the target tile's `slotType` must
match. Fail with reason `'wrong_slot_type'`.

---

### Fix 6 — Mining Outpost: only on blue "refinery slots"

Blue slots are `slotType: "mining_location"` (or `"refinery_slot"` — check map JSON).

**File:** `public/data/mercury-buildings.json` → `mining_outpost`: set `"allowedSlotType": "mining_location"`.
(Same validation code path as Fix 5.)

---

### Fix 7 — Solar Array: fix red placement tiles (should be green on valid tiles)

**Investigation required**: the placement overlay renders tiles red even on valid positions.
- Check `mercury-grid.component.ts` — how placement validity is determined for the active building.
- Check if the Solar Array `allowedSlotType` constraint in JSON accidentally over-restricts placement.
- Fix the condition so valid tiles render green and invalid tiles render red.

---

### Fix 8 — Building card text not truncated

Right-side build menu cards cut building descriptions with an ellipsis.

**File:** The building card SCSS (likely
`src/app/features/mercury/mercury-hud/build-menu/building-card/building-card.component.scss`).
Remove `overflow: hidden`, `text-overflow: ellipsis`, and `white-space: nowrap` from the
description text element. Let the card grow to fit its content.

---

### Fix 9 — Minimap pan direction inverted

Panning the camera down causes the minimap viewport indicator to move down-right; panning left moves
it down-left.

**File:** `src/app/features/mercury/mercury-hud/minimap/minimap.component.ts` (or wherever
`viewportRect` is computed from pan state).
- Audit the coordinate transform in `_computeViewportRect()`. The minimap rect must track the
  camera viewport faithfully — if pan increases rightward, the rect moves right on the minimap.
- Likely a sign or axis swap in the tile→minimap pixel transform. Fix the math.

---

### Fix 10 — Resources bar overlaps Mercury UI / queue lane

The global resources bar sits on top of Mercury's right-side panel and queue lane.

**File:** Mercury component layout SCSS — check
`src/app/features/mercury/mercury.component.scss`.
Add a `max-height` or `padding-bottom` to the Mercury container that accounts for the resources bar
height (use a token `var(--resources-bar-height)` — add the token to `tokens.scss` if absent).
Alternatively: give the Mercury root a `top: var(--resources-bar-height)` offset so it sits below
the bar rather than under it.

---

### Fix 11 — Miner units: "Train" → "Build"

**File:** `src/app/features/mercury/mercury-hud/build-menu/` — find where the miner unit action
button label is set. Change "Train" to "Build". If it comes from JSON, update the JSON.

---

### Fix 12 — Upgrades tab: empty state when nothing researched

**File:** `src/app/features/mercury/mercury-hud/upgrades-tab/upgrades-tab.component.ts` (or `.html`).
Add a `hasAnyUpgrade = computed(...)` that checks if any researched upgrade exists for Mercury.
In template: `@if (!hasAnyUpgrade()) { <p class="upgrades-tab__empty">Research upgrades in the Research Hub to unlock improvements for your Mercury base.</p> }`.

---

### Fix 13 — Overdrive: remove from upgrades tab until researched

The "Dyson Overdrive" entry shows in the upgrades tab unconditionally.

- Rename it to "Overdrive" (drop "Dyson").
- Only show it when the Overdrive research node is completed. Gate with
  `computed(() => this.gameState.isResearchComplete('overdrive'))` (use the correct research id).
- **File:** `src/app/features/mercury/mercury-hud/upgrades-tab/upgrades-tab.component.html` — wrap
  the overdrive item in `@if (overdriveResearched())`.

---

### Fix 14 — Space tab "Reserve for space projects" always visible in Mercury view

This global control currently only appears inside the Space tab.

- Move the "Reserve X% for space projects" control OUT of the space tab and INTO a persistent
  location in the Mercury HUD (e.g. bottom of the sidebar, or a small sticky strip above the
  queue lane).
- **Files:** Remove from space-tab template; add to sidebar or mercury main layout.

---

## Subtasks

Run each fix as a separate small edit. After all 14 fixes:
- [ ] `ng build` — no compile errors.
- [ ] Launch Mercury — resources bar visible above (not over) the grid area.
- [ ] Start a new game — building cards show full text.
- [ ] Enter building placement mode for Launch Pad — only yellow tiles are green.
- [ ] Enter placement for Mining Outpost — only blue/mining tiles are green.
- [ ] Upgrades tab: empty state shown on fresh save.
