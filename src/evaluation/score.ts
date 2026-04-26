import { scoreThresholds } from '../config.js';
import type { Material, MaterialEvaluation } from '../domain.js';

export interface EvaluationContext {
  duplicateOf?: string[];
}

const relevanceTerms = ['agent', 'workflow', 'mcp', 'research', 'tool', 'coding', 'reliability', 'knowledge'];
const aiCodingPrimaryTerms = [
  'codex',
  'agent',
  'agents',
  'sdk',
  'api',
  'coding',
  'developer',
  'workflow',
  'tool use',
  'responses api',
  'websocket'
];

function clamp(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function computeRecencyBoost(publishedAt: string | null): number {
  if (!publishedAt) {
    return 5;
  }
  const ageInDays = (Date.now() - new Date(publishedAt).getTime()) / (1000 * 60 * 60 * 24);
  if (ageInDays <= 30) {
    return 20;
  }
  if (ageInDays <= 180) {
    return 12;
  }
  return 4;
}

function readFeedWeight(material: Material): number {
  const raw = material.normalizedMetadata.feedWeight;
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw;
  }
  return 0.5;
}

function readFeedTierBonus(material: Material): number {
  const tier = material.normalizedMetadata.feedTier;
  switch (tier) {
    case 'primary':
      return 10;
    case 'practitioner':
      return 6;
    case 'watchlist':
      return -8;
    case 'discovery':
    default:
      return 0;
  }
}

function readFeedFolder(material: Material): string {
  const raw = material.normalizedMetadata.feedFolder;
  return typeof raw === 'string' ? raw : '';
}

function countTopicKeywordHits(contentLower: string, terms: string[]): number {
  return terms.filter((term) => contentLower.includes(term)).length;
}

export function evaluateMaterial(material: Material, context: EvaluationContext = {}): MaterialEvaluation {
  const contentLower = `${material.title} ${material.content}`.toLowerCase();
  const hitCount = relevanceTerms.filter((term) => contentLower.includes(term)).length;
  const headingBonus = material.content.includes('#') ? 10 : 0;
  const feedWeight = readFeedWeight(material);
  const feedTierBonus = readFeedTierBonus(material);
  const feedFolder = readFeedFolder(material);
  const isAiCodingPrimary = feedFolder.startsWith('AI Coding') && material.normalizedMetadata.feedTier === 'primary';
  const aiCodingHits = isAiCodingPrimary ? countTopicKeywordHits(contentLower, aiCodingPrimaryTerms) : 0;
  const aiCodingRelevanceBonus = Math.min(aiCodingHits * 4, 20);
  const aiCodingMismatchPenalty = isAiCodingPrimary && aiCodingHits === 0 ? -18 : 0;
  const relevanceScore = clamp(30 + hitCount * 10 + aiCodingRelevanceBonus + aiCodingMismatchPenalty);
  const qualityScore = clamp(
    20 +
      Math.min(material.content.length / 8, 35) +
      headingBonus +
      (material.sourceType === 'doc' ? 10 : 0) +
      (material.sourceType === 'paper' ? 8 : 0) +
      (material.sourceType === 'article' ? 5 : 0) +
      (isAiCodingPrimary && aiCodingHits === 0 ? -10 : 0) +
      feedTierBonus
  );
  const noveltyScore = clamp(20 + computeRecencyBoost(material.publishedAt) + (context.duplicateOf?.length ? -20 : 10));
  const duplicateOf = context.duplicateOf ?? [];
  const totalScore = clamp(
    (relevanceScore + qualityScore + noveltyScore) / 3 +
      (duplicateOf.length ? 0 : 15) +
      (feedWeight - 0.5) * 20
  );

  let route: MaterialEvaluation['route'];
  if (!material.content.trim()) {
    route = 'reject';
  } else if (duplicateOf.length > 0) {
    route = 'archive';
  } else if (totalScore >= scoreThresholds.autoIngest) {
    route = 'auto-ingest';
  } else if (totalScore >= scoreThresholds.archive) {
    route = 'archive';
  } else {
    route = 'reject';
  }

  return {
    materialId: material.id,
    relevanceScore,
    qualityScore,
    noveltyScore,
    totalScore,
    duplicateOf,
    conflictFlags: [],
    route
  };
}
