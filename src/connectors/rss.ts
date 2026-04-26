import { XMLParser } from 'fast-xml-parser';
import type { RawSourceRecord } from '../domain.js';
import { sha256 } from '../utils/hash.js';

interface ParsedItem {
  title?: string;
  link?: string;
  pubDate?: string;
}

export async function collectRssFeed(xml: string, feedUrl: string): Promise<RawSourceRecord[]> {
  const parser = new XMLParser({
    ignoreAttributes: false
  });
  const parsed = parser.parse(xml) as { rss?: { channel?: { item?: ParsedItem | ParsedItem[] } } };
  const rawItems = parsed.rss?.channel?.item;
  const items = Array.isArray(rawItems) ? rawItems : rawItems ? [rawItems] : [];

  return items
    .filter((item) => item.link)
    .map((item) => ({
      id: sha256(`rss:${feedUrl}:${item.link}`),
      kind: 'url' as const,
      sourceUrl: item.link,
      title: item.title,
      publishedAt: item.pubDate ? new Date(item.pubDate).toISOString() : null,
      collectedAt: new Date().toISOString(),
      feedUrl,
      metadata: {
        sourceHint: 'rss'
      }
    }));
}
