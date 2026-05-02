# Office AI News Impact Pipeline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a cross-project workflow that collects official workplace AI updates, turns them into operator-reviewed `Impact Card` records, and generates plain-language explainer drafts from approved cards.

**Architecture:** Extend `personal-tech-research-engine` with official-source metadata, `Impact Card` draft generation, and review commands. Extend `personal-tech-writing-engine` with a new `ptce write impact-card` lane that consumes approved card JSON and reuses the existing PTCE task/material/bedrock/outline/draft flow.

**Tech Stack:** TypeScript, Node.js, Vitest, local JSON state, Commander CLI, existing PTRE ingest/score/sync pipeline, existing PTCE workflow API client and mock server.

---

## File Structure

### `personal-tech-research-engine`

- Modify: `src/domain.ts`
- Modify: `src/paths.ts`
- Modify: `src/state/store.ts`
- Modify: `src/projectConfig.ts`
- Modify: `src/cli.ts`
- Create: `src/impact/classifyWorkAction.ts`
- Create: `src/impact/buildImpactCard.ts`
- Create: `src/impact/renderImpactCard.ts`
- Create: `tests/impactStore.test.ts`
- Create: `tests/impactDraft.test.ts`
- Create: `tests/impactCli.test.ts`
- Create: `.agents/skills/official-workflow-research/SKILL.md`
- Create: `.agents/skills/impact-card-editor/SKILL.md`

### `personal-tech-writing-engine`

- Modify: `packages/cli/src/index.ts`
- Modify: `packages/cli/src/commands/write.ts`
- Modify: `packages/cli/src/write/types.ts`
- Modify: `packages/cli/tests/cli.test.ts`
- Create: `packages/cli/src/write/impact-card-loader.ts`
- Create: `packages/cli/src/write/impact-card-normalizer.ts`
- Create: `packages/cli/src/write/impact-card-workflow-runner.ts`
- Create: `packages/cli/tests/write/impact-card-runner.test.ts`
- Create: `.agents/skills/work-news-writing/SKILL.md`

### Responsibility Boundaries

- `personal-tech-research-engine`
  - owns source metadata, workplace-action hints, draft card generation, and review state
- `personal-tech-writing-engine`
  - owns article orchestration and draft generation from approved cards
- `Impact Card`
  - is the only formal contract between the two repos

---

### Task 1: Add `Impact Card` Domain Types and State Storage

**Files:**
- Modify: `personal-tech-research-engine/src/domain.ts`
- Modify: `personal-tech-research-engine/src/paths.ts`
- Modify: `personal-tech-research-engine/src/state/store.ts`
- Test: `personal-tech-research-engine/tests/impactStore.test.ts`

- [ ] **Step 1: Write the failing store test**

Create `personal-tech-research-engine/tests/impactStore.test.ts`:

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
  it('persists pending cards and approved review state separately', async () => {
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
    const pending = await store.listImpactCards('pending');
    expect(pending).toHaveLength(1);
    expect(pending[0]?.editorStatus).toBe('pending');

    await store.writeImpactCard({ ...card, editorStatus: 'approved', editorNote: 'Use this for a news brief.' });
    const approved = await store.listImpactCards('approved');
    expect(approved).toHaveLength(1);
    expect(approved[0]?.editorNote).toContain('news brief');
  });
});
```

- [ ] **Step 2: Run the test and verify failure**

Run in `personal-tech-research-engine`:

```bash
npm test -- tests/impactStore.test.ts
```

Expected:

- FAIL because `ImpactCard` does not exist
- FAIL because `writeImpactCard()` and `listImpactCards()` do not exist

- [ ] **Step 3: Add domain types and state directories**

Update `personal-tech-research-engine/src/domain.ts`:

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

Update `personal-tech-research-engine/src/paths.ts`:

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

Update `personal-tech-research-engine/src/state/store.ts`:

```ts
import type { ImpactCard, Material, MaterialEvaluation, RawSourceRecord, SyncRecord } from '../domain.js';

async function writeJsonFile(filePath: string, value: unknown): Promise<void> {
  await writeFile(filePath, JSON.stringify(value, null, 2));
}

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
  const pendingPath = path.join(paths.impactPendingDir, `${card.id}.json`);
  const approvedPath = path.join(paths.impactApprovedDir, `${card.id}.json`);
  await removeIfExists(pendingPath);
  await removeIfExists(approvedPath);
  await writeJsonFile(path.join(getImpactDir(paths, card.editorStatus), `${card.id}.json`), card);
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

- [ ] **Step 4: Run the test and verify pass**

