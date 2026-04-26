import { mkdtemp, readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { runOnce } from '../src/pipeline/runOnce.js';

const cleanupPaths: string[] = [];

afterEach(async () => {
  const { rm } = await import('node:fs/promises');
  await Promise.all(cleanupPaths.splice(0).map((target) => rm(target, { force: true, recursive: true })));
});

describe('runOnce', () => {
  it('collects, ingests, scores, and syncs one markdown source', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'ptre-run-'));
    cleanupPaths.push(root);

    const result = await runOnce(
      {
        input: {
          kind: 'markdown',
          path: path.resolve('fixtures/sample.md')
        },
        runtime: {
          stateRoot: path.join(root, 'state'),
          vaultRoot: path.join(root, 'vault')
        }
      }
    );

    expect(result.rawCount).toBe(1);
    expect(result.materialCount).toBe(1);
    expect(result.syncedCount).toBe(1);

    const note = await readFile(
      path.join(root, 'vault', '02 Sources', 'Articles', 'sample-heading.md'),
      'utf8'
    );
    expect(note).toContain('type: source-card');
    expect(note).toContain('Sample Heading');
  });
});
