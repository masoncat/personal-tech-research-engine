export interface CollectInput {
  kind: 'url' | 'pdf' | 'markdown' | 'rss';
  url?: string;
  path?: string;
  feedUrl?: string;
  xml?: string;
}
