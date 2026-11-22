import { DOCUMENT } from '@angular/common';
import {
  AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, OnDestroy, ViewChild,
  computed, effect, inject, input, output, signal, untracked,
} from '@angular/core';
import type { ResearchLayoutData } from '@app/core/models';
import { PlanetPreviewComponent } from '@app/shared/components/planet-preview/planet-preview.component';
import { ResearchHexTileComponent } from '../research-hex-tile/research-hex-tile.component';
import type { ResearchMapLine, ResearchMapNode } from '../research-hub-view.model';
import { researchHubLayoutEditor } from './research-layout-editor';
import {
  applyLinePositions, applyNodeOverrides, boundsFor, buildRegionMarkers, classForLine, pathForLine,
} from './research-map-geometry';

interface DragState {
  readonly pointerId: number;
  readonly startX: number;
  readonly startY: number;
  readonly originX: number;
  readonly originY: number;
}

@Component({
  selector: 'app-research-hex-map',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PlanetPreviewComponent, ResearchHexTileComponent],
  templateUrl: './research-hex-map.component.html',
  styleUrl: './research-hex-map.component.scss',
})
export class ResearchHexMapComponent implements AfterViewInit, OnDestroy {
  readonly nodes = input.required<ResearchMapNode[]>();
  readonly lines = input.required<ResearchMapLine[]>();
  readonly layout = input.required<ResearchLayoutData>();
  readonly selectedNodeId = input<string | null>(null);
  readonly layoutEditorEnabled = input(false);
  readonly recentlyCompletedIds = input<ReadonlySet<string>>(new Set());
  readonly newlyAvailableIds = input<ReadonlySet<string>>(new Set());

  readonly nodeSelected = output<string>();

  @ViewChild('viewport') private viewportRef?: ElementRef<HTMLElement>;
  private readonly documentRef = inject(DOCUMENT);
  private readonly layoutEditor = new researchHubLayoutEditor();

  readonly panX = signal(0);
  readonly panY = signal(0);
  readonly zoom = signal(0.82);
  readonly isDragging = signal(false);
  readonly isEditing = this.layoutEditor.isEditing;
  readonly hasLayoutChanges = this.layoutEditor.hasChanges;
  private dragState: DragState | null = null;
  private lastAutoCenteredNodeId: string | null = null;
  private resizeObserver: ResizeObserver | null = null;

  readonly editableNodes = computed(() => applyNodeOverrides(this.nodes(), this.layoutEditor.overrides()));
  readonly editableLines = computed(() => applyLinePositions(this.lines(), this.editableNodes()));
  readonly bounds = computed(() => boundsFor(this.editableNodes()));
  readonly viewBox = computed(() => {
    const bounds = this.bounds();
    return `${bounds.minX} ${bounds.minY} ${bounds.width} ${bounds.height}`;
  });
  readonly regionMarkers = computed(() => buildRegionMarkers(this.layout()));

  readonly activeRegionId = computed(() => {
    const selectedId = this.selectedNodeId();
    return this.editableNodes().find((node) => node.entry.node.id === selectedId)?.region ?? null;
  });
  readonly zoomPercent = computed(() => Math.round(this.zoom() * 100));
  readonly mapTransform = computed(
    () => `translate3d(${this.panX()}px, ${this.panY()}px, 0) scale(${this.zoom()})`
  );

  constructor() {
    effect(() => {
      const selectedId = this.selectedNodeId();
      if (!selectedId || !this.viewportRef) return;
      if (selectedId === this.lastAutoCenteredNodeId) return;
      this.lastAutoCenteredNodeId = selectedId;
      untracked(() => this.centerNode(selectedId));
    });
  }

  ngAfterViewInit(): void {
    this.resizeObserver = new ResizeObserver(() => {
      const selectedId = this.selectedNodeId();
      if (selectedId) this.centerNode(selectedId);
    });
    if (this.viewportRef) {
      this.resizeObserver.observe(this.viewportRef.nativeElement);
    }

    const selectedId = this.selectedNodeId();
    if (selectedId) {
      this.lastAutoCenteredNodeId = selectedId;
      this.centerNode(selectedId);
    }
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
  }

  centerNode(nodeId: string): void {
    const viewport = this.viewportRef?.nativeElement;
    if (!viewport) return;
    const node = this.editableNodes().find((candidate) => candidate.entry.node.id === nodeId);
    if (!node) return;
    this.panX.set(viewport.clientWidth / 2 - node.x * this.zoom());
    this.panY.set(viewport.clientHeight / 2 - node.y * this.zoom());
  }

  centerRegion(regionId: string): void {
    const marker = this.regionMarkers().find((candidate) => candidate.id === regionId);
    const viewport = this.viewportRef?.nativeElement;
    if (!marker || !viewport) return;
    this.panX.set(viewport.clientWidth / 2 - marker.x * this.zoom());
    this.panY.set(viewport.clientHeight / 2 - marker.y * this.zoom());
  }

  adjustZoom(delta: number): void {
    this.zoom.update((current) => Math.min(1.2, Math.max(0.5, current + delta)));
    const selectedId = this.selectedNodeId();
    if (selectedId) this.centerNode(selectedId);
  }

  resetView(): void {
    this.zoom.set(0.82);
    const selectedId = this.selectedNodeId();
    if (selectedId) this.centerNode(selectedId);
  }

  onPointerDown(event: PointerEvent): void {
    if ((event.target as HTMLElement).closest('button')) return;
    event.preventDefault();
    const viewport = this.viewportRef?.nativeElement;
    if (!viewport) return;
    viewport.setPointerCapture(event.pointerId);
    this.dragState = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: this.panX(),
      originY: this.panY(),
    };
    this.isDragging.set(true);
  }

  onPointerMove(event: PointerEvent): void {
    if (this.layoutEditor.moveNode(event, this.zoom())) return;
    const drag = this.dragState;
    if (!drag || drag.pointerId !== event.pointerId) return;
    this.panX.set(drag.originX + event.clientX - drag.startX);
    this.panY.set(drag.originY + event.clientY - drag.startY);
  }

  onPointerUp(event: PointerEvent): void {
    const viewport = this.viewportRef?.nativeElement;
    if (viewport && this.layoutEditor.endNodeDrag(event, viewport)) return;
    if (this.dragState?.pointerId !== event.pointerId) return;
    this.viewportRef?.nativeElement.releasePointerCapture(event.pointerId);
    this.dragState = null;
    this.isDragging.set(false);
  }

  onTileSelected(nodeId: string): void {
    if (this.isEditing()) return;
    this.nodeSelected.emit(nodeId);
  }

  onNodePointerDown(event: PointerEvent, node: ResearchMapNode): void {
    const viewport = this.viewportRef?.nativeElement;
    if (viewport) this.layoutEditor.beginNodeDrag(event, node, viewport);
  }

  toggleLayoutEditor(): void {
    if (this.layoutEditorEnabled()) this.layoutEditor.toggle();
  }

  resetLayout(): void {
    this.layoutEditor.reset();
  }

  exportLayout(): void {
    this.layoutEditor.export(this.documentRef, this.layout());
  }

  lineClass(line: ResearchMapLine): string {
    return classForLine(line, this.selectedNodeId());
  }

  linePath(line: ResearchMapLine): string {
    return pathForLine(line);
  }
}
