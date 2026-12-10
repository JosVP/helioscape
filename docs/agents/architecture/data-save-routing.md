# Data, save, routing and platform integration

## Data loading

`DataService` loads all JSON at app startup. Data is immutable after load. `app.config.ts` uses
`APP_INITIALIZER` so all data is available before components render.

```ts
@Injectable({ providedIn: 'root' })
export class DataService {
  async loadAll(): Promise<void> {
    // Fetch public/data JSON and build typed immutable catalogs.
  }
}
```

## Save system

`SaveService` serialises/deserialises the exact current `SerializedGameState` schema.
Three save slots plus autosave slot 0. Tauri writes through approved APIs; browser development
falls back to `localStorage`.

No save versions, migrations or missing-field compatibility defaults. Development save changes
invalidate old saves; reset fixtures and serialization together.

Tauri persistence is guarded:

```ts
const isTauri = '__TAURI__' in window;
```

Use plugin-store only through `SaveService` for atomic Tauri saves.

## Routing

Minimal routing has title and game routes:

```ts
export const routes: Routes = [
  { path: '', component: TitleScreenComponent },
  { path: 'game', component: GameShellComponent },
];
```

`GameShellComponent` owns the in-game HUD, orrery and overlays. `/game` starts or loads a game.

## Tauri integration points

Tauri is invoked only for save/load file I/O and approved window/system APIs.
Only `SaveService` and `SettingsService` touch Tauri APIs. Browser development uses fallbacks.
