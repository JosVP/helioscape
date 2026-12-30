import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { planetLabel, statusLabel } from '../research-hub-presenter';
import type { ResearchMapRelation, ResearchNodeEntry } from '../research-hub-view.model';

@Component({
	selector: 'app-research-hex-tile',
	standalone: true,
	changeDetection: ChangeDetectionStrategy.OnPush,
	templateUrl: './research-hex-tile.component.html',
	styleUrl: './research-hex-tile.component.scss',
})
export class ResearchHexTileComponent {
	readonly entry = input.required<ResearchNodeEntry>();
	readonly selected = input<boolean>(false);
	readonly featured = input<boolean>(false);
	readonly relation = input<ResearchMapRelation>();
	readonly isCompletionRecent = input<boolean>(false);
	readonly isRevealRecent = input<boolean>(false);

	readonly nodeSelected = output<string>();

	readonly statusLabel = computed(() => statusLabel(this.entry()));
	readonly kind = computed(() => this.entry().node.openingAction ? 'action'
		: this.entry().node.automaticMilestone ? 'milestone' : 'project');
	readonly metadata = computed(() => {
		const { node } = this.entry();
		if (node.openingAction) return 'Launch action';
		const planet = planetLabel(node.planet);
		if (node.automaticMilestone) return `${planet} milestone`;
		if (node.requiredWorldFacts?.length || node.requiredDysonCoveragePercent !== undefined) return `${planet} · World gate`;
		return planet;
	});

	readonly ariaLabel = computed(() => {
		const entry = this.entry();
		return `${entry.node.displayName}, ${this.statusLabel()}, ${this.metadata()}`;
	});

	readonly iconPath = computed(() => {
		const path = this.entry().node.iconPath;
		if (!path || !['locked', 'post_v1'].includes(this.entry().visibility)) return path;
		return path.replace(/\.svg$/, '--silhouette.svg');
	});

	onSelect(): void {
		this.nodeSelected.emit(this.entry().node.id);
	}
}