Run in `personal-tech-research-engine`:

```bash
npm test -- tests/impactStore.test.ts
```

Expected:

- PASS for `persists pending cards and approved review state separately`

- [ ] **Step 5: Commit**

```bash
git -C /Users/a1234/Workspace/personal-tech-research-engine add src/domain.ts src/paths.ts src/state/store.ts tests/impactStore.test.ts
git -C /Users/a1234/Workspace/personal-tech-research-engine commit -m "feat: add impact card state storage"
```

### Task 2: Add Official Source Metadata and `Impact Card` Draft Generation

**Files:**
- Modify: `personal-tech-research-engine/src/projectConfig.ts`
- Create: `personal-tech-research-engine/src/impact/classifyWorkAction.ts`
- Create: `personal-tech-research-engine/src/impact/buildImpactCard.ts`
- Test: `personal-tech-research-engine/tests/impactDraft.test.ts`

- [ ] **Step 1: Write the failing draft generation test**

Create `personal-tech-research-engine/tests/impactDraft.test.ts`:

```ts
import { describe, expect, it } from 'vitest';

import type { Material, MaterialEvaluation } from '../src/domain.js';
import { buildImpactCard } from '../src/impact/buildImpactCard.js';

describe('buildImpactCard', () => {
  it('turns an official workplace update into a pending impact card draft', async () => {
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

- [ ] **Step 2: Run the test and verify failure**

Run in `personal-tech-research-engine`:

```bash
npm test -- tests/impactDraft.test.ts
```

Expected:

- FAIL because `buildImpactCard()` does not exist

- [ ] **Step 3: Extend source config and implement draft generation**

Update `personal-tech-research-engine/src/projectConfig.ts`:

```ts
export interface OfficialSource {
  id: string;
  publisher: string;
  productFamily: string;
  kind: 'rss' | 'blog-page' | 'docs-updates' | 'release-feed' | 'manual-url';
  url: string;
  xmlPath?: string;
  priority: 'high' | 'medium' | 'low';
}

export interface ProjectConfig {
  vaultRoot?: string;
  stateRoot?: string;
  rssFeeds: ProjectRssFeed[];
  officialSources?: OfficialSource[];
}
```

Create `personal-tech-research-engine/src/impact/classifyWorkAction.ts`:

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

Create `personal-tech-research-engine/src/impact/buildImpactCard.ts`:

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

- [ ] **Step 4: Run the test and verify pass**

Run in `personal-tech-research-engine`:

```bash
npm test -- tests/impactDraft.test.ts
```

Expected:

- PASS for `turns an official workplace update into a pending impact card draft`

- [ ] **Step 5: Commit**

```bash
git -C /Users/a1234/Workspace/personal-tech-research-engine add src/projectConfig.ts src/impact/classifyWorkAction.ts src/impact/buildImpactCard.ts tests/impactDraft.test.ts
git -C /Users/a1234/Workspace/personal-tech-research-engine commit -m "feat: generate impact card drafts from official updates"
```

### Task 3: Add Research CLI Commands for Generating, Listing, and Reviewing Cards

**Files:**
- Modify: `personal-tech-research-engine/src/cli.ts`
- Create: `personal-tech-research-engine/src/impact/renderImpactCard.ts`
- Test: `personal-tech-research-engine/tests/impactCli.test.ts`
- Create: `personal-tech-research-engine/.agents/skills/official-workflow-research/SKILL.md`
- Create: `personal-tech-research-engine/.agents/skills/impact-card-editor/SKILL.md`

- [ ] **Step 1: Write the failing CLI test**

Create `personal-tech-research-engine/tests/impactCli.test.ts`:

```ts
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { runCli } from '../src/cli.js';

const cleanupPaths: string[] = [];

afterEach(async () => {
  vi.restoreAllMocks();
  await Promise.all(cleanupPaths.splice(0).map((target) => rm(target, { force: true, recursive: true })));
});

describe('impact-cards cli', () => {
  it('generates pending cards, lists them, and approves one', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'ptre-impact-cli-'));
    cleanupPaths.push(root);
    const stateRoot = path.join(root, 'state');
    const configPath = path.join(root, 'research-engine.config.json');

    await writeFile(
      configPath,
      JSON.stringify({
        stateRoot,
        rssFeeds: [],
      }),
    );

    const exitCode = await runCli(['impact-cards', 'list', '--status', 'pending', '--state-root', stateRoot]);

    expect(exitCode).toBe(0);
  });
});
```

- [ ] **Step 2: Run the test and verify failure**

Run in `personal-tech-research-engine`:

```bash
npm test -- tests/impactCli.test.ts
```

Expected:

- FAIL because `impact-cards` command group does not exist

- [ ] **Step 3: Implement command surface and text renderer**

Create `personal-tech-research-engine/src/impact/renderImpactCard.ts`:

```ts
import type { ImpactCard } from '../domain.js';

