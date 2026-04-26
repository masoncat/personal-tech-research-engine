import { XMLParser } from 'fast-xml-parser';

export interface ImportedFeed {
  url: string;
  title?: string;
  siteUrl?: string;
  folder?: string;
}

interface OpmlOutlineNode {
  '@_xmlUrl'?: string;
  '@_htmlUrl'?: string;
  '@_title'?: string;
  '@_text'?: string;
  outline?: OpmlOutlineNode | OpmlOutlineNode[];
}

function asArray<T>(value: T | T[] | undefined): T[] {
  if (!value) {
    return [];
  }
  return Array.isArray(value) ? value : [value];
}

function walkOutline(
  node: OpmlOutlineNode,
  parentFolders: string[],
  output: ImportedFeed[]
): void {
  const currentLabel = node['@_text']?.trim() || node['@_title']?.trim();
  const nextFolders = node['@_xmlUrl']
    ? parentFolders
    : currentLabel
      ? [...parentFolders, currentLabel]
      : parentFolders;

  if (node['@_xmlUrl']) {
    output.push({
      url: node['@_xmlUrl'],
      title: node['@_title']?.trim() || node['@_text']?.trim(),
      siteUrl: node['@_htmlUrl']?.trim(),
      folder: parentFolders.length > 0 ? parentFolders.join('/') : undefined
    });
  }

  for (const child of asArray(node.outline)) {
    walkOutline(child, nextFolders, output);
  }
}

export function parseOpmlFeeds(opml: string): ImportedFeed[] {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_'
  });
  const parsed = parser.parse(opml) as { opml?: { body?: { outline?: OpmlOutlineNode | OpmlOutlineNode[] } } };
  const roots = asArray(parsed.opml?.body?.outline);
  const output: ImportedFeed[] = [];

  for (const root of roots) {
    walkOutline(root, [], output);
  }

  return output;
}
