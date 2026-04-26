import { describe, expect, it } from 'vitest';
import { ingestRawRecord } from '../src/ingest/ingest.js';
import type { RawSourceRecord } from '../src/domain.js';

describe('ingestRawRecord', () => {
  it('normalizes markdown input into a material', async () => {
    const record: RawSourceRecord = {
      id: 'markdown-1',
      kind: 'markdown',
      sourcePath: '/tmp/sample.md',
      title: 'Sample Heading',
      rawText: '# Sample Heading\n\nImportant note body.',
      collectedAt: '2026-04-26T00:00:00.000Z'
    };

    const material = await ingestRawRecord(record, {
      fetchText: async () => {
        throw new Error('not used');
      },
      extractPdfText: async () => {
        throw new Error('not used');
      }
    });

    expect(material.sourceType).toBe('article');
    expect(material.content).toContain('Important note body.');
    expect(material.title).toBe('Sample Heading');
  });

  it('extracts html page text into a material body', async () => {
    const record: RawSourceRecord = {
      id: 'url-1',
      kind: 'url',
      sourceUrl: 'https://example.com/article',
      collectedAt: '2026-04-26T00:00:00.000Z'
    };

    const material = await ingestRawRecord(record, {
      fetchText: async () =>
        '<html><head><title>Example Article</title></head><body><article><p>Important paragraph.</p></article></body></html>',
      extractPdfText: async () => {
        throw new Error('not used');
      }
    });

    expect(material.title).toBe('Example Article');
    expect(material.content).toContain('Important paragraph.');
  });
});
