import type { CloudSiteDefinition } from './colonization-site.model';

export interface PreparedAtmosphericSitePosition {
  readonly latitudeDegrees: number;
  readonly longitudeDegrees: number;
}

/** NEW PLACEHOLDER AUTHORING, not GDD geography or permission to render/activate a site. */
export interface PreparedAtmosphericSiteDefinition {
  readonly definition: CloudSiteDefinition;
  readonly displayName: string;
  readonly position: PreparedAtmosphericSitePosition;
  readonly description: string;
  readonly authoringStatus: 'placeholder';
}