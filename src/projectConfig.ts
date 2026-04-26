import { readFile } from 'node:fs/promises';
import path from 'node:path';

export interface ProjectRssFeed {
  url: string;
  xmlPath?: string;
}

export interface ProjectConfig {
  vaultRoot?: string;
  stateRoot?: string;
  rssFeeds: ProjectRssFeed[];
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
  const raw = JSON.parse(await readFile(resolvedConfigPath, 'utf8')) as ProjectConfig;

  return {
    vaultRoot: resolveMaybeRelative(configDir, raw.vaultRoot),
    stateRoot: resolveMaybeRelative(configDir, raw.stateRoot),
    rssFeeds: (raw.rssFeeds ?? []).map((feed) => ({
      url: feed.url,
      xmlPath: resolveMaybeRelative(configDir, feed.xmlPath)
    }))
  };
}
