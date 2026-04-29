export type SourceKind = 'url' | 'pdf' | 'markdown';

export type SourceType = 'paper' | 'article' | 'doc' | 'news';

export type MaterialRoute = 'auto-ingest' | 'archive' | 'reject';

export type ImpactSourceType = 'blog' | 'docs' | 'release' | 'changelog';

export type ProductArea =
  | 'search'
  | 'writing'
  | 'meetings'
  | 'spreadsheets'
  | 'collaboration'
  | 'knowledge-management'
  | 'automation'
  | 'other';

export type ImpactActionability = 'now' | 'watch' | 'ignore';

export type ImpactEditorStatus = 'pending' | 'approved' | 'watch' | 'rejected';

export type WorkerType =
  | 'operations'
  | 'project-manager'
  | 'analyst'
  | 'assistant'
  | 'content'
  | 'sales'
  | 'customer-support'
  | 'general-office';

export interface RawSourceRecord {
  id: string;
  kind: SourceKind;
  sourceUrl?: string;
  sourcePath?: string;
  title?: string;
  rawText?: string;
  feedUrl?: string;
  publishedAt?: string | null;
  collectedAt: string;
  metadata?: Record<string, unknown>;
}

export interface Material {
  id: string;
  sourceType: SourceType;
  sourceUrl: string;
  title: string;
  content: string;
  publishedAt: string | null;
  collectedAt: string;
  normalizedMetadata: Record<string, unknown>;
}

export interface MaterialEvaluation {
  materialId: string;
  relevanceScore: number;
  qualityScore: number;
  noveltyScore: number;
  totalScore: number;
  duplicateOf: string[];
  conflictFlags: string[];
  route: MaterialRoute;
}

export interface SyncRecord {
  materialId: string;
  notePath: string;
  syncedAt: string;
}

export interface ImpactCard {
  id: string;
  sourceTitle: string;
  sourceUrl: string;
  sourceType: ImpactSourceType;
  publisher: string;
  publishedAt: string | null;
  updateSummary: string;
  productArea: ProductArea;
  changedWorkflowAction: string;
  targetWorkerTypes: WorkerType[];
  whyItMatters: string;
  actionability: ImpactActionability;
  writePriority: 'high' | 'medium' | 'low';
  confidence: number;
  editorStatus: ImpactEditorStatus;
  editorNote: string;
}

export interface RuntimePaths {
  stateRoot: string;
  vaultRoot: string;
}
