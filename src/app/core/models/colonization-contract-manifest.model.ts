/** Separate from active shared.json: every prepared definition file is required. */
export interface ColonizationContractManifest {
  readonly economy: string;
  readonly naturalGrowth: string;
  readonly profiles: string;
  readonly focuses: string;
  readonly cloudSites: string;
  readonly terminator: string;
  readonly outpostsMars: string;
  readonly outpostsVenus: string;
  readonly outpostsJupiter: string;
  readonly outpostsSaturn: string;
  readonly outpostsUranus: string;
  readonly outpostsNeptune: string;
  readonly outpostsEuropa: string;
  readonly outpostsEnceladus: string;
}