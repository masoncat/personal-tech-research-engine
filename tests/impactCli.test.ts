import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { ImpactCard, Material, MaterialEvaluation } from '../src/domain.js';
import { runCli } from '../src/cli.js';
import { createStore } from '../src/state/store.js';

const cleanupPaths: string[] = [];

afterEach(async () => {
  vi.restoreAllMocks();
  await Promise.all(cleanupPaths.splice(0).map((target) => rm(target, { force: true, recursive: true })));
});

function createPendingCard(overrides: Partial<ImpactCard> = {}): ImpactCard {
  return {
    id: 'impact-material-1',
    sourceTitle: 'Google Workspace adds AI meeting recap',
    sourceUrl: 'https://workspaceupdates.googleblog.com/example',
    sourceType: 'blog',
    publisher: 'Google Workspace',
    publishedAt: '2026-04-29T00:00:00.000Z',
    updateSummary: 'Google Workspace can now summarize meetings and capture action items automatically.',
    productArea: 'meetings',
    changedWorkflowAction: 'summarizing meetings',
    targetWorkerTypes: ['project-manager', 'operations', 'general-office'],
    whyItMatters: 'Teams can spend less time manually drafting recap notes.',
    actionability: 'now',
    writePriority: 'high',
    confidence: 0.84,
    editorStatus: 'pending',
    editorNote: '',
    ...overrides,
  };
}

function createMaterial(): Material {
  return {
    id: 'material-1',
    sourceType: 'news',
    sourceUrl: 'https://workspaceupdates.googleblog.com/example',
    title: 'Google Workspace adds AI meeting recap',
    content: 'Google Workspace can now summarize meetings and capture action items automatically.',
    publishedAt: '2026-04-29T00:00:00.000Z',
    collectedAt: '2026-04-29T01:00:00.000Z',
    normalizedMetadata: {
      publisher: 'Google Workspace',
      sourceCategory: 'official-workplace',
    },
  };
}

function createEvaluation(): MaterialEvaluation {
  return {
    materialId: 'material-1',
    relevanceScore: 90,
    qualityScore: 88,
    noveltyScore: 70,
    totalScore: 84,
    duplicateOf: [],
    conflictFlags: [],
    route: 'auto-ingest',
  };
}

describe('impact-cards cli', () => {
  it('supports listing pending cards', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'ptre-impact-cli-'));
    cleanupPaths.push(root);

    const exitCode = await runCli(['impact-cards', 'list', '--status', 'pending', '--state-root', root]);

    expect(exitCode).toBe(0);
  });

  it('supports review decisions for approve, watch, and reject', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'ptre-impact-cli-review-'));
    cleanupPaths.push(root);
    const store = createStore(root);
    await store.ensureReady();
    await store.writeImpactCard(createPendingCard());

    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);

    expect(
      await runCli([
        'impact-cards',
        'review',
        '--state-root',
        root,
        '--id',
        'impact-material-1',
        '--decision',
        'watch',
        '--note',
        'Track adoption first.',
      ])
    ).toBe(0);
    expect((await store.readImpactCard('pending', 'impact-material-1'))?.editorStatus).toBe('watch');
    expect(await store.listImpactCards('pending')).toHaveLength(0);

    await store.writeImpactCard(createPendingCard());
    expect(
      await runCli([
        'impact-cards',
        'review',
        '--state-root',
        root,
        '--id',
        'impact-material-1',
        '--decision',
        'reject',
        '--note',
        'No clear workflow change.',
      ])
    ).toBe(0);
    expect((await store.readImpactCard('pending', 'impact-material-1'))?.editorStatus).toBe('rejected');
    expect(await store.listImpactCards('pending')).toHaveLength(0);

    await store.writeImpactCard(createPendingCard());
    expect(
      await runCli([
        'impact-cards',
        'review',
        '--state-root',
        root,
        '--id',
        'impact-material-1',
        '--decision',
        'approve',
        '--note',
        'Write this as a short office-worker brief.',
      ])
    ).toBe(0);
    expect((await store.readImpactCard('approved', 'impact-material-1'))?.editorStatus).toBe('approved');
    expect(logSpy).toHaveBeenCalled();
  });

  it('does not overwrite reviewed cards during generation', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'ptre-impact-cli-generate-'));
    cleanupPaths.push(root);
    const store = createStore(root);
    await store.ensureReady();

    await store.writeMaterial(createMaterial());
    await store.writeEvaluation(createEvaluation());
    await store.writeImpactCard(
      createPendingCard({
        editorStatus: 'approved',
        editorNote: 'Already chosen for writing.',
      })
    );

    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);

    const exitCode = await runCli(['impact-cards', 'generate', '--state-root', root]);

    expect(exitCode).toBe(0);
    expect((await store.readImpactCard('approved', 'impact-material-1'))?.editorNote).toBe('Already chosen for writing.');
    expect(await store.listImpactCards('pending')).toHaveLength(0);
    expect(logSpy).toHaveBeenCalledWith('Generated 0 impact card(s).');
  });
});
