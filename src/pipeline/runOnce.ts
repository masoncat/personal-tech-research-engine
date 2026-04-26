import { readFile } from 'node:fs/promises';
import type { Material, RawSourceRecord } from '../domain.js';
import { createStore } from '../state/store.js';
import { collectManualMarkdown, collectManualPdf, collectManualUrl } from '../connectors/manual.js';
import { collectRssFeed } from '../connectors/rss.js';
import { ingestRawRecord } from '../ingest/ingest.js';
import { evaluateMaterial } from '../evaluation/score.js';
import { writeSourceCard } from '../sync/writeSourceCard.js';
import { resolveRuntimePaths } from '../config.js';
import type { CollectInput } from '../connectors/types.js';

export interface RunOnceOptions {
  input: CollectInput;
  runtime?: {
    stateRoot?: string;
    vaultRoot?: string;
  };
}

export interface RunOnceSummary {
  rawCount: number;
  materialCount: number;
  syncedCount: number;
}

async function collectInput(input: CollectInput): Promise<RawSourceRecord[]> {
  switch (input.kind) {
    case 'markdown':
      if (!input.path) throw new Error('markdown input requires --path');
      return [await collectManualMarkdown(input.path)];
    case 'pdf':
      if (!input.path) throw new Error('pdf input requires --path');
      return [await collectManualPdf(input.path)];
    case 'url':
      if (!input.url) throw new Error('url input requires --url');
      return [await collectManualUrl(input.url)];
    case 'rss': {
      if (input.xml) {
        if (!input.feedUrl) throw new Error('rss xml input requires --feed-url');
        return collectRssFeed(input.xml, input.feedUrl);
      }
      if (!input.feedUrl) throw new Error('rss input requires --feed-url');
      const response = await fetch(input.feedUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch RSS feed ${input.feedUrl}: ${response.status}`);
      }
      return collectRssFeed(await response.text(), input.feedUrl);
    }
  }
}

function findDuplicates(material: Material, existingMaterials: Material[]): string[] {
  const contentHash = material.normalizedMetadata.contentHash;
  return existingMaterials
    .filter((candidate) => {
      if (candidate.id === material.id) {
        return false;
      }
      const candidateHash = candidate.normalizedMetadata.contentHash;
      return candidate.sourceUrl === material.sourceUrl || (contentHash && candidateHash && candidateHash === contentHash);
    })
    .map((candidate) => candidate.id);
}

export async function runOnce(options: RunOnceOptions): Promise<RunOnceSummary> {
  const runtime = resolveRuntimePaths(options.runtime);
  const store = createStore(runtime.stateRoot);
  await store.ensureReady();

  const rawRecords = await collectInput(options.input);
  await Promise.all(rawRecords.map((record) => store.writeRaw(record)));

  const existingMaterials = await store.listMaterials();
  const materials = await Promise.all(rawRecords.map((record) => ingestRawRecord(record)));

  await Promise.all(materials.map((material) => store.writeMaterial(material)));

  let syncedCount = 0;
  for (const material of materials) {
    const duplicateOf = findDuplicates(material, existingMaterials);
    const evaluation = evaluateMaterial(material, { duplicateOf });
    await store.writeEvaluation(evaluation);

    if (evaluation.route === 'auto-ingest') {
      const existingSync = await store.readSyncRecord(material.id);
      if (!existingSync) {
        const result = await writeSourceCard(material, evaluation, { vaultRoot: runtime.vaultRoot });
        await store.writeSyncRecord({
          materialId: material.id,
          notePath: result.path,
          syncedAt: new Date().toISOString()
        });
      }
      syncedCount += 1;
    }
  }

  return {
    rawCount: rawRecords.length,
    materialCount: materials.length,
    syncedCount
  };
}

export async function collectOnly(input: CollectInput, stateRoot: string): Promise<number> {
  const runtime = resolveRuntimePaths({ stateRoot });
  const store = createStore(runtime.stateRoot);
  await store.ensureReady();
  const rawRecords = await collectInput(input);
  await Promise.all(rawRecords.map((record) => store.writeRaw(record)));
  return rawRecords.length;
}

export async function ingestStored(stateRoot: string): Promise<number> {
  const runtime = resolveRuntimePaths({ stateRoot });
  const store = createStore(runtime.stateRoot);
  const raws = await store.listRaw();
  const materials = await Promise.all(raws.map((record) => ingestRawRecord(record)));
  await Promise.all(materials.map((material) => store.writeMaterial(material)));
  return materials.length;
}

export async function scoreStored(stateRoot: string): Promise<number> {
  const runtime = resolveRuntimePaths({ stateRoot });
  const store = createStore(runtime.stateRoot);
  const materials = await store.listMaterials();
  let count = 0;
  for (const material of materials) {
    const duplicateOf = findDuplicates(
      material,
      materials.filter((candidate) => candidate.id !== material.id)
    );
    const evaluation = evaluateMaterial(material, { duplicateOf });
    await store.writeEvaluation(evaluation);
    count += 1;
  }
  return count;
}

export async function syncStored(stateRoot: string, vaultRoot: string): Promise<number> {
  const runtime = resolveRuntimePaths({ stateRoot, vaultRoot });
  const store = createStore(runtime.stateRoot);
  const materials = await store.listMaterials();
  const evaluations = await store.listEvaluations();
  const evaluationMap = new Map(evaluations.map((evaluation) => [evaluation.materialId, evaluation]));
  let count = 0;

  for (const material of materials) {
    const evaluation = evaluationMap.get(material.id);
    if (!evaluation || evaluation.route !== 'auto-ingest') {
      continue;
    }
    const existingSync = await store.readSyncRecord(material.id);
    if (!existingSync) {
      const result = await writeSourceCard(material, evaluation, { vaultRoot: runtime.vaultRoot });
      await store.writeSyncRecord({
        materialId: material.id,
        notePath: result.path,
        syncedAt: new Date().toISOString()
      });
    }
    count += 1;
  }

  return count;
}

export async function loadRssXmlFile(filePath: string): Promise<string> {
  return readFile(filePath, 'utf8');
}