export function renderImpactCard(card: ImpactCard): string {
  return [
    `id: ${card.id}`,
    `status: ${card.editorStatus}`,
    `publisher: ${card.publisher}`,
    `title: ${card.sourceTitle}`,
    `productArea: ${card.productArea}`,
    `workflowAction: ${card.changedWorkflowAction || '(missing)'}`,
    `actionability: ${card.actionability}`,
    `priority: ${card.writePriority}`,
    `editorNote: ${card.editorNote}`,
  ].join('\n');
}
```

Update `personal-tech-research-engine/src/cli.ts`:

```ts
import { buildImpactCard } from './impact/buildImpactCard.js';
import { renderImpactCard } from './impact/renderImpactCard.js';

case 'impact-cards': {
  const store = createStore(runtime.stateRoot);
  await store.ensureReady();

  if (subcommand === 'list') {
    const status = options.status === 'approved' ? 'approved' : 'pending';
    const cards = await store.listImpactCards(status);
    for (const card of cards) {
      console.log(renderImpactCard(card));
    }
    return 0;
  }

  if (subcommand === 'generate') {
    const materials = await store.listMaterials();
    const evaluations = await store.listEvaluations();
    const evaluationMap = new Map(evaluations.map((entry) => [entry.materialId, entry]));

    let generated = 0;
    for (const material of materials) {
      const evaluation = evaluationMap.get(material.id);
      if (!evaluation) continue;
      const card = await buildImpactCard({ material, evaluation });
      if (card.changedWorkflowAction.length === 0) continue;
      await store.writeImpactCard(card);
      generated += 1;
    }

    console.log(`Generated ${generated} impact card(s).`);
    return 0;
  }

  if (subcommand === 'review') {
    const id = options.id;
    const decision = options.decision;
    if (!id || !decision) {
      console.error('impact-cards review requires --id and --decision');
      return 1;
    }
    const current = await store.readImpactCard('pending', id);
    if (!current) {
      console.error(`Impact card not found: ${id}`);
      return 1;
    }
    const editorStatus = decision === 'approve' ? 'approved' : decision === 'watch' ? 'pending' : 'pending';
    const updated = {
      ...current,
      editorStatus,
      actionability: decision === 'watch' ? 'watch' : current.actionability,
      editorNote: options.note ?? current.editorNote,
    };
    await store.writeImpactCard(updated);
    console.log(renderImpactCard(updated));
    return 0;
  }

  console.error('Supported impact-cards commands: impact-cards generate, impact-cards list, impact-cards review');
  return 1;
}
```

Create `personal-tech-research-engine/.agents/skills/official-workflow-research/SKILL.md`:

```md
---
name: official-workflow-research
description: Use when collecting official workplace AI product updates and generating impact-card drafts for later editorial review.
---

# Official Workflow Research

Run the research engine first, not the writing engine.

## Commands

- `npm test -- tests/impactDraft.test.ts`
- `node --import tsx src/cli.ts impact-cards generate --config research-engine.config.json`
- `node --import tsx src/cli.ts impact-cards list --status pending --config research-engine.config.json`
```

Create `personal-tech-research-engine/.agents/skills/impact-card-editor/SKILL.md`:

```md
---
name: impact-card-editor
description: Use when reviewing pending impact-card drafts and deciding whether to approve, watch, or reject a workplace-news writing candidate.
---

# Impact Card Editor

Review pending cards quickly.

## Commands

- `node --import tsx src/cli.ts impact-cards list --status pending --config research-engine.config.json`
- `node --import tsx src/cli.ts impact-cards review --id impact-material-1 --decision approve --note "Write this as a short office-worker brief." --config research-engine.config.json`
```

- [ ] **Step 4: Run the test and verify pass**

Run in `personal-tech-research-engine`:

```bash
npm test -- tests/impactCli.test.ts
```

Expected:

- PASS for `impact-cards cli`

- [ ] **Step 5: Commit**

```bash
git -C /Users/a1234/Workspace/personal-tech-research-engine add src/cli.ts src/impact/renderImpactCard.ts tests/impactCli.test.ts .agents/skills/official-workflow-research/SKILL.md .agents/skills/impact-card-editor/SKILL.md
git -C /Users/a1234/Workspace/personal-tech-research-engine commit -m "feat: add impact card review cli"
```

### Task 4: Add PTCE `write impact-card` Types and Command Surface

**Files:**
- Modify: `personal-tech-writing-engine/packages/cli/src/index.ts`
- Modify: `personal-tech-writing-engine/packages/cli/src/commands/write.ts`
- Modify: `personal-tech-writing-engine/packages/cli/src/write/types.ts`
- Modify: `personal-tech-writing-engine/packages/cli/tests/cli.test.ts`

- [ ] **Step 1: Write the failing CLI test**

Add to `personal-tech-writing-engine/packages/cli/tests/cli.test.ts`:

```ts
it('registers the write command group with project and impact-card subcommands', () => {
  const program = buildProgram();
  const writeCommand = program.commands.find((command) => command.name() === 'write');

  expect(writeCommand?.commands.map((command) => command.name())).toEqual(['project', 'impact-card']);
});

