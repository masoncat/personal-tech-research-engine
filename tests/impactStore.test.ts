import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import type { ImpactCard } from '../src/domain.js';
import { createStore } from '../src/state/store.js';

const cleanupPaths: string[] = [];

afterEach(async () => {
  await Promise.all(cleanupPaths.splice(0).map((target) => rm(target, { force: true, recursive: true })));
});

describe('impact card store', () => {
  it('stores pending and approved impact cards in separate queues', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'ptre-impact-store-'));
    cleanupPaths.push(root);
    const store = createStore(root);
    await store.ensureReady();

    const card: ImpactCard = {
      id: 'impact-1',
      sourceTitle: 'Copilot adds meeting summaries',
      sourceUrl: 'https://example.com/copilot-meetings',
      sourceType: 'blog',
      publisher: 'Microsoft',
      publishedAt: '2026-04-29T00:00:00.000Z',
      updateSummary: 'Copilot can generate meeting summaries inside Microsoft 365.',
      productArea: 'meetings',
      changedWorkflowAction: 'summarizing meetings',
      targetWorkerTypes: ['project-manager', 'operations'],
      whyItMatters: 'Teams can spend less time manually drafting recap notes.',
      actionability: 'now',
      writePriority: 'high',
      confidence: 0.8,
      editorStatus: 'pending',
      editorNote: '',
    };

    await store.writeImpactCard(card);
    expect(await store.listImpactCards('pending')).toHaveLength(1);
    expect(await store.listImpactCards('approved')).toHaveLength(0);

    await store.writeImpactCard({ ...card, editorStatus: 'approved', editorNote: 'Use this for a brief.' });
    expect(await store.listImpactCards('pending')).toHaveLength(0);
    expect(await store.listImpactCards('approved')).toHaveLength(1);
  });
});
