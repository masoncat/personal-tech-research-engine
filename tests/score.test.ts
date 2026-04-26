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

  it('gives higher scores to primary-weight feeds than watchlist-weight feeds', () => {
    const baseMaterial: Material = {
      id: 'mat-3',
      sourceType: 'news',
      sourceUrl: 'https://example.com/post',
      title: 'Agent workflow update',
      content: 'agent workflow mcp reliability update '.repeat(12),
      publishedAt: recentIso,
      collectedAt: recentIso,
      normalizedMetadata: {
        contentHash: 'hash-3'
      }
    };

    const primaryEvaluation = evaluateMaterial({
      ...baseMaterial,
      normalizedMetadata: {
        ...baseMaterial.normalizedMetadata,
        feedTier: 'primary',
        feedWeight: 1
      }
    });
    const watchlistEvaluation = evaluateMaterial({
      ...baseMaterial,
      id: 'mat-4',
      normalizedMetadata: {
        ...baseMaterial.normalizedMetadata,
        contentHash: 'hash-4',
        feedTier: 'watchlist',
        feedWeight: 0.25
      }
    });

    expect(primaryEvaluation.totalScore).toBeGreaterThan(watchlistEvaluation.totalScore);
  });

  it('prefers AI Coding primary items that match coding workflow keywords', () => {
    const codingMaterial: Material = {
      id: 'mat-5',
      sourceType: 'news',
      sourceUrl: 'https://example.com/coding',
      title: 'Codex and Agents SDK updates',
      content: 'codex agents sdk api developer workflow improvements '.repeat(8),
      publishedAt: recentIso,
      collectedAt: recentIso,
      normalizedMetadata: {
        contentHash: 'hash-5',
        feedTier: 'primary',
        feedWeight: 1,
        feedFolder: 'AI Coding/Primary'
      }
    };

    const unrelatedMaterial: Material = {
      ...codingMaterial,
      id: 'mat-6',
      sourceUrl: 'https://example.com/policy',
      title: 'Board and policy update',
      content: 'board governance policy partnership philanthropy update '.repeat(8),
      normalizedMetadata: {
        contentHash: 'hash-6',
        feedTier: 'primary',
        feedWeight: 1,
        feedFolder: 'AI Coding/Primary'
      }
    };

    const codingEvaluation = evaluateMaterial(codingMaterial);
    const unrelatedEvaluation = evaluateMaterial(unrelatedMaterial);

    expect(codingEvaluation.totalScore).toBeGreaterThan(unrelatedEvaluation.totalScore);
    expect(codingEvaluation.route).toBe('auto-ingest');
    expect(unrelatedEvaluation.route).not.toBe('auto-ingest');
  });
});
