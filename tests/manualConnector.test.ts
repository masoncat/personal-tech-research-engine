import { describe, expect, it } from 'vitest';
import path from 'node:path';
import { collectManualMarkdown, collectManualPdf, collectManualUrl } from '../src/connectors/manual.js';

describe('manual connectors', () => {
  it('collects a manual markdown file into a raw record', async () => {
    const record = await collectManualMarkdown(path.resolve('fixtures/sample.md'));
    expect(record.kind).toBe('markdown');
    expect(record.sourcePath?.endsWith('sample.md')).toBe(true);
  });

  it('collects a manual url into a raw record', async () => {
    const record = await collectManualUrl('https://example.com/post');
    expect(record.kind).toBe('url');
    expect(record.sourceUrl).toBe('https://example.com/post');
  });

  it('collects a manual pdf path into a raw record', async () => {
    const record = await collectManualPdf('/tmp/example.pdf');
    expect(record.kind).toBe('pdf');
    expect(record.sourcePath).toBe('/tmp/example.pdf');
  });
});
