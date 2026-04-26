import * as cheerio from 'cheerio';

export interface HtmlExtractionResult {
  title: string;
  content: string;
}

export function extractHtmlContent(html: string): HtmlExtractionResult {
  const $ = cheerio.load(html);
  const title = $('title').first().text().trim() || $('h1').first().text().trim() || 'Untitled';
  const container = $('article').first().length > 0 ? $('article').first() : $('main').first().length > 0 ? $('main').first() : $('body').first();
  const content = container
    .text()
    .split(/\s+/)
    .join(' ')
    .trim();

  return {
    title,
    content
  };
}