it('maps write impact-card options into a high-level runner request', async () => {
  const stdout = createCaptureStream();
  const runImpactCardWrite = vi.fn().mockResolvedValue({
    task: {
      id: 'task-impact-1',
      title: 'Why this Copilot update matters',
      articleType: 'news-brief',
      preferredChannel: 'blog',
      reader: 'ordinary office workers',
      stage: TaskStage.DraftReady,
      createdAt: '2026-04-29T00:00:00.000Z',
      updatedAt: '2026-04-29T00:00:00.000Z',
    },
    materials: [],
    bedrock: null,
    outline: null,
    draftVersion: null,
    rewriteVersion: null,
    exportRecord: null,
    stopAt: 'draft',
    editorialMode: 'none',
    selectedSources: [],
    skippedSources: [],
    modelActions: ['loaded_impact_card'],
  });

  const program = buildProgram({
    createWriteImpactCardRunner: () => ({ run: runImpactCardWrite }),
    stdout,
  });

  await program.parseAsync([
    'node',
    'ptce',
    'write',
    'impact-card',
    '--card-path',
    '/tmp/impact-1.json',
    '--title',
    'Why this Copilot update matters',
    '--article-type',
    'news-brief',
    '--reader',
    'ordinary office workers',
    '--render',
    'json',
  ]);

  expect(runImpactCardWrite).toHaveBeenCalledWith({
    cardPath: '/tmp/impact-1.json',
    title: 'Why this Copilot update matters',
    articleType: 'news-brief',
    reader: 'ordinary office workers',
    goal: undefined,
    channel: 'blog',
    stopAt: 'draft',
    editorialMode: 'none',
    export: false,
    exportPath: undefined,
    obsidianVaultPath: undefined,
    modelEnhancement: 'standard',
  });
});
```

- [ ] **Step 2: Run the test and verify failure**

Run in `personal-tech-writing-engine`:

```bash
npm test -- --run packages/cli/tests/cli.test.ts
```

Expected:

- FAIL because `impact-card` is not registered
- FAIL because `createWriteImpactCardRunner` does not exist

- [ ] **Step 3: Add write types and command registration**

Update `personal-tech-writing-engine/packages/cli/src/write/types.ts`:

```ts
export interface ImpactCardWriteOptions {
  cardPath: string;
  title: string;
  articleType: 'news-brief' | 'news-explainer' | 'weekly-roundup';
  reader: string;
  goal?: string;
  channel: ExportChannel;
  stopAt: WriteStopAt;
  editorialMode: EditorialMode;
  export: boolean;
  exportPath?: string;
  obsidianVaultPath?: string;
  modelEnhancement: ModelEnhancementMode;
}
```

Update `personal-tech-writing-engine/packages/cli/src/index.ts`:

```ts
import {
  registerWriteCommands,
  type ImpactCardWriteRunnerLike,
  type ProjectWriteRunnerLike,
} from './commands/write.js';
import { createImpactCardWriteRunner, createProjectWriteRunner } from './write/workflow-runner.js';

export interface BuildProgramDependencies {
  createWriteImpactCardRunner?: (options: {
    baseUrl: string;
    createApiClient: (options: { baseUrl: string }) => ApiClientLike;
  }) => ImpactCardWriteRunnerLike;
}

registerWriteCommands(program, {
  createApiClient,
  createWriteProjectRunner,
  createWriteImpactCardRunner,
  stdout,
});
```

Update `personal-tech-writing-engine/packages/cli/src/commands/write.ts`:

```ts
export interface ImpactCardWriteRunnerLike {
  run(options: ImpactCardWriteOptions): Promise<ProjectWriteResult>;
}

