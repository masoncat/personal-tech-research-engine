import { describe, expect, it } from 'vitest';
import { collectRssFeed } from '../src/connectors/rss.js';

describe('rss connector', () => {
  it('collects rss items into raw url records', async () => {
    const xml = `<?xml version="1.0"?>
      <rss version="2.0">
        <channel>
          <title>Example Feed</title>
          <item>
            <title>Post 1</title>
            <link>https://example.com/post-1</link>
            <pubDate>Sat, 26 Apr 2026 12:00:00 GMT</pubDate>
            <description>Codex, agents, and API workflow update.</description>
          </item>
        </channel>
      </rss>`;

    const records = await collectRssFeed(xml, 'https://example.com/feed.xml');

    expect(records).toHaveLength(1);
    expect(records[0].kind).toBe('url');
    expect(records[0].sourceUrl).toBe('https://example.com/post-1');
    expect(records[0].rawText).toContain('Codex, agents, and API workflow update.');
  });
});
