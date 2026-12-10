# Mercury architecture

## Canvas component

Mercury uses Canvas 2D with true isometric coordinate math. Use inverse isometric hit detection,
per-frame RAF animation and destroy cleanup.

```text
toScreen(col, row) → { x, y }
toGrid(x, y) → { col, row }

TILE_WIDTH = 64
TILE_HEIGHT = 32
ORIGIN_X = canvas.width / 2
ORIGIN_Y = 80
```

Draw tiles back to front by `(col + row)`. Building z-order is `row + col + building.heightTiles`.

## Mercury full-screen view

### View switching

Mercury replaces the orrery when active, instead of opening a side panel or route.
`GameShellComponent` owns `activeView: 'orrery' | 'mercury'`.

Use `[style.display]` bindings to preserve the Three.js scene across view switches. Enter Mercury
from the orrery or planets panel. Leave through an in-game button; Steam builds have no browser
back-button behavior.

### Layout

The Mercury view contains the isometric canvas, mini-map/build sidebar, production queue and
shared resources/power bar. Culture cards and toasts overlay everything at app level.

### Slot-based placement system

The Mercury map is 64×64 tiles. `mercury-map.json` defines typed slots, reservations,
adjacency and starting zones. Only available slots accept placement. Reserved slots accept only
their designated building type.

Operational building adjacency unlocks adjacent locked slots. Distant deposits require a chain;
path length/throughput does not alter flow rate, only the slot unlock cascade.

### Multi-tile footprints

Buildings may occupy multiple tiles. Footprints are stored in `mercury-buildings.json`.
All footprint tiles must have the correct slot type and be unoccupied. Draw a green/red placement
preview and centre the building sprite over the footprint.

### Building categories

Use the sidebar categories: Buildings, Units, Upgrades and Space.

### Global resource bar and Dyson coverage HUD

Mercury resources and research remain visible in both orrery and Mercury views.
The former bottom-left power slot is a global Dyson coverage target with an owned inspection modal.
Resource reservations prevent Dyson spending below configured floors.

Mercury building placement and shipping have no live local-power balance in the current architecture.

### Starting zone selection

The first Mercury visit uses a blocking zone-selection overlay. Selection is permanent.
The selected zone unlocks initial slots and the modal never re-renders after selection.

### Miner SVGs

Render miners as HTML/SVG overlays driven from isometric coordinates, not canvas-drawn sprites.
Ship placeholder SVGs and clean up movement/listener state on destroy.
