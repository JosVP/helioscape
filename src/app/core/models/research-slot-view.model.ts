export interface ResearchSlotView {
  readonly displayName: string;
  readonly activeNodeId: string | null;
  readonly activeNodeName: string | null;
  readonly progressPercent: number;
  readonly etaYear: number | null;
}