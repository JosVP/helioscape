export interface MercuryGridCanvasHandlers {
  readonly mouseMove: (event: MouseEvent) => void;
  readonly mouseLeave: () => void;
  readonly click: (event: MouseEvent) => void;
  readonly keyDown: (event: KeyboardEvent) => void;
  readonly contextMenu: (event: MouseEvent) => void;
}

export interface MercuryGridCanvasSize {
  readonly width: number;
  readonly height: number;
}

export function addMercuryGridCanvasListeners(
  canvas: HTMLCanvasElement,
  handlers: MercuryGridCanvasHandlers
): void {
  canvas.addEventListener('mousemove', handlers.mouseMove);
  canvas.addEventListener('mouseleave', handlers.mouseLeave);
  canvas.addEventListener('click', handlers.click);
  canvas.addEventListener('keydown', handlers.keyDown);
  canvas.addEventListener('contextmenu', handlers.contextMenu);
}

export function removeMercuryGridCanvasListeners(
  canvas: HTMLCanvasElement,
  handlers: MercuryGridCanvasHandlers
): void {
  canvas.removeEventListener('mousemove', handlers.mouseMove);
  canvas.removeEventListener('mouseleave', handlers.mouseLeave);
  canvas.removeEventListener('click', handlers.click);
  canvas.removeEventListener('keydown', handlers.keyDown);
  canvas.removeEventListener('contextmenu', handlers.contextMenu);
}

export function syncMercuryGridCanvasSize(canvas: HTMLCanvasElement): MercuryGridCanvasSize | null {
  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  canvas.width = Math.round(rect.width);
  canvas.height = Math.round(rect.height);
  return { width: canvas.width, height: canvas.height };
}

export function createMercuryGridResizeObserver(
  canvas: HTMLCanvasElement,
  onSize: (size: MercuryGridCanvasSize) => void
): ResizeObserver {
  const resizeObserver = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const { width, height } = entry.contentRect;
      if (width <= 0 || height <= 0) {
        onSize({ width: 0, height: 0 });
        continue;
      }
      canvas.width = Math.round(width);
      canvas.height = Math.round(height);
      onSize({ width: canvas.width, height: canvas.height });
    }
  });
  resizeObserver.observe(canvas);
  return resizeObserver;
}
