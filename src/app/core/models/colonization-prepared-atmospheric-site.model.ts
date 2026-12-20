import type { CloudSiteDefinition } from './colonization-site.model';

export interface PreparedAtmosphericSitePosition {
  readonly latitudeDegrees: number;
  readonly longitudeDegrees: number;
}

/** Explicit AI/POC site authoring; not approved production geography. */
export interface PreparedAtmosphericSiteDefinition {
  readonly definition: CloudSiteDefinition;
  readonly neighborSiteIds: readonly string[];
  readonly displayName: string;
  readonly position: PreparedAtmosphericSitePosition;
  readonly description: string;
  readonly authoringStatus: 'placeholder';
}