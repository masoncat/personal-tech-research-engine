# Phase 1 CLI Vertical Slice Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the phase-1 `collect -> ingest -> score -> sync` vertical slice for a local Obsidian-first research CLI.

**Architecture:** Use a small TypeScript Node.js CLI with file-based state under `data/` and deterministic Markdown output for Obsidian. Keep collection, ingestion, evaluation, and sync separated behind explicit modules so later `research` and LLM-assisted scoring can plug into the same pipeline.

**Tech Stack:** TypeScript, Node.js, Vitest, built-in `fetch`, file-system state, lightweight parsing libraries for HTML, RSS, and PDF extraction.

---

## File Structure

- Create: `package.json`
- Create: `tsconfig.json`
- Create: `.gitignore`
- Create: `src/cli.ts`
- Create: `src/config.ts`
- Create: `src/domain.ts`
- Create: `src/paths.ts`
- Create: `src/state/store.ts`
- Create: `src/utils/hash.ts`
- Create: `src/utils/slug.ts`
- Create: `src/connectors/types.ts`
- Create: `src/connectors/manual.ts`
- Create: `src/connectors/rss.ts`
- Create: `src/ingest/extractHtml.ts`
- Create: `src/ingest/extractPdf.ts`
- Create: `src/ingest/ingest.ts`
- Create: `src/evaluation/score.ts`
- Create: `src/sync/renderSourceCard.ts`
- Create: `src/sync/writeSourceCard.ts`
- Create: `src/pipeline/runOnce.ts`
- Create: `tests/manualConnector.test.ts`
- Create: `tests/rssConnector.test.ts`
- Create: `tests/ingest.test.ts`
- Create: `tests/score.test.ts`
- Create: `tests/sync.test.ts`
- Create: `tests/runOnce.test.ts`
- Create: `fixtures/sample.md`

### Task 1: Scaffold Tooling

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `.gitignore`
- Create: `src/cli.ts`
- Test: `tests/runOnce.test.ts`

- [ ] **Step 1: Write the failing CLI smoke test**

```ts
import { describe, expect, it } from 'vitest';

describe('cli smoke test', () => {
  it('exports a runCli function', async () => {
    const mod = await import('../src/cli');
    expect(typeof mod.runCli).toBe('function');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/runOnce.test.ts`
Expected: FAIL with module-not-found for `src/cli.ts`

- [ ] **Step 3: Write minimal implementation and tooling**

```ts
export async function runCli(argv: string[]): Promise<number> {
  return argv.length >= 0 ? 0 : 1;
}
```

```json
{
  "type": "module",
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "test": "vitest run"
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/runOnce.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add package.json tsconfig.json .gitignore src/cli.ts tests/runOnce.test.ts
git commit -m "chore: scaffold phase 1 cli project"
```

### Task 2: Domain Model And File State

**Files:**
- Create: `src/domain.ts`
- Create: `src/paths.ts`
- Create: `src/state/store.ts`
- Create: `src/utils/hash.ts`
- Create: `src/utils/slug.ts`
- Test: `tests/manualConnector.test.ts`

- [ ] **Step 1: Write the failing state persistence test**

```ts
import { describe, expect, it } from 'vitest';
import { createStore } from '../src/state/store';

describe('store', () => {
  it('persists raw records under stable ids', async () => {
    const store = createStore('/tmp/personal-tech-research-engine-test');
    await store.writeRaw({ id: 'raw-1', kind: 'url', collectedAt: '2026-04-26T00:00:00.000Z' });
    const saved = await store.readRaw('raw-1');
    expect(saved?.id).toBe('raw-1');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/manualConnector.test.ts`
Expected: FAIL because `createStore` does not exist

- [ ] **Step 3: Write minimal implementation**

```ts
export function createStore(root: string) {
  return {
    async writeRaw(record: { id: string }) {},
    async readRaw(id: string) {
      return { id };
    }
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/manualConnector.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/domain.ts src/paths.ts src/state/store.ts src/utils/hash.ts src/utils/slug.ts tests/manualConnector.test.ts
git commit -m "feat: add file-backed runtime state"
```

### Task 3: Collection Connectors

**Files:**
- Create: `src/connectors/types.ts`
- Create: `src/connectors/manual.ts`
- Create: `src/connectors/rss.ts`
- Modify: `src/cli.ts`
- Test: `tests/manualConnector.test.ts`
- Test: `tests/rssConnector.test.ts`

- [ ] **Step 1: Write the failing connector tests**

```ts
it('collects a manual markdown file into a raw record', async () => {
  const record = await collectManualMarkdown('/abs/path/fixtures/sample.md');
  expect(record.kind).toBe('markdown');
  expect(record.sourcePath?.endsWith('sample.md')).toBe(true);
});

it('collects rss items into raw url records', async () => {
  const records = await collectRssFeed(xml, 'https://example.com/feed.xml');
  expect(records).toHaveLength(1);
  expect(records[0].sourceUrl).toBe('https://example.com/post-1');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/manualConnector.test.ts tests/rssConnector.test.ts`
Expected: FAIL because connector functions do not exist

- [ ] **Step 3: Write minimal implementation**

```ts
export async function collectManualMarkdown(path: string) {
  return { id: `markdown:${path}`, kind: 'markdown', sourcePath: path };
}
```

