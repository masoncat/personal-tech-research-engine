import { describe, expect, it } from 'vitest';
import { parseOpmlFeeds } from '../src/opml.js';

describe('parseOpmlFeeds', () => {
  it('extracts feeds and nested folder paths from OPML outlines', () => {
    const opml = `<?xml version="1.0" encoding="UTF-8"?>
      <opml version="1.0">
        <body>
          <outline text="AI Coding">
            <outline text="Agents">
              <outline
                text="Example Feed"
                title="Example Feed"
                type="rss"
                xmlUrl="https://example.com/feed.xml"
                htmlUrl="https://example.com" />
            </outline>
          </outline>
        </body>
      </opml>`;

    const feeds = parseOpmlFeeds(opml);

    expect(feeds).toEqual([
      {
        url: 'https://example.com/feed.xml',
        title: 'Example Feed',
        siteUrl: 'https://example.com',
        folder: 'AI Coding/Agents'
      }
    ]);
  });
});
