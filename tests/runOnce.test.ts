import { mkdtemp, readFile, readdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { runConfiguredRssFeeds, runOnce } from '../src/pipeline/runOnce.js';

const cleanupPaths: string[] = [];

afterEach(async () => {
  const { rm } = await import('node:fs/promises');
  await Promise.all(cleanupPaths.splice(0).map((target) => rm(target, { force: true, recursive: true })));
});

describe('runOnce', () => {
  it('collects, ingests, scores, and syncs one markdown source', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'ptre-run-'));
    cleanupPaths.push(root);

    const result = await runOnce(
      {
        input: {
          kind: 'markdown',
          path: path.resolve('fixtures/sample.md')
        },
        runtime: {
          stateRoot: path.join(root, 'state'),
          vaultRoot: path.join(root, 'vault')
        }
      }
    );

    expect(result.rawCount).toBe(1);
    expect(result.materialCount).toBe(1);
    expect(result.syncedCount).toBe(1);

    const note = await readFile(
      path.join(root, 'vault', '02 Sources', 'Articles', 'sample-heading.md'),
      'utf8'
    );
    expect(note).toContain('type: source-card');
    expect(note).toContain('Sample Heading');
  });

  it('continues configured rss processing when one article fetch returns 403', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'ptre-run-rss-'));
    cleanupPaths.push(root);

    const originalFetch = globalThis.fetch;
    const feedPath = path.join(root, 'feed.xml');
    const feedXml = `<?xml version="1.0"?>
      <rss version="2.0">
        <channel>
          <title>OpenAI Feed</title>
          <item>
            <title>OpenAI Coding Update</title>
            <link>https://example.com/coding</link>
            <pubDate>Sat, 26 Apr 2026 12:00:00 GMT</pubDate>
            <description>Codex agents sdk api developer workflow update.</description>
          </item>
          <item>
            <title>OpenAI Policy Update</title>
            <link>https://example.com/policy</link>
            <pubDate>Sat, 26 Apr 2026 12:00:00 GMT</pubDate>
            <description>Codex agents sdk api developer workflow roadmap for developers.</description>
          </item>
        </channel>
      </rss>`;
    await (await import('node:fs/promises')).writeFile(feedPath, feedXml);

    globalThis.fetch = (async (input: string | URL | Request) => {
      const url = String(input);
      if (url === 'https://example.com/coding') {
        return new Response(
          '<html><head><title>OpenAI Coding Update</title></head><body><article><p>codex agents sdk api developer workflow update '.repeat(5) + '</p></article></body></html>',
          { status: 200 }
        );
      }
      if (url === 'https://example.com/policy') {
        return new Response('forbidden', { status: 403 });
      }
      throw new Error(`Unexpected fetch: ${url}`);
    }) as typeof fetch;

    try {
      const result = await runConfiguredRssFeeds(
        [
          {
            url: 'https://example.com/feed.xml',
            xmlPath: feedPath,
            title: 'OpenAI News',
            folder: 'AI Coding/Primary',
            tier: 'primary',
            weight: 1
          }
        ],
        {
          stateRoot: path.join(root, 'state'),
          vaultRoot: path.join(root, 'vault')
        }
      );
      expect(result.rawCount).toBe(2);
      expect(result.materialCount).toBe(2);
      expect(result.syncedCount).toBe(2);

      const note = await readFile(
        path.join(root, 'vault', '02 Sources', 'News', 'openai-coding-update.md'),
        'utf8'
      );
      expect(note).toContain('OpenAI Coding Update');

      const fallbackNote = await readFile(
        path.join(root, 'vault', '02 Sources', 'News', 'openai-policy-update.md'),
        'utf8'
      );
      expect(fallbackNote).toContain('OpenAI Policy Update');
      expect(fallbackNote).toContain('feed_tier: primary');

      const materialFiles = await readdir(path.join(root, 'state', 'materials'));
      expect(materialFiles).toHaveLength(2);
      const materials = await Promise.all(
        materialFiles.map(async (file) =>
          JSON.parse(await readFile(path.join(root, 'state', 'materials', file), 'utf8')) as {
            sourceUrl: string;
            normalizedMetadata: Record<string, unknown>;
            content: string;
          }
        )
      );
      const rejectMaterial = materials.find((material) => material.sourceUrl === 'https://example.com/policy');
      expect(rejectMaterial).toBeTruthy();
      if (!rejectMaterial) {
        throw new Error('Expected material for 403 article');
      }
      expect(rejectMaterial.content).toContain('Codex agents sdk api developer workflow roadmap for developers.');
      expect(rejectMaterial.normalizedMetadata.ingestFallback).toBe('rss-raw-text');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