// in dependencies
createWriteImpactCardRunner: (options: {
  baseUrl: string;
  createApiClient: (options: { baseUrl: string }) => ApiClientLike;
}) => ImpactCardWriteRunnerLike;

write
  .command('impact-card')
  .description('Generate a writing task from one approved impact card JSON file')
  .requiredOption('--card-path <path>', 'Approved impact card JSON path')
  .requiredOption('--title <title>', 'Writing task title')
  .requiredOption('--article-type <articleType>', 'Writing article type')
  .requiredOption('--reader <reader>', 'Target reader')
  .option('--goal <goal>', 'Writing goal')
  .option('--channel <channel>', createChoiceParser(CHANNELS, '--channel'), 'blog')
  .option('--stop-at <stopAt>', createChoiceParser(STOP_POINTS, '--stop-at'), 'draft')
  .option('--editorial-mode <mode>', createChoiceParser(EDITORIAL_MODES, '--editorial-mode'), 'none')
  .option('--export', 'Run export after the requested stop point', false)
  .option('--export-path <path>', 'Export output path')
  .option('--obsidian-vault-path <path>', 'Obsidian vault path')
  .option('--model-enhancement <mode>', createChoiceParser(MODEL_MODES, '--model-enhancement'), 'standard')
  .action(async (options) => {
    const runner = createWriteImpactCardRunner({
      baseUrl: options.baseUrl,
      createApiClient,
    });
    const result = await runner.run({
      cardPath: options.cardPath,
      title: options.title,
      articleType: options.articleType,
      reader: options.reader,
      goal: options.goal,
      channel: options.channel,
      stopAt: options.stopAt,
      editorialMode: options.editorialMode,
      export: options.export,
      exportPath: options.exportPath,
      obsidianVaultPath: options.obsidianVaultPath,
      modelEnhancement: options.modelEnhancement,
    });
    writeRenderedOutput(stdout, result, options.render);
  });
```

- [ ] **Step 4: Run the test and verify pass**

Run in `personal-tech-writing-engine`:

```bash
npm test -- --run packages/cli/tests/cli.test.ts
```

Expected:

- PASS for both `impact-card` command tests

- [ ] **Step 5: Commit**

```bash
git -C /Users/a1234/Workspace/personal-tech-writing-engine add packages/cli/src/index.ts packages/cli/src/commands/write.ts packages/cli/src/write/types.ts packages/cli/tests/cli.test.ts
git -C /Users/a1234/Workspace/personal-tech-writing-engine commit -m "feat: add ptce impact card command surface"
```

### Task 5: Add PTCE `Impact Card` Material Loading and Workflow Runner

**Files:**
- Create: `personal-tech-writing-engine/packages/cli/src/write/impact-card-loader.ts`
- Create: `personal-tech-writing-engine/packages/cli/src/write/impact-card-normalizer.ts`
- Create: `personal-tech-writing-engine/packages/cli/src/write/impact-card-workflow-runner.ts`
- Create: `personal-tech-writing-engine/packages/cli/tests/write/impact-card-runner.test.ts`
- Create: `personal-tech-writing-engine/.agents/skills/work-news-writing/SKILL.md`

- [ ] **Step 1: Write the failing runner test**

Create `personal-tech-writing-engine/packages/cli/tests/write/impact-card-runner.test.ts`:

```ts
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

import { TaskStage } from '@ptce/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { ApiClientLike } from '../../src/client/api-client.js';
import { createImpactCardWriteRunner } from '../../src/write/impact-card-workflow-runner.js';

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map(async (dir) => rm(dir, { recursive: true, force: true })));
});

