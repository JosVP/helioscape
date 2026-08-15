export interface OrreryShipmentVisualConfig {
  readonly dotSizePx: number;
  readonly trailOpacity: number;
  readonly trailLength: number;
  readonly colors: OrreryShipmentColorPalette;
}

export interface OrreryShipmentColorPalette {
  readonly ship: string;
  readonly ice: string;
  readonly materials: string;
  readonly cargo: string;
}
