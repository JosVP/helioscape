export interface OrreryCanvasHandlers {
  readonly click: (event: MouseEvent) => void;
  readonly mouseMove: (event: MouseEvent) => void;
  readonly mouseLeave: () => void;
}

export interface OrreryObservers {
  readonly intersectionObserver: IntersectionObserver;
  readonly resizeObserver: ResizeObserver;
}

export function addOrreryCanvasListeners(canvas: HTMLCanvasElement, handlers: OrreryCanvasHandlers): void {
  canvas.addEventListener('click', handlers.click);
  canvas.addEventListener('mousemove', handlers.mouseMove);
  canvas.addEventListener('mouseleave', handlers.mouseLeave);
}

export function removeOrreryCanvasListeners(canvas: HTMLCanvasElement, handlers: OrreryCanvasHandlers): void {
  canvas.removeEventListener('click', handlers.click);
  canvas.removeEventListener('mousemove', handlers.mouseMove);
  canvas.removeEventListener('mouseleave', handlers.mouseLeave);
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
