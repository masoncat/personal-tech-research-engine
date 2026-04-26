import { readFile } from 'node:fs/promises';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { ImportedFeed } from './opml.js';

export interface ProjectRssFeed {
  url: string;
  xmlPath?: string;
  title?: string;
  siteUrl?: string;
  folder?: string;
}

export interface ProjectConfig {
  vaultRoot?: string;
  stateRoot?: string;
  rssFeeds: ProjectRssFeed[];
}

interface RawProjectConfig {
  vaultRoot?: string;
  stateRoot?: string;
  rssFeeds?: ProjectRssFeed[];
}

const defaultConfigPath = 'research-engine.config.json';

function resolveMaybeRelative(baseDir: string, value: string | undefined): string | undefined {
  if (!value) {
    return undefined;
  }
  return path.isAbsolute(value) ? value : path.resolve(baseDir, value);
}

export async function loadProjectConfig(configPath = defaultConfigPath): Promise<ProjectConfig> {
  const resolvedConfigPath = path.resolve(configPath);
  const configDir = path.dirname(resolvedConfigPath);
  const raw = JSON.parse(await readFile(resolvedConfigPath, 'utf8')) as RawProjectConfig;

  return {
    vaultRoot: resolveMaybeRelative(configDir, raw.vaultRoot),
    stateRoot: resolveMaybeRelative(configDir, raw.stateRoot),
    rssFeeds: (raw.rssFeeds ?? []).map((feed) => ({
      url: feed.url,
      xmlPath: resolveMaybeRelative(configDir, feed.xmlPath),
      title: feed.title,
      siteUrl: feed.siteUrl,
      folder: feed.folder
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
      folder: feed.folder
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
