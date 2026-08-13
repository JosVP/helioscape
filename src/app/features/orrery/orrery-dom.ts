export interface OrreryCanvasHandlers {
  readonly click: (event: MouseEvent) => void;
  readonly pointerDown: (event: PointerEvent) => void;
  readonly pointerMove: (event: PointerEvent) => void;
  readonly pointerUp: (event: PointerEvent) => void;
  readonly pointerCancel: (event: PointerEvent) => void;
  readonly pointerLeave: () => void;
}

export interface OrreryObservers {
  readonly intersectionObserver: IntersectionObserver;
  readonly resizeObserver: ResizeObserver;
}

export function addOrreryCanvasListeners(canvas: HTMLCanvasElement, handlers: OrreryCanvasHandlers): void {
  canvas.addEventListener('click', handlers.click);
  canvas.addEventListener('pointerdown', handlers.pointerDown);
  canvas.addEventListener('pointermove', handlers.pointerMove);
  canvas.addEventListener('pointerup', handlers.pointerUp);
  canvas.addEventListener('pointercancel', handlers.pointerCancel);
  canvas.addEventListener('pointerleave', handlers.pointerLeave);
}

export function removeOrreryCanvasListeners(canvas: HTMLCanvasElement, handlers: OrreryCanvasHandlers): void {
  canvas.removeEventListener('click', handlers.click);
  canvas.removeEventListener('pointerdown', handlers.pointerDown);
  canvas.removeEventListener('pointermove', handlers.pointerMove);
  canvas.removeEventListener('pointerup', handlers.pointerUp);
  canvas.removeEventListener('pointercancel', handlers.pointerCancel);
  canvas.removeEventListener('pointerleave', handlers.pointerLeave);
}

export function createOrreryObservers(
  canvas: HTMLCanvasElement,
  onVisibilityChanged: (isVisible: boolean) => void,
  onResize: (rect: DOMRectReadOnly) => void
): OrreryObservers {
  const intersectionObserver = new IntersectionObserver(([entry]) => {
    onVisibilityChanged(entry?.isIntersecting ?? false);
  });
  intersectionObserver.observe(canvas);

  const resizeObserver = new ResizeObserver(([entry]) => {
    if (entry) onResize(entry.contentRect);
  });
  resizeObserver.observe(canvas);

  return { intersectionObserver, resizeObserver };
}
