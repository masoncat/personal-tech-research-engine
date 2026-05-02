# Impact Card Editorial CLI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add config support for official workplace sources plus `impact-cards generate/list/review` CLI commands and repo-local skills in `personal-tech-research-engine`.

**Architecture:** Keep the existing PTRE collection pipeline intact. Add official-source metadata in project config, a small card renderer, and an explicit `impact-cards` command group so editorial decisions stay visible instead of being hidden in `run-once`.

**Tech Stack:** TypeScript, Node.js, Vitest, existing PTRE CLI and config loader.

---

## File Structure

- Modify: `src/projectConfig.ts`
- Modify: `src/cli.ts`
- Create: `src/impact/renderImpactCard.ts`
- Create: `tests/impactCli.test.ts`
- Create: `.agents/skills/official-workflow-research/SKILL.md`
- Create: `.agents/skills/impact-card-editor/SKILL.md`

### Task 1: Extend Project Config With Official Source Metadata

**Files:**
- Modify: `src/projectConfig.ts`

- [ ] **Step 1: Add official-source config types**

Update `src/projectConfig.ts`:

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

- [ ] **Step 2: Keep config loading backward-compatible**

Update the raw config interface and loader so `officialSources` defaults to an empty array:

```ts
interface RawProjectConfig {
  vaultRoot?: string;
  stateRoot?: string;
  rssFeeds?: ProjectRssFeed[];
  officialSources?: OfficialSource[];
}

return {
  vaultRoot: resolveMaybeRelative(configDir, raw.vaultRoot),
  stateRoot: resolveMaybeRelative(configDir, raw.stateRoot),
  rssFeeds: (raw.rssFeeds ?? []).map((feed) => normalizeFeed(feed, configDir)),
  officialSources: (raw.officialSources ?? []).map((source) => ({
    ...source,
    xmlPath: resolveMaybeRelative(configDir, source.xmlPath),
  })),
};
```

- [ ] **Step 3: Commit**

```bash
git add src/projectConfig.ts
git commit -m "feat: add official source metadata config"
```

### Task 2: Add `impact-cards` CLI Commands

**Files:**
- Modify: `src/cli.ts`
- Create: `src/impact/renderImpactCard.ts`
- Create: `tests/impactCli.test.ts`

- [ ] **Step 1: Write the failing CLI test**

Create `tests/impactCli.test.ts`:

```ts
import { mkdtemp, rm } from 'node:fs/promises';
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
  it('supports listing pending cards', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'ptre-impact-cli-'));
    cleanupPaths.push(root);

    const exitCode = await runCli(['impact-cards', 'list', '--status', 'pending', '--state-root', root]);

    expect(exitCode).toBe(0);
  });
});
```

- [ ] **Step 2: Run the test to verify failure**

Run:

```bash
npm test -- tests/impactCli.test.ts
```

Expected:

- FAIL because `impact-cards` command group does not exist

- [ ] **Step 3: Add the text renderer**

Create `src/impact/renderImpactCard.ts`:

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

- [ ] **Step 4: Add `generate`, `list`, and `review` commands**

Update `src/cli.ts`:

```ts
import { createStore } from './state/store.js';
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
    if (!options.id || !options.decision) {
      console.error('impact-cards review requires --id and --decision');
      return 1;
    }
    const current = await store.readImpactCard('pending', options.id);
    if (!current) {
      console.error(`Impact card not found: ${options.id}`);
      return 1;
    }
    const updated = {
      ...current,
      editorStatus: options.decision === 'approve' ? 'approved' : 'pending',
      actionability: options.decision === 'watch' ? 'watch' : current.actionability,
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

- [ ] **Step 5: Run the test to verify pass**

Run:

```bash
npm test -- tests/impactCli.test.ts
```

Expected:

- PASS for `supports listing pending cards`

- [ ] **Step 6: Commit**

```bash
git add src/cli.ts src/impact/renderImpactCard.ts tests/impactCli.test.ts
git commit -m "feat: add impact cards cli"
```

### Task 3: Add Repo-Local Skills and Verify the Editorial Flow

**Files:**
- Create: `.agents/skills/official-workflow-research/SKILL.md`
- Create: `.agents/skills/impact-card-editor/SKILL.md`

- [ ] **Step 1: Add the research skill**

Create `.agents/skills/official-workflow-research/SKILL.md`:

```md
---
name: official-workflow-research
description: Use when collecting official workplace AI product updates and generating impact-card drafts for later editorial review.
---

# Official Workflow Research

Use the research engine first, not the writing engine.

## Commands

- `node --import tsx src/cli.ts impact-cards generate --config research-engine.config.json`
- `node --import tsx src/cli.ts impact-cards list --status pending --config research-engine.config.json`
```

- [ ] **Step 2: Add the editor skill**

Create `.agents/skills/impact-card-editor/SKILL.md`:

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

- [ ] **Step 3: Verify the end-to-end PTRE flow**

Run:

```bash
npm test -- tests/impactCli.test.ts
node --import tsx src/cli.ts impact-cards generate --config research-engine.config.json
node --import tsx src/cli.ts impact-cards list --status pending --config research-engine.config.json
```

Expected:

- tests pass
- at least one pending card is shown when qualifying materials exist

- [ ] **Step 4: Commit**

```bash
git add .agents/skills/official-workflow-research/SKILL.md .agents/skills/impact-card-editor/SKILL.md
git commit -m "docs: add impact card editorial skills"
```
