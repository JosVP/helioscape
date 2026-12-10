# Overview and folder structure

## Tech stack

| Layer | Technology | Purpose |
|---|---|---|
| Framework | Angular (latest, standalone) | All UI, state, routing |
| 3D orrery | Three.js | Planet spheres, orbital animation |
| Mercury grid | Canvas 2D | Isometric tile grid, building sprites |
| Illustrations | Inline SVG | Vignettes, building sprites, icons |
| Styling | SCSS + CSS custom properties | Design tokens, component styles |
| Desktop shell | Tauri | Steam distribution, native file I/O |
| Data | JSON files | All game content, loaded at startup |
| State | Angular signals | Single source of truth |

## Folder structure

```text
src/
├── app/
│   ├── core/
│   │   ├── models/               # TypeScript interfaces only, no logic
│   │   ├── services/             # Singleton infrastructure services
│   │   └── systems/              # Game logic services
│   ├── features/                 # Standalone UI components
│   ├── shared/                   # Reusable components, pipes and utilities
│   └── app.component.ts
├── data/                         # JSON content files
├── styles/                       # Tokens and global styles
└── assets/
public/data/                        # Runtime colonization and game JSON
src-tauri/                          # Tauri shell — do not edit manually
```