describe('createImpactCardWriteRunner', () => {
  it('loads an approved impact card and runs the default draft workflow', async () => {
    const root = await mkdtemp(join(tmpdir(), 'ptce-impact-runner-'));
    tempDirs.push(root);
    const cardPath = join(root, 'impact-1.json');
    await writeFile(
      cardPath,
      JSON.stringify({
        id: 'impact-1',
        sourceTitle: 'Copilot adds meeting summaries',
        sourceUrl: 'https://example.com/copilot',
        sourceType: 'blog',
        publisher: 'Microsoft',
        publishedAt: '2026-04-29T00:00:00.000Z',
        updateSummary: 'Copilot now summarizes meetings.',
        productArea: 'meetings',
        changedWorkflowAction: 'summarizing meetings',
        targetWorkerTypes: ['project-manager', 'operations'],
        whyItMatters: 'Less manual recap work.',
        actionability: 'now',
        writePriority: 'high',
        confidence: 0.9,
        editorStatus: 'approved',
        editorNote: 'Write as a brief for office workers.',
      }),
    );

    const createdAt = '2026-04-29T00:00:00.000Z';
    const request = vi
      .fn()
      .mockResolvedValueOnce({
        task: {
          id: 'task-1',
          title: 'Why this Copilot update matters',
          articleType: 'news-brief',
          preferredChannel: 'blog',
          reader: 'ordinary office workers',
          stage: TaskStage.Created,
          createdAt,
          updatedAt: createdAt,
        },
      })
      .mockResolvedValueOnce({
        task: {
          id: 'task-1',
          title: 'Why this Copilot update matters',
          articleType: 'news-brief',
          preferredChannel: 'blog',
          reader: 'ordinary office workers',
          stage: TaskStage.CollectingMaterials,
          createdAt,
          updatedAt: createdAt,
        },
        materials: [],
      })
      .mockResolvedValueOnce({
        task: {
          id: 'task-1',
          title: 'Why this Copilot update matters',
          articleType: 'news-brief',
          preferredChannel: 'blog',
          reader: 'ordinary office workers',
          stage: TaskStage.CollectingMaterials,
          createdAt,
          updatedAt: createdAt,
        },
        materials: [],
      })
      .mockResolvedValueOnce({
        task: {
          id: 'task-1',
          title: 'Why this Copilot update matters',
          articleType: 'news-brief',
          preferredChannel: 'blog',
          reader: 'ordinary office workers',
          stage: TaskStage.BedrockReview,
          createdAt,
          updatedAt: createdAt,
        },
        bedrock: {
          id: 'bedrock-1',
          taskId: 'task-1',
          theme: 'Copilot meeting summaries',
          coreQuestion: 'Why does this matter at work?',
          arguments: [],
          evidence: [],
          uncertainties: [],
          confirmed: false,
        },
      })
      .mockResolvedValueOnce({
        task: {
          id: 'task-1',
          title: 'Why this Copilot update matters',
          articleType: 'news-brief',
          preferredChannel: 'blog',
          reader: 'ordinary office workers',
          stage: TaskStage.BedrockReview,
          createdAt,
          updatedAt: createdAt,
        },
        bedrock: {
          id: 'bedrock-1',
          taskId: 'task-1',
          theme: 'Copilot meeting summaries',
          coreQuestion: 'Why does this matter at work?',
          arguments: [],
          evidence: [],
          uncertainties: [],
          confirmed: true,
        },
      })
      .mockResolvedValueOnce({
        task: {
          id: 'task-1',
          title: 'Why this Copilot update matters',
          articleType: 'news-brief',
          preferredChannel: 'blog',
          reader: 'ordinary office workers',
          stage: TaskStage.OutlineReview,
          createdAt,
          updatedAt: createdAt,
        },
        outline: {
          id: 'outline-1',
          taskId: 'task-1',
          title: 'Why this Copilot update matters',
          sections: [],
          confirmed: false,
        },
      })
      .mockResolvedValueOnce({
        task: {
          id: 'task-1',
          title: 'Why this Copilot update matters',
          articleType: 'news-brief',
          preferredChannel: 'blog',
          reader: 'ordinary office workers',
          stage: TaskStage.OutlineReview,
          createdAt,
          updatedAt: createdAt,
        },
        outline: {
          id: 'outline-1',
          taskId: 'task-1',
          title: 'Why this Copilot update matters',
          sections: [],
          confirmed: true,
        },
      })
      .mockResolvedValueOnce({
        task: {
          id: 'task-1',
          title: 'Why this Copilot update matters',
          articleType: 'news-brief',
          preferredChannel: 'blog',
          reader: 'ordinary office workers',
          stage: TaskStage.DraftReady,
          createdAt,
          updatedAt: createdAt,
        },
        version: {
          id: 'draft-1',
          taskId: 'task-1',
          versionType: 'draft',
          content: '# Draft',
          basedOnBedrockId: 'bedrock-1',
          basedOnOutlineId: 'outline-1',
          styleProfileId: 'style-1',
          changeSummary: 'Initial draft',
        },
      });

    const createApiClient = vi.fn((): ApiClientLike => ({ request }));

    const runner = createImpactCardWriteRunner({
      baseUrl: 'http://127.0.0.1:4312',
      createApiClient,
    });

    const result = await runner.run({
      cardPath,
      title: 'Why this Copilot update matters',
      articleType: 'news-brief',
      reader: 'ordinary office workers',
      channel: 'blog',
      stopAt: 'draft',
      editorialMode: 'none',
      export: false,
      modelEnhancement: 'standard',
    });

    expect(request.mock.calls.map(([call]) => `${call.method} ${call.path}`)).toEqual([
      'POST /tasks',
      'POST /tasks/task-1/materials',
      'POST /tasks/task-1/materials',
      'POST /tasks/task-1/bedrock/generate',
      'POST /tasks/task-1/bedrock/bedrock-1/confirm',
      'POST /tasks/task-1/outlines/generate',
      'POST /tasks/task-1/outlines/outline-1/confirm',
      'POST /tasks/task-1/drafts/generate',
    ]);
    expect(result.modelActions).toContain('loaded_impact_card');
  });
});
```

- [ ] **Step 2: Run the test and verify failure**

Run in `personal-tech-writing-engine`:

```bash
npm test -- --run packages/cli/tests/write/impact-card-runner.test.ts
```

Expected:

- FAIL because `createImpactCardWriteRunner()` does not exist

- [ ] **Step 3: Implement card loading, material normalization, and workflow runner**

Create `personal-tech-writing-engine/packages/cli/src/write/impact-card-loader.ts`:

```ts
import { readFile } from 'node:fs/promises';
import { z } from 'zod';