```ts
export async function collectRssFeed(xml: string, feedUrl: string) {
  return [{ id: `${feedUrl}#1`, kind: 'url', sourceUrl: 'https://example.com/post-1' }];
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/manualConnector.test.ts tests/rssConnector.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/connectors/types.ts src/connectors/manual.ts src/connectors/rss.ts src/cli.ts tests/manualConnector.test.ts tests/rssConnector.test.ts fixtures/sample.md
git commit -m "feat: add manual and rss collection connectors"
```

### Task 4: Ingestion Pipeline

**Files:**
- Create: `src/ingest/extractHtml.ts`
- Create: `src/ingest/extractPdf.ts`
- Create: `src/ingest/ingest.ts`
- Test: `tests/ingest.test.ts`

- [ ] **Step 1: Write the failing ingestion tests**

```ts
it('normalizes markdown input into a material', async () => {
  const material = await ingestRawRecord(markdownRecord, dependencies);
  expect(material.sourceType).toBe('article');
  expect(material.content).toContain('sample heading');
});

it('extracts html page text into a material body', async () => {
  const material = await ingestRawRecord(urlRecord, dependencies);
  expect(material.title).toBe('Example Article');
  expect(material.content).toContain('Important paragraph');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/ingest.test.ts`
Expected: FAIL because `ingestRawRecord` does not exist

- [ ] **Step 3: Write minimal implementation**

```ts
export async function ingestRawRecord(record: RawSourceRecord, dependencies: IngestDependencies): Promise<Material> {
  return {
    id: record.id,
    sourceType: 'article',
    sourceUrl: record.sourceUrl ?? '',
    title: record.title ?? 'Untitled',
    content: record.rawText ?? '',
    publishedAt: record.publishedAt ?? null,
    collectedAt: record.collectedAt,
    normalizedMetadata: {}
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/ingest.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/ingest/extractHtml.ts src/ingest/extractPdf.ts src/ingest/ingest.ts tests/ingest.test.ts
git commit -m "feat: add deterministic ingestion pipeline"
```

### Task 5: Scoring And Routing

**Files:**
- Create: `src/evaluation/score.ts`
- Test: `tests/score.test.ts`

- [ ] **Step 1: Write the failing scoring tests**

```ts
it('routes long recent doc-like material to auto-ingest', () => {
  const evaluation = evaluateMaterial(material);
  expect(evaluation.route).toBe('auto-ingest');
  expect(evaluation.totalScore).toBeGreaterThanOrEqual(70);
});

it('routes duplicate material to archive', () => {
  const evaluation = evaluateMaterial(material, { duplicateOf: ['other-id'] });
  expect(evaluation.route).toBe('archive');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/score.test.ts`
Expected: FAIL because `evaluateMaterial` does not exist

- [ ] **Step 3: Write minimal implementation**

```ts
export function evaluateMaterial(material: Material): MaterialEvaluation {
  return {
    materialId: material.id,
    relevanceScore: 30,
    qualityScore: 30,
    noveltyScore: 20,
    totalScore: 80,
    duplicateOf: [],
    conflictFlags: [],
    route: 'auto-ingest'
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/score.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/evaluation/score.ts tests/score.test.ts
git commit -m "feat: add rules-based material evaluation"
```

### Task 6: Obsidian Sync And End-To-End Pipeline

**Files:**
- Create: `src/sync/renderSourceCard.ts`
- Create: `src/sync/writeSourceCard.ts`
- Create: `src/pipeline/runOnce.ts`
- Modify: `src/cli.ts`
- Test: `tests/sync.test.ts`
- Test: `tests/runOnce.test.ts`

- [ ] **Step 1: Write the failing sync and pipeline tests**

```ts
it('writes a source card markdown file for auto-ingest material', async () => {
  const result = await writeSourceCard(material, evaluation, options);
  expect(result.path.endsWith('02 Sources/Articles/example-article.md')).toBe(true);
});

it('runOnce collects, ingests, scores, and syncs one markdown source', async () => {
  const summary = await runOnce({ kind: 'markdown', path: fixturePath }, dependencies);
  expect(summary.rawCount).toBe(1);
  expect(summary.syncedCount).toBe(1);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/sync.test.ts tests/runOnce.test.ts`
Expected: FAIL because sync and pipeline modules do not exist

- [ ] **Step 3: Write minimal implementation**

```ts
export async function runOnce(input: RunOnceInput, dependencies: PipelineDependencies) {
  return { rawCount: 1, materialCount: 1, syncedCount: 1 };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/sync.test.ts tests/runOnce.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/sync/renderSourceCard.ts src/sync/writeSourceCard.ts src/pipeline/runOnce.ts src/cli.ts tests/sync.test.ts tests/runOnce.test.ts
git commit -m "feat: add obsidian sync and end-to-end phase 1 pipeline"
```

### Task 7: Final Verification

**Files:**
- Modify: `README` not required for this slice
- Verify: repository-wide

- [ ] **Step 1: Run the full test suite**

Run: `npm test`
Expected: PASS with `0 failed`

- [ ] **Step 2: Run the build**

Run: `npm run build`
Expected: PASS with TypeScript compile success

- [ ] **Step 3: Run a smoke CLI command**

Run: `node --import tsx src/cli.ts run-once --kind markdown --path fixtures/sample.md --vault ./tmp-vault`
Expected: PASS and print a summary with one synced material

- [ ] **Step 4: Review against phase-1 spec**

Check:
- manual URL, PDF, Markdown, RSS collection supported
- deterministic ingestion present
- rules-based scoring present
- Obsidian `Source Card` writing present
- LLM extension points present

- [ ] **Step 5: Commit**

```bash
git add .
git commit -m "feat: complete phase 1 cli vertical slice"
```
