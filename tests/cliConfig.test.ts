import { mkdtemp, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { runCli } from '../src/cli.js';

const cleanupPaths: string[] = [];

afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  const { rm } = await import('node:fs/promises');
  await Promise.all(cleanupPaths.splice(0).map((target) => rm(target, { force: true, recursive: true })));
});

async function createConfigFixture(): Promise<{ root: string; configPath: string; stateRoot: string; vaultRoot: string }> {
  const root = await mkdtemp(path.join(os.tmpdir(), 'ptre-cli-config-'));
  cleanupPaths.push(root);
  await mkdir(path.join(root, 'fixtures'), { recursive: true });
  const stateRoot = path.join(root, 'state');
  const vaultRoot = path.join(root, 'vault');
  const configPath = path.join(root, 'research-engine.config.json');

  await writeFile(
    configPath,
    JSON.stringify({
      stateRoot: './state',
      vaultRoot: './vault',
      rssFeeds: [
        {
          url: 'https://example.com/feed.xml'
        }
      ]
    })
  );

  return { root, configPath, stateRoot, vaultRoot };
}

describe('config-aware cli flows', () => {
  it('lists configured rss feeds', async () => {
    const { configPath } = await createConfigFixture();
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const exitCode = await runCli(['sources', 'list', '--config', configPath]);

    expect(exitCode).toBe(0);
    expect(errorSpy).not.toHaveBeenCalled();
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('https://example.com/feed.xml'));
  });

  it('collects raw rss items from config', async () => {
    const { configPath, stateRoot } = await createConfigFixture();
    const feedXml = `<?xml version="1.0"?>
      <rss version="2.0">
        <channel>
          <title>Example Feed</title>
          <item>
            <title>Configured Post</title>
            <link>https://example.com/post-1</link>
            <pubDate>Sat, 26 Apr 2026 12:00:00 GMT</pubDate>
          </item>
        </channel>
      </rss>`;

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request) => {
        if (String(input) === 'https://example.com/feed.xml') {
          return new Response(feedXml, { status: 200 });
        }
        throw new Error(`Unexpected fetch: ${String(input)}`);
      })
    );

    const exitCode = await runCli(['collect', '--from-config', '--config', configPath]);

    expect(exitCode).toBe(0);
    const rawFiles = await readdir(path.join(stateRoot, 'raw'));
    expect(rawFiles).toHaveLength(1);
  });

  it('collect-rss provides a scheduler-friendly entrypoint for configured feeds', async () => {
    const { configPath, stateRoot } = await createConfigFixture();
    const feedXml = `<?xml version="1.0"?>
      <rss version="2.0">
        <channel>
          <title>Example Feed</title>
          <item>
            <title>Scheduled Post</title>
            <link>https://example.com/post-2</link>
            <pubDate>Sat, 26 Apr 2026 12:00:00 GMT</pubDate>
          </item>
        </channel>
      </rss>`;

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL | Request) => {
        if (String(input) === 'https://example.com/feed.xml') {
          return new Response(feedXml, { status: 200 });
        }
        throw new Error(`Unexpected fetch: ${String(input)}`);
      })
    );

    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const exitCode = await runCli(['collect-rss', '--config', configPath]);

    expect(exitCode).toBe(0);
    expect(logSpy).toHaveBeenCalledWith('Collected 1 raw RSS record(s).');

    const rawFiles = await readdir(path.join(stateRoot, 'raw'));
    expect(rawFiles).toHaveLength(1);
  });

  it('runs configured rss feeds through the full pipeline', async () => {
    const { configPath, vaultRoot } = await createConfigFixture();
    const feedXml = `<?xml version="1.0"?>
      <rss version="2.0">
        <channel>
          <title>Example Feed</title>
          <item>
            <title>Configured Post</title>
            <link>https://example.com/post-1</link>
            <pubDate>Sat, 26 Apr 2026 12:00:00 GMT</pubDate>
          </item>
        </channel>
      </rss>`;
    const articleHtml = `<html><head><title>Configured Post</title></head><body><article><p>${'Agent workflow reliability and MCP tooling research update for coding systems. '.repeat(
      12
    )}</p></article></body></html>`;

    const fetchMock = vi.fn(async (input: string | URL | Request) => {
      if (String(input) === 'https://example.com/feed.xml') {
        return new Response(feedXml, { status: 200 });
      }
      if (String(input) === 'https://example.com/post-1') {
        return new Response(articleHtml, { status: 200 });
      }
      throw new Error(`Unexpected fetch: ${String(input)}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const exitCode = await runCli(['run-once', '--kind', 'rss', '--from-config', '--config', configPath]);

    expect(exitCode).toBe(0);
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('"syncedCount":1'));

    const note = await readFile(
      path.join(vaultRoot, '02 Sources', 'News', 'configured-post.md'),
      'utf8'
    );
    expect(note).toContain('Configured Post');
  });

  it('imports OPML feeds into config and deduplicates by feed URL', async () => {
    const { configPath, root } = await createConfigFixture();
    const opmlPath = path.join(root, 'subscriptions.opml');
    await writeFile(
      opmlPath,
      `<?xml version="1.0" encoding="UTF-8"?>
      <opml version="1.0">
        <body>
          <outline text="AI Coding">
            <outline
              text="Configured Feed"
              title="Configured Feed"
              type="rss"
              xmlUrl="https://example.com/feed.xml"
              htmlUrl="https://example.com" />
            <outline
              text="New Feed"
              title="New Feed"
              type="rss"
              xmlUrl="https://example.com/feed-2.xml"
              htmlUrl="https://example.com/two" />
          </outline>
        </body>
      </opml>`
    );

    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const exitCode = await runCli(['sources', 'import-opml', '--config', configPath, '--path', opmlPath]);

    expect(exitCode).toBe(0);
    expect(errorSpy).not.toHaveBeenCalled();
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('"imported":1'));
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('"skipped":1'));

    const config = JSON.parse(await readFile(configPath, 'utf8')) as {
      rssFeeds: Array<{ url: string; title?: string; siteUrl?: string; folder?: string }>;
    };

    expect(config.rssFeeds).toHaveLength(2);
    expect(config.rssFeeds).toContainEqual({
      url: 'https://example.com/feed-2.xml',
      title: 'New Feed',
      siteUrl: 'https://example.com/two',
      folder: 'AI Coding',
      tier: 'discovery',
      weight: 0.5
    });
  });
});