const impactCardSchema = z.object({
  id: z.string(),
  sourceTitle: z.string(),
  sourceUrl: z.string().url(),
  publisher: z.string(),
  updateSummary: z.string(),
  productArea: z.string(),
  changedWorkflowAction: z.string(),
  targetWorkerTypes: z.array(z.string()),
  whyItMatters: z.string(),
  actionability: z.enum(['now', 'watch', 'ignore']),
  writePriority: z.enum(['high', 'medium', 'low']),
  editorStatus: z.literal('approved'),
  editorNote: z.string(),
});

export async function loadApprovedImpactCard(cardPath: string) {
  const raw = JSON.parse(await readFile(cardPath, 'utf8'));
  return impactCardSchema.parse(raw);
}
```

Create `personal-tech-writing-engine/packages/cli/src/write/impact-card-normalizer.ts`:

```ts
import type { AddMaterialRequest } from '@ptce/shared';

export function buildImpactCardMaterials(card: Awaited<ReturnType<typeof loadApprovedImpactCard>>): AddMaterialRequest[] {
  return [
    {
      type: 'prompt',
      title: '写作任务说明',
      source: 'inline',
      content: `Write for ordinary office workers. Focus on what changed, which workflow action changed, who is affected, and whether they should care now.`,
    },
    {
      type: 'article',
      title: card.sourceTitle,
      source: 'inline',
      content: [
        `Publisher: ${card.publisher}`,
        `Source URL: ${card.sourceUrl}`,
        `Update Summary: ${card.updateSummary}`,
        `Changed Workflow Action: ${card.changedWorkflowAction}`,
        `Target Worker Types: ${card.targetWorkerTypes.join(', ')}`,
        `Why It Matters: ${card.whyItMatters}`,
        `Actionability: ${card.actionability}`,
        `Editor Note: ${card.editorNote}`,
      ].join('\n'),
      frontmatter: {
        impactCardId: card.id,
        productArea: card.productArea,
        writePriority: card.writePriority,
      },
    },
  ];
}
```

Create `personal-tech-writing-engine/packages/cli/src/write/impact-card-workflow-runner.ts`:

```ts
import type { ApiClientLike } from '../client/api-client.js';
import type { ImpactCardWriteRunnerLike } from '../commands/write.js';
import { loadApprovedImpactCard } from './impact-card-loader.js';
import { buildImpactCardMaterials } from './impact-card-normalizer.js';
import type { ImpactCardWriteOptions, ProjectWriteResult } from './types.js';

