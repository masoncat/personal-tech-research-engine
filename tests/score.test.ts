import { describe, expect, it } from 'vitest';
import { evaluateMaterial } from '../src/evaluation/score.js';
import type { Material } from '../src/domain.js';

const recentIso = new Date().toISOString();

describe('evaluateMaterial', () => {
  it('routes long recent doc-like material to auto-ingest', () => {
    const material: Material = {
      id: 'mat-1',
      sourceType: 'doc',
      sourceUrl: 'https://example.com/doc',
      title: 'Agent Workflow Reliability Guide',
      content:
        'agent workflow reliability mcp tooling documentation '.repeat(60),
      publishedAt: recentIso,
      collectedAt: recentIso,
      normalizedMetadata: {
        contentHash: 'hash-1'
      }
    };

    const evaluation = evaluateMaterial(material);

    expect(evaluation.route).toBe('auto-ingest');
    expect(evaluation.totalScore).toBeGreaterThanOrEqual(70);
  });

  it('routes duplicate material to archive', () => {
    const material: Material = {
      id: 'mat-2',
      sourceType: 'article',
      sourceUrl: 'https://example.com/a',
      title: 'Example',
      content: 'text '.repeat(40),
      publishedAt: null,
      collectedAt: recentIso,
      normalizedMetadata: {
        contentHash: 'hash-2'
      }
    };

    const evaluation = evaluateMaterial(material, {
      duplicateOf: ['mat-1']
    });

    expect(evaluation.route).toBe('archive');
    expect(evaluation.duplicateOf).toEqual(['mat-1']);
  });
});
