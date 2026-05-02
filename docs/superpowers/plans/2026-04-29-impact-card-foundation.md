# Impact Card Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add `Impact Card` domain types, state storage, and deterministic draft generation to `personal-tech-research-engine`.

**Architecture:** Extend the existing file-based PTRE state with dedicated `impact-cards/pending` and `impact-cards/approved` directories. Add a small workplace-action classifier and a draft builder that converts ingested materials plus evaluations into operator-reviewable `Impact Card` JSON records.

**Tech Stack:** TypeScript, Node.js, Vitest, existing PTRE file-based state and pipeline modules.

---

## File Structure

- Modify: `src/domain.ts`
- Modify: `src/paths.ts`
- Modify: `src/state/store.ts`
- Create: `src/impact/classifyWorkAction.ts`
- Create: `src/impact/buildImpactCard.ts`
- Create: `tests/impactStore.test.ts`
- Create: `tests/impactDraft.test.ts`

### Task 1: Add `Impact Card` Domain Types and State Directories

**Files:**
- Modify: `src/domain.ts`
- Modify: `src/paths.ts`
- Modify: `src/state/store.ts`
- Test: `tests/impactStore.test.ts`

- [ ] **Step 1: Write the failing store test**

Create `tests/impactStore.test.ts`:

```ts
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { createStore } from '../src/state/store.js';
import type { ImpactCard } from '../src/domain.js';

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
```

- [ ] **Step 2: Run the test to verify failure**

Run:

```bash
npm test -- tests/impactStore.test.ts
```

Expected:

- FAIL because `ImpactCard` is undefined
- FAIL because `writeImpactCard()` and `listImpactCards()` do not exist

- [ ] **Step 3: Add minimal `Impact Card` types**

Update `src/domain.ts`:

```ts
export type ImpactSourceType = 'blog' | 'docs' | 'release' | 'changelog';
export type ProductArea =
  | 'search'
  | 'writing'
  | 'meetings'
  | 'spreadsheets'
  | 'collaboration'
  | 'knowledge-management'
  | 'automation'
  | 'other';
export type ImpactActionability = 'now' | 'watch' | 'ignore';
export type ImpactEditorStatus = 'pending' | 'approved' | 'watch' | 'rejected';
export type WorkerType =
  | 'operations'
  | 'project-manager'
  | 'analyst'
  | 'assistant'
  | 'content'
  | 'sales'
  | 'customer-support'
  | 'general-office';

export interface ImpactCard {
  id: string;
  sourceTitle: string;
  sourceUrl: string;
  sourceType: ImpactSourceType;
  publisher: string;
  publishedAt: string | null;
  updateSummary: string;
  productArea: ProductArea;
  changedWorkflowAction: string;
  targetWorkerTypes: WorkerType[];
  whyItMatters: string;
  actionability: ImpactActionability;
  writePriority: 'high' | 'medium' | 'low';
  confidence: number;
  editorStatus: ImpactEditorStatus;
  editorNote: string;
}
```

- [ ] **Step 4: Add impact-card directories**

Update `src/paths.ts`:

```ts
export interface DataPaths {
  rawDir: string;
  materialsDir: string;
  evaluationsDir: string;
  syncDir: string;
  impactPendingDir: string;
  impactApprovedDir: string;
}

export function getDataPaths(stateRoot: string): DataPaths {
  return {
    rawDir: path.join(stateRoot, 'raw'),
    materialsDir: path.join(stateRoot, 'materials'),
    evaluationsDir: path.join(stateRoot, 'evaluations'),
    syncDir: path.join(stateRoot, 'sync'),
    impactPendingDir: path.join(stateRoot, 'impact-cards', 'pending'),
    impactApprovedDir: path.join(stateRoot, 'impact-cards', 'approved'),
  };
}
```

- [ ] **Step 5: Add store helpers**

Update `src/state/store.ts`:

```ts
import type { ImpactCard, Material, MaterialEvaluation, RawSourceRecord, SyncRecord } from '../domain.js';

async function removeIfExists(filePath: string): Promise<void> {
  const { rm } = await import('node:fs/promises');
  await rm(filePath, { force: true });
}

function getImpactDir(paths: ReturnType<typeof getDataPaths>, status: ImpactCard['editorStatus']): string {
  return status === 'approved' ? paths.impactApprovedDir : paths.impactPendingDir;
}

// inside createStore()
async writeImpactCard(card: ImpactCard): Promise<void> {
  await ensureDataDirectories(stateRoot);
  await removeIfExists(path.join(paths.impactPendingDir, `${card.id}.json`));
  await removeIfExists(path.join(paths.impactApprovedDir, `${card.id}.json`));
  await writeFile(
    path.join(getImpactDir(paths, card.editorStatus), `${card.id}.json`),
    JSON.stringify(card, null, 2),
  );
},
async readImpactCard(status: 'pending' | 'approved', id: string): Promise<ImpactCard | null> {
  const dir = status === 'approved' ? paths.impactApprovedDir : paths.impactPendingDir;
  return readJsonFile<ImpactCard>(path.join(dir, `${id}.json`));
},
async listImpactCards(status: 'pending' | 'approved'): Promise<ImpactCard[]> {
  const dir = status === 'approved' ? paths.impactApprovedDir : paths.impactPendingDir;
  return listJsonFiles<ImpactCard>(dir);
},
```

- [ ] **Step 6: Run the test to verify pass**

