import type { Material, MaterialEvaluation } from '../domain.js';

export function renderSourceCard(material: Material, evaluation: MaterialEvaluation): string {
  const summaryPreview = String(material.normalizedMetadata.summaryPreview ?? '');

  return `---
type: source-card
source_type: ${material.sourceType}
status: ${evaluation.route}
source_url: ${material.sourceUrl}
published_at: ${material.publishedAt ?? ''}
collected_at: ${material.collectedAt}
score:
  relevance: ${evaluation.relevanceScore}
  quality: ${evaluation.qualityScore}
  novelty: ${evaluation.noveltyScore}
  total: ${evaluation.totalScore}
tags:
  - imported
---

# ${material.title}

## Summary Preview

${summaryPreview}

## Source Trace

- URL: ${material.sourceUrl}
- Material ID: ${material.id}
- Route: ${evaluation.route}

## Evidence Preview

${material.content.slice(0, 1000)}
`;
}
