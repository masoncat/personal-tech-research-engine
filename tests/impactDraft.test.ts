import { describe, expect, it } from 'vitest';

import type { Material, MaterialEvaluation } from '../src/domain.js';
import { buildImpactCard } from '../src/impact/buildImpactCard.js';

describe('buildImpactCard', () => {
  it('builds a pending impact card from an official workplace update', async () => {
    const material: Material = {
      id: 'material-1',
      sourceType: 'news',
      sourceUrl: 'https://workspaceupdates.googleblog.com/example',
      title: 'Google Workspace adds AI meeting recap',
      content: 'Google Workspace can now summarize meetings and capture action items automatically.',
      publishedAt: '2026-04-29T00:00:00.000Z',
      collectedAt: '2026-04-29T01:00:00.000Z',
      normalizedMetadata: {
        publisher: 'Google Workspace',
        sourceCategory: 'official-workplace',
      },
    };
    const evaluation: MaterialEvaluation = {
      materialId: 'material-1',
      relevanceScore: 90,
      qualityScore: 88,
      noveltyScore: 70,
      totalScore: 84,
      duplicateOf: [],
      conflictFlags: [],
      route: 'auto-ingest',
    };

    const card = await buildImpactCard({ material, evaluation });

    expect(card.productArea).toBe('meetings');
    expect(card.changedWorkflowAction).toBe('summarizing meetings');
    expect(card.editorStatus).toBe('pending');
    expect(card.actionability).toBe('now');
  });
});
