# Rendering and events

## Event bus

`EventBusService` is a thin typed event emitter. It does not hold state. Use cross-feature events
that do not belong in `GameStateService`. Angular signals hold current state; RxJS subjects may
carry event history/filtering. Subscribers use `takeUntilDestroyed()`.

## Culture event queue

Owned by `CultureEventService` and persisted in save data.

```ts
interface CultureEventQueue {
  unread: CultureEventEntry[];
  current: CultureEventEntry | null;
  wasInterrupted: boolean;
}

interface CultureEventEntry {
  eventId: string;
  queuedAtYear: number;
  priority: boolean;
  wasInterrupted?: boolean;
}
```

New events enter the unread queue. Priority events displace the current event and display immediately.
After closing an event, use the normal or interrupted queue delay. Save and load the whole queue state.

## Canvas components

### OrreryComponent (Three.js)

- Own the `<canvas>` element and Three.js scene.
- Initialise in `ngAfterViewInit` and cancel RAF in `ngOnDestroy`.
- Pause when not visible through `IntersectionObserver` or route lifecycle.
- Read signals once into locals at the top of the RAF callback; never call signal getters mid-render.
- Dispose geometries, materials and textures, then dispose the renderer.
- Communicate through Angular signals/EventBus, never direct DOM mutation.

### MercuryGridComponent (Canvas 2D)

- Own the `<canvas>` element.
- Use true isometric coordinate math, RAF for animations and inverse isometric hit detection.
- Cancel RAF and remove listeners on destroy.
- Redraw on state change and per frame for animations.