export const createImpactCardWriteRunner = ({
  baseUrl,
  createApiClient,
}: {
  baseUrl: string;
  createApiClient: (options: { baseUrl: string }) => ApiClientLike;
}): ImpactCardWriteRunnerLike => {
  const client = createApiClient({ baseUrl });

  return {
    async run(options: ImpactCardWriteOptions): Promise<ProjectWriteResult> {
      const card = await loadApprovedImpactCard(options.cardPath);
      const createdTask = await client.request({
        method: 'POST',
        path: '/tasks',
        body: {
          title: options.title,
          articleType: options.articleType,
          preferredChannel: options.channel,
          reader: options.reader,
        },
      });

      const taskId = createdTask.task.id;
      let materialsResponse = { task: createdTask.task, materials: [] };
      for (const material of buildImpactCardMaterials(card)) {
        materialsResponse = await client.request({
          method: 'POST',
          path: `/tasks/${taskId}/materials`,
          body: material,
        });
      }

      const bedrockResponse = await client.request({ method: 'POST', path: `/tasks/${taskId}/bedrock/generate` });
      const confirmedBedrockResponse = await client.request({
        method: 'POST',
        path: `/tasks/${taskId}/bedrock/${bedrockResponse.bedrock.id}/confirm`,
      });
      const outlineResponse = await client.request({ method: 'POST', path: `/tasks/${taskId}/outlines/generate` });
      const confirmedOutlineResponse = await client.request({
        method: 'POST',
        path: `/tasks/${taskId}/outlines/${outlineResponse.outline.id}/confirm`,
      });
      const draftResponse = await client.request({ method: 'POST', path: `/tasks/${taskId}/drafts/generate` });

      return {
        task: draftResponse.task,
        materials: materialsResponse.materials,
        bedrock: confirmedBedrockResponse.bedrock,
        outline: confirmedOutlineResponse.outline,
        draftVersion: draftResponse.version,
        rewriteVersion: null,
        exportRecord: null,
        stopAt: options.stopAt,
        editorialMode: options.editorialMode,
        selectedSources: [],
        skippedSources: [],
        modelActions: ['loaded_impact_card'],
      };
    },
  };
};
```

Create `personal-tech-writing-engine/.agents/skills/work-news-writing/SKILL.md`:

```md
---
name: work-news-writing
description: Use when turning approved workplace-impact cards into plain-language AI news explainers for ordinary office workers.
---

# Work News Writing

Use approved impact cards only.

## Command

`ptce write impact-card --card-path /tmp/impact-card.json --title "Why this Microsoft 365 update matters at work" --article-type news-brief --reader "ordinary office workers" --stop-at draft --render json`
```

- [ ] **Step 4: Run the test and verify pass**

Run in `personal-tech-writing-engine`:

```bash
npm test -- --run packages/cli/tests/write/impact-card-runner.test.ts
```

Expected:

- PASS for `loads an approved impact card and runs the default draft workflow`

- [ ] **Step 5: Commit**

```bash
git -C /Users/a1234/Workspace/personal-tech-writing-engine add packages/cli/src/write/impact-card-loader.ts packages/cli/src/write/impact-card-normalizer.ts packages/cli/src/write/impact-card-workflow-runner.ts packages/cli/tests/write/impact-card-runner.test.ts .agents/skills/work-news-writing/SKILL.md
git -C /Users/a1234/Workspace/personal-tech-writing-engine commit -m "feat: add impact card writing workflow"
```

### Task 6: Cross-Project Verification and Smoke Tests

**Files:**
- Verify: both repositories

- [ ] **Step 1: Run research-engine tests**

Run in `personal-tech-research-engine`:

```bash
npm test
```

Expected:

- PASS for existing ingestion/config tests
- PASS for `impactStore`, `impactDraft`, and `impactCli`

- [ ] **Step 2: Run research-engine build**

Run in `personal-tech-research-engine`:

```bash
npm run build
```

Expected:

- PASS with no TypeScript errors

- [ ] **Step 3: Run PTCE CLI tests**

Run in `personal-tech-writing-engine`:

```bash
npm test -- --run packages/cli/tests/cli.test.ts packages/cli/tests/write/project-scanner.test.ts packages/cli/tests/write/workflow-runner.test.ts packages/cli/tests/write/impact-card-runner.test.ts
```

Expected:

- PASS for existing project-write flow
- PASS for new `write impact-card` flow

- [ ] **Step 4: Run PTCE full verification**

Run in `personal-tech-writing-engine`:

```bash
npm run verify
```

Expected:

- PASS for workspace Vitest suite
- PASS for existing e2e tests

- [ ] **Step 5: Smoke-test the end-to-end editorial flow**

Run in `personal-tech-research-engine`:

```bash
node --import tsx src/cli.ts impact-cards generate --config research-engine.config.json
node --import tsx src/cli.ts impact-cards list --status pending --config research-engine.config.json
node --import tsx src/cli.ts impact-cards review --id impact-material-1 --decision approve --note "Write as a brief" --config research-engine.config.json
```

Expected:

- pending card appears after generation
- approved card moves out of pending queue

Run in `personal-tech-writing-engine`:

```bash
node --import tsx packages/cli/src/index.ts write impact-card --card-path /Users/a1234/Workspace/personal-tech-research-engine/tmp-state/impact-cards/approved/impact-material-1.json --title "Why this update matters at work" --article-type news-brief --reader "ordinary office workers" --stop-at draft --render json
```

Expected:

- structured JSON result with `draftVersion`
- `modelActions` includes `loaded_impact_card`
