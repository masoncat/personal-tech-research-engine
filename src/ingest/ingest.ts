import type { Material, RawSourceRecord, SourceType } from '../domain.js';
import { sha256 } from '../utils/hash.js';
import { extractHtmlContent } from './extractHtml.js';
import { extractPdfText as defaultExtractPdfText } from './extractPdf.js';

export interface IngestDependencies {
  fetchText?: (url: string) => Promise<string>;
  extractPdfText?: (filePath: string) => Promise<string>;
}

function inferSourceType(record: RawSourceRecord): SourceType {
  if (record.kind === 'pdf') {
    return 'paper';
  }
  if (record.feedUrl || record.metadata?.sourceHint === 'rss') {
    return 'news';
  }
  if (record.sourceUrl?.includes('/docs') || record.sourceUrl?.includes('docs.')) {
    return 'doc';
  }
  return 'article';
}

function summarizePreview(content: string): string {
  const trimmed = content.replace(/\s+/g, ' ').trim();
  return trimmed.slice(0, 240);
}

export async function ingestRawRecord(record: RawSourceRecord, dependencies: IngestDependencies = {}): Promise<Material> {
  const fetchText =
    dependencies.fetchText ??
    (async (url: string) => {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Failed to fetch ${url}: ${response.status}`);
      }
      return response.text();
    });

  const extractPdfText = dependencies.extractPdfText ?? defaultExtractPdfText;

  let title = record.title ?? 'Untitled';
  let content = record.rawText?.trim() ?? '';
  let ingestFallback: string | null = null;

  if (record.kind === 'url' && record.sourceUrl) {
    try {
      const html = await fetchText(record.sourceUrl);
      const extraction = extractHtmlContent(html);
      title = extraction.title || title;
      content = extraction.content;
    } catch (error) {
      if (content) {
        ingestFallback = 'rss-raw-text';
      } else {
        throw error;
      }
    }
  }

  if (record.kind === 'pdf' && record.sourcePath) {
    content = await extractPdfText(record.sourcePath);
  }

  if (record.kind === 'markdown' && content.startsWith('# ')) {
    const firstLine = content.split('\n')[0];
    title = firstLine.replace(/^# /, '').trim() || title;
  }

  const sourceUrl = record.sourceUrl ?? (record.sourcePath ? `file://${record.sourcePath}` : '');
  const normalizedContent = content.replace(/\s+/g, ' ').trim();

  return {
    id: record.id,
    sourceType: inferSourceType(record),
    sourceUrl,
    title,
    content: normalizedContent,
    publishedAt: record.publishedAt ?? null,
    collectedAt: record.collectedAt,
    normalizedMetadata: {
      contentHash: sha256(normalizedContent),
      summaryPreview: summarizePreview(normalizedContent),
      sourcePath: record.sourcePath ?? null,
      feedUrl: record.feedUrl ?? null,
      feedTitle: record.metadata?.feedTitle ?? null,
      feedSiteUrl: record.metadata?.feedSiteUrl ?? null,
      feedFolder: record.metadata?.feedFolder ?? null,
      feedTier: record.metadata?.feedTier ?? null,
      feedWeight: record.metadata?.feedWeight ?? null,
      ingestFallback
    }
  };
}
