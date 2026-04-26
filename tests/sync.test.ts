import { mkdtemp, readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { writeSourceCard } from '../src/sync/writeSourceCard.js';
import type { Material, MaterialEvaluation } from '../src/domain.js';

const cleanupPaths: string[] = [];

afterEach(async () => {
  const { rm } = await import('node:fs/promises');
  await Promise.all(cleanupPaths.splice(0).map((target) => rm(target, { force: true, recursive: true })));
});

describe('writeSourceCard', () => {
  it('writes a source card markdown file for auto-ingest material', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'ptre-sync-'));
    cleanupPaths.push(root);

    const material: Material = {
      id: 'mat-1',
      sourceType: 'article',
      sourceUrl: 'https://example.com/post',
      title: 'Example Article',
      content: 'This is a useful article about MCP adoption and agent workflow quality.',
      publishedAt: '2026-04-20T00:00:00.000Z',
      collectedAt: '2026-04-26T00:00:00.000Z',
      normalizedMetadata: {
        summaryPreview: 'This is a useful article',
        feedFolder: 'AI Coding/Primary',
        feedTier: 'primary'
      }
    };
    const evaluation: MaterialEvaluation = {
      materialId: 'mat-1',
      relevanceScore: 30,
      qualityScore: 30,
      noveltyScore: 20,
      totalScore: 80,
      duplicateOf: [],
      conflictFlags: [],
      route: 'auto-ingest'
    };

    const result = await writeSourceCard(material, evaluation, {
      vaultRoot: root
    });

    expect(result.path.endsWith(path.join('02 Sources', 'Articles', 'example-article.md'))).toBe(true);

    const note = await readFile(result.path, 'utf8');
    expect(note).toContain('type: source-card');
    expect(note).toContain('source_url: https://example.com/post');
    expect(note).toContain('feed_folder: AI Coding/Primary');
    expect(note).toContain('feed_tier: primary');
    expect(note).toContain('# Example Article');
  });
});