Run:

```bash
npm test -- tests/impactStore.test.ts
```

Expected:

- PASS for `stores pending and approved impact cards in separate queues`

- [ ] **Step 7: Commit**

```bash
git add src/domain.ts src/paths.ts src/state/store.ts tests/impactStore.test.ts
git commit -m "feat: add impact card state storage"
```

### Task 2: Add Workplace-Action Classification and Draft Builder

**Files:**
- Create: `src/impact/classifyWorkAction.ts`
- Create: `src/impact/buildImpactCard.ts`
- Test: `tests/impactDraft.test.ts`

- [ ] **Step 1: Write the failing draft-generation test**

Create `tests/impactDraft.test.ts`:

```ts
import { describe, expect, it } from 'vitest';

import type { Material, MaterialEvaluation } from '../src/domain.js';
import { buildImpactCard } from '../src/impact/buildImpactCard.js';

describe('buildImpactCard', () => {
  it('builds a pending impact card from an official workplace update', async () => {
    const material: Material = {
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
    const evaluation: MaterialEvaluation = {
      materialId: 'material-1',
      relevanceScore: 90,
      qualityScore: 88,
      noveltyScore: 70,
      totalScore: 84,
      duplicateOf: [],
      conflictFlags: [],
      route: 'auto-ingest',
    };

    const card = await buildImpactCard({ material, evaluation });

    expect(card.productArea).toBe('meetings');
    expect(card.changedWorkflowAction).toBe('summarizing meetings');
    expect(card.editorStatus).toBe('pending');
    expect(card.actionability).toBe('now');
  });
});
```

- [ ] **Step 2: Run the test to verify failure**

Run:

```bash
npm test -- tests/impactDraft.test.ts
```

Expected:

- FAIL because `buildImpactCard()` does not exist

- [ ] **Step 3: Add a deterministic work-action classifier**

Create `src/impact/classifyWorkAction.ts`:

```ts
import type { ProductArea, WorkerType } from '../domain.js';

export interface WorkActionHint {
  productArea: ProductArea;
  changedWorkflowAction: string;
  targetWorkerTypes: WorkerType[];
}

export function classifyWorkAction(title: string, content: string): WorkActionHint {
  const haystack = `${title} ${content}`.toLowerCase();

  if (haystack.includes('meeting') || haystack.includes('recap') || haystack.includes('action item')) {
    return {
      productArea: 'meetings',
      changedWorkflowAction: 'summarizing meetings',
      targetWorkerTypes: ['project-manager', 'operations', 'general-office'],
    };
  }

  if (haystack.includes('draft') || haystack.includes('rewrite') || haystack.includes('document')) {
    return {
      productArea: 'writing',
      changedWorkflowAction: 'writing first drafts',
      targetWorkerTypes: ['content', 'operations', 'general-office'],
    };
  }

  return {
    productArea: 'other',
    changedWorkflowAction: '',
    targetWorkerTypes: ['general-office'],
  };
}
```

- [ ] **Step 4: Add a minimal card builder**

Create `src/impact/buildImpactCard.ts`:

```ts
import type { ImpactCard, Material, MaterialEvaluation } from '../domain.js';
import { classifyWorkAction } from './classifyWorkAction.js';

export async function buildImpactCard({
  material,
  evaluation,
}: {
  material: Material;
  evaluation: MaterialEvaluation;
}): Promise<ImpactCard> {
  const hint = classifyWorkAction(material.title, material.content);

  return {
    id: `impact-${material.id}`,
    sourceTitle: material.title,
    sourceUrl: material.sourceUrl,
    sourceType: 'blog',
    publisher: String(material.normalizedMetadata.publisher ?? 'Unknown'),
    publishedAt: material.publishedAt,
    updateSummary: material.content.slice(0, 220),
    productArea: hint.productArea,
    changedWorkflowAction: hint.changedWorkflowAction,
    targetWorkerTypes: hint.targetWorkerTypes,
    whyItMatters:
      hint.changedWorkflowAction.length > 0
        ? `This update changes how office workers handle ${hint.changedWorkflowAction}.`
        : 'This update needs manual review before writing.',
    actionability: hint.changedWorkflowAction.length > 0 && evaluation.totalScore >= 75 ? 'now' : 'watch',
    writePriority: evaluation.totalScore >= 85 ? 'high' : 'medium',
    confidence: Math.min(1, evaluation.totalScore / 100),
    editorStatus: 'pending',
    editorNote: '',
  };
}
```

- [ ] **Step 5: Run the test to verify pass**

Run:

```bash
npm test -- tests/impactDraft.test.ts
```

Expected:

- PASS for `builds a pending impact card from an official workplace update`

- [ ] **Step 6: Commit**

```bash
git add src/impact/classifyWorkAction.ts src/impact/buildImpactCard.ts tests/impactDraft.test.ts
git commit -m "feat: generate impact card drafts"
```

### Task 3: Final Verification

**Files:**
- Verify: repository-wide

- [ ] **Step 1: Run targeted tests**

```bash
npm test -- tests/impactStore.test.ts tests/impactDraft.test.ts
```

Expected:

- PASS for both new test files

- [ ] **Step 2: Run the full test suite**

```bash
npm test
```

Expected:

- PASS for existing PTRE tests

- [ ] **Step 3: Run the TypeScript build**

```bash
npm run build
```

Expected:

- PASS with no TypeScript errors
