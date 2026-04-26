export type SourceKind = 'url' | 'pdf' | 'markdown';

export type SourceType = 'paper' | 'article' | 'doc' | 'news';

export type MaterialRoute = 'auto-ingest' | 'archive' | 'reject';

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

export interface RuntimePaths {
  stateRoot: string;
  vaultRoot: string;
}
