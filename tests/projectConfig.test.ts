import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { loadProjectConfig } from '../src/projectConfig.js';

const cleanupPaths: string[] = [];

afterEach(async () => {
  const { rm } = await import('node:fs/promises');
  await Promise.all(cleanupPaths.splice(0).map((target) => rm(target, { force: true, recursive: true })));
});

describe('loadProjectConfig', () => {
  it('loads config and resolves relative paths from the config directory', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'ptre-config-'));
    cleanupPaths.push(root);

    await mkdir(path.join(root, 'fixtures'), { recursive: true });
    const configPath = path.join(root, 'research-engine.config.json');
    await writeFile(
      configPath,
      JSON.stringify({
        vaultRoot: './vault',
        stateRoot: './state',
        rssFeeds: [
          {
            url: 'https://example.com/feed.xml',
            xmlPath: './fixtures/feed.xml'
          }
        ]
      })
    );

    const config = await loadProjectConfig(configPath);

    expect(config.vaultRoot).toBe(path.join(root, 'vault'));
    expect(config.stateRoot).toBe(path.join(root, 'state'));
    expect(config.rssFeeds[0]?.xmlPath).toBe(path.join(root, 'fixtures', 'feed.xml'));
    expect(config.rssFeeds[0]?.tier).toBe('discovery');
    expect(config.rssFeeds[0]?.weight).toBe(0.5);
  });

  it('defaults officialSources to an empty array and resolves xmlPath', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'ptre-config-official-'));
    cleanupPaths.push(root);

    await mkdir(path.join(root, 'fixtures'), { recursive: true });
    const configPath = path.join(root, 'research-engine.config.json');
    await writeFile(
      configPath,
      JSON.stringify({
        rssFeeds: [],
        officialSources: [
          {
            id: 'google-workspace-updates',
            publisher: 'Google Workspace',
            productFamily: 'Workspace',
            kind: 'rss',
            url: 'https://workspaceupdates.googleblog.com/feed.xml',
            xmlPath: './fixtures/google.xml',
            priority: 'high'
          }
        ]
      })
    );

    const config = await loadProjectConfig(configPath);

    expect(config.officialSources).toEqual([
      {
        id: 'google-workspace-updates',
        publisher: 'Google Workspace',
        productFamily: 'Workspace',
        kind: 'rss',
        url: 'https://workspaceupdates.googleblog.com/feed.xml',
        xmlPath: path.join(root, 'fixtures', 'google.xml'),
        priority: 'high'
      }
    ]);
  });
});
