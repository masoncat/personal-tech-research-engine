import { readFile } from 'node:fs/promises';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { ImportedFeed } from './opml.js';

export type FeedTier = 'primary' | 'practitioner' | 'discovery' | 'watchlist';

export interface OfficialSource {
  id: string;
  publisher: string;
  productFamily: string;
  kind: 'rss' | 'blog-page' | 'docs-updates' | 'release-feed' | 'manual-url';
  url: string;
  xmlPath?: string;
  priority: 'high' | 'medium' | 'low';
}

export interface ProjectRssFeed {
  url: string;
  xmlPath?: string;
  title?: string;
  siteUrl?: string;
  folder?: string;
  tier?: FeedTier;
  weight?: number;
}

export interface ProjectConfig {
  vaultRoot?: string;
  stateRoot?: string;
  rssFeeds: ProjectRssFeed[];
  officialSources: OfficialSource[];
}

interface RawProjectConfig {
  vaultRoot?: string;
  stateRoot?: string;
  rssFeeds?: ProjectRssFeed[];
  officialSources?: OfficialSource[];
}

const defaultConfigPath = 'research-engine.config.json';
const defaultTier: FeedTier = 'discovery';
const defaultTierWeights: Record<FeedTier, number> = {
  primary: 1,
  practitioner: 0.8,
  discovery: 0.5,
  watchlist: 0.25
};

function resolveMaybeRelative(baseDir: string, value: string | undefined): string | undefined {
  if (!value) {
    return undefined;
  }
  return path.isAbsolute(value) ? value : path.resolve(baseDir, value);
}

function normalizeFeed(feed: ProjectRssFeed, configDir: string): ProjectRssFeed {
  const tier = feed.tier ?? defaultTier;
  return {
    url: feed.url,
    xmlPath: resolveMaybeRelative(configDir, feed.xmlPath),
    title: feed.title,
    siteUrl: feed.siteUrl,
    folder: feed.folder,
    tier,
    weight: feed.weight ?? defaultTierWeights[tier]
  };
}

export async function loadProjectConfig(configPath = defaultConfigPath): Promise<ProjectConfig> {
  const resolvedConfigPath = path.resolve(configPath);
  const configDir = path.dirname(resolvedConfigPath);
  const raw = JSON.parse(await readFile(resolvedConfigPath, 'utf8')) as RawProjectConfig;

  return {
    vaultRoot: resolveMaybeRelative(configDir, raw.vaultRoot),
    stateRoot: resolveMaybeRelative(configDir, raw.stateRoot),
    rssFeeds: (raw.rssFeeds ?? []).map((feed) => normalizeFeed(feed, configDir)),
    officialSources: (raw.officialSources ?? []).map((source) => ({
      ...source,
      xmlPath: resolveMaybeRelative(configDir, source.xmlPath)
    }))
  };
}

export async function importFeedsIntoProjectConfig(
  configPath: string,
  feeds: ImportedFeed[]
): Promise<{ imported: number; skipped: number; total: number }> {
  const resolvedConfigPath = path.resolve(configPath);
  const raw = JSON.parse(await readFile(resolvedConfigPath, 'utf8')) as RawProjectConfig;
  const existingFeeds = raw.rssFeeds ?? [];
  const existingByUrl = new Set(existingFeeds.map((feed) => feed.url));

  let imported = 0;
  let skipped = 0;

  for (const feed of feeds) {
    if (existingByUrl.has(feed.url)) {
      skipped += 1;
      continue;
    }

    existingFeeds.push({
      url: feed.url,
      title: feed.title,
      siteUrl: feed.siteUrl,
      folder: feed.folder,
      tier: defaultTier,
      weight: defaultTierWeights[defaultTier]
    });
    existingByUrl.add(feed.url);
    imported += 1;
  }

  raw.rssFeeds = existingFeeds;
  await writeFile(resolvedConfigPath, JSON.stringify(raw, null, 2) + '\n');

  return {
    imported,
    skipped,
    total: feeds.length
  };
}
