import { DOCUMENT } from '@angular/common';
import {
  AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, OnDestroy, ViewChild,
  computed, inject, input, output, signal,
} from '@angular/core';
import type { ResearchLayoutData, ResearchPixelPoint } from '@app/core/models';
import { ResearchHexTileComponent } from '../research-hex-tile/research-hex-tile.component';
import type { ResearchMapLine, ResearchMapNode } from '../research-hub-view.model';
import { relatedResearchNodes } from '../research-map-links';
import { ResearchHubLayoutEditor } from './research-layout-editor';
import { ResearchMapCamera } from './research-map-camera';
import {
  applyLinePositions, applyNodeOverrides, buildBandMarkers, buildClusterMarkers, classForLine,
  framingBounds, pathForLine, viewportPointerScale,
} from './research-map-geometry';

interface DragState {
  readonly pointerId: number;
  readonly startX: number;
  readonly startY: number;
  readonly originX: number;
  readonly originY: number;
  readonly scale: ResearchPixelPoint;
}

@Component({
  selector: 'app-research-hex-map',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ResearchHexTileComponent],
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
  private readonly layoutEditor = new ResearchHubLayoutEditor();

  readonly camera = new ResearchMapCamera();
  readonly framedCluster = signal('');
  readonly isDragging = signal(false);
  readonly isEditing = this.layoutEditor.isEditing;
  readonly hasLayoutChanges = this.layoutEditor.hasChanges;
  private dragState: DragState | null = null;
  private resizeObserver: ResizeObserver | null = null;

  readonly editableNodes = computed(() => applyNodeOverrides(this.nodes(), this.layoutEditor.overrides()));
  readonly editableLines = computed(() => {
    const selected = this.selectedNodeId();
    return applyLinePositions(this.lines(), this.editableNodes()).map(line => {
      const focused = selected === line.fromNodeId || selected === line.toNodeId;
      const arrow = focused && line.kind !== 'influence';
      return { id: line.id, focused, arrow, path: pathForLine(line, arrow), cssClass: classForLine(line, selected, focused) };
    }).sort((a, b) => Number(a.focused) - Number(b.focused));
  });
  readonly relations = computed(() => relatedResearchNodes(this.lines(), this.selectedNodeId()));
  readonly clusterMarkers = computed(() => buildClusterMarkers(this.layout()));
  readonly bandMarkers = computed(() => buildBandMarkers(this.layout()));
  readonly bounds = computed(() => framingBounds(this.editableNodes(), this.clusterMarkers()));
  readonly viewBox = computed(() => {
    const bounds = this.bounds();
    return `${bounds.minX} ${bounds.minY} ${bounds.width} ${bounds.height}`;
  });

  ngAfterViewInit(): void {
    const viewport = this.viewportRef?.nativeElement;
    if (!viewport) return;
    const resize = () => this.camera.resize({ width: viewport.clientWidth, height: viewport.clientHeight });
    resize();
    this.resizeObserver = new ResizeObserver(resize);
    this.resizeObserver.observe(viewport);
    const selectedId = this.selectedNodeId();
    if (selectedId) this.centerNode(selectedId);
    else this.frameMap();
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    const viewport = this.viewportRef?.nativeElement;
    if (viewport) this.layoutEditor.cancelDrag(viewport);
    this.endPan();
  }

  centerNode(nodeId: string, resetZoom = false): void {
    const node = this.editableNodes().find((candidate) => candidate.entry.node.id === nodeId);
    if (!node) return;
    this.framedCluster.set('');
    this.camera.focus(node, resetZoom);
  }

  frameCluster(clusterId: string): void {
    const marker = this.clusterMarkers().find(candidate => candidate.id === clusterId);
    if (!marker) return;
    this.framedCluster.set(clusterId);
    this.camera.frame(framingBounds(this.editableNodes().filter(node => node.clusterId === clusterId), [marker]));
  }

  frameMap(): void {
    this.framedCluster.set('');
    this.camera.frame(this.bounds());
  }

  adjustZoom(delta: number): void {
    this.camera.adjustZoom(delta, this.bounds());
  }

  resetView(): void {
    const selectedId = this.selectedNodeId();
    if (selectedId) this.centerNode(selectedId, true);
  }

  onPointerDown(event: PointerEvent): void {
    const viewport = this.viewportRef?.nativeElement;
    if (!viewport || this.dragState || !event.isPrimary || event.button !== 0 ||
      event.target instanceof Element && event.target.closest('button')) return;
    event.preventDefault();
    viewport.setPointerCapture(event.pointerId);
    this.dragState = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: this.camera.pan().x,
      originY: this.camera.pan().y,
      scale: viewportPointerScale(viewport),
    };
    this.isDragging.set(true);
  }

  onPointerMove(event: PointerEvent): void {
    if (this.layoutEditor.moveNode(event, this.camera.scale())) return;
    const drag = this.dragState;
    if (!drag || drag.pointerId !== event.pointerId) return;
    this.framedCluster.set('');
    this.camera.pan.set({
      x: drag.originX + (event.clientX - drag.startX) * drag.scale.x,
      y: drag.originY + (event.clientY - drag.startY) * drag.scale.y,
    });
  }

  onPointerUp(event: PointerEvent): void {
    const viewport = this.viewportRef?.nativeElement;
    if (viewport && this.layoutEditor.endNodeDrag(event, viewport)) return;
    if (this.dragState?.pointerId === event.pointerId) this.endPan();
  }

  onTileSelected(nodeId: string): void {
    if (this.isEditing()) return;
    this.nodeSelected.emit(nodeId);
  }

  onNodePointerDown(event: PointerEvent, node: ResearchMapNode): void {
    const viewport = this.viewportRef?.nativeElement;
    if (viewport && !this.dragState) this.layoutEditor.beginNodeDrag(event, node, viewport);
  }

  toggleLayoutEditor(): void {
    if (!this.layoutEditorEnabled()) return;
    const viewport = this.viewportRef?.nativeElement;
    if (viewport) this.layoutEditor.cancelDrag(viewport);
    this.layoutEditor.toggle();
  }

  resetLayout(): void {
    this.layoutEditor.reset();
  }

  exportLayout(): void {
    this.layoutEditor.export(this.documentRef, this.layout());
  }

  private endPan(): void {
    const pointerId = this.dragState?.pointerId;
    const viewport = this.viewportRef?.nativeElement;
    this.dragState = null;
    this.isDragging.set(false);
    if (pointerId !== undefined && viewport?.hasPointerCapture(pointerId)) viewport.releasePointerCapture(pointerId);
  }
}
