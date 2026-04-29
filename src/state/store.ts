import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { ImpactCard, Material, MaterialEvaluation, RawSourceRecord, SyncRecord } from '../domain.js';
import { ensureDataDirectories, getDataPaths } from '../paths.js';

async function readJsonFile<T>(filePath: string): Promise<T | null> {
  try {
    return JSON.parse(await readFile(filePath, 'utf8')) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return null;
    }
    throw error;
  }
}

async function listJsonFiles<T>(dir: string): Promise<T[]> {
  const { readdir } = await import('node:fs/promises');
  try {
    const entries = await readdir(dir);
    const values = await Promise.all(entries.filter((entry) => entry.endsWith('.json')).map((entry) => readJsonFile<T>(path.join(dir, entry))));
    return values.reduce<T[]>((accumulator, value) => {
      if (value !== null) {
        accumulator.push(value);
      }
      return accumulator;
    }, []);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return [];
    }
    throw error;
  }
}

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

export function createStore(stateRoot: string) {
  const paths = getDataPaths(stateRoot);

  return {
    async ensureReady(): Promise<void> {
      await ensureDataDirectories(stateRoot);
    },
    async writeRaw(record: RawSourceRecord): Promise<void> {
      await ensureDataDirectories(stateRoot);
      await writeJsonFile(path.join(paths.rawDir, `${record.id}.json`), record);
    },
    async readRaw(id: string): Promise<RawSourceRecord | null> {
      return readJsonFile<RawSourceRecord>(path.join(paths.rawDir, `${id}.json`));
    },
    async listRaw(): Promise<RawSourceRecord[]> {
      return listJsonFiles<RawSourceRecord>(paths.rawDir);
    },
    async writeMaterial(material: Material): Promise<void> {
      await ensureDataDirectories(stateRoot);
      await writeJsonFile(path.join(paths.materialsDir, `${material.id}.json`), material);
    },
    async listMaterials(): Promise<Material[]> {
      return listJsonFiles<Material>(paths.materialsDir);
    },
    async writeEvaluation(evaluation: MaterialEvaluation): Promise<void> {
      await ensureDataDirectories(stateRoot);
      await writeJsonFile(path.join(paths.evaluationsDir, `${evaluation.materialId}.json`), evaluation);
    },
    async listEvaluations(): Promise<MaterialEvaluation[]> {
      return listJsonFiles<MaterialEvaluation>(paths.evaluationsDir);
    },
    async writeSyncRecord(record: SyncRecord): Promise<void> {
      await ensureDataDirectories(stateRoot);
      await writeJsonFile(path.join(paths.syncDir, `${record.materialId}.json`), record);
    },
    async readSyncRecord(materialId: string): Promise<SyncRecord | null> {
      return readJsonFile<SyncRecord>(path.join(paths.syncDir, `${materialId}.json`));
    },
    async writeImpactCard(card: ImpactCard): Promise<void> {
      await ensureDataDirectories(stateRoot);
      await removeIfExists(path.join(paths.impactPendingDir, `${card.id}.json`));
      await removeIfExists(path.join(paths.impactApprovedDir, `${card.id}.json`));
      await writeJsonFile(path.join(getImpactDir(paths, card.editorStatus), `${card.id}.json`), card);
    },
    async readImpactCard(status: 'pending' | 'approved', id: string): Promise<ImpactCard | null> {
      const dir = status === 'approved' ? paths.impactApprovedDir : paths.impactPendingDir;
      return readJsonFile<ImpactCard>(path.join(dir, `${id}.json`));
    },
    async findImpactCard(id: string): Promise<ImpactCard | null> {
      const pendingCard = await readJsonFile<ImpactCard>(path.join(paths.impactPendingDir, `${id}.json`));
      if (pendingCard) {
        return pendingCard;
      }
      return readJsonFile<ImpactCard>(path.join(paths.impactApprovedDir, `${id}.json`));
    },
    async listImpactCards(status: 'pending' | 'approved'): Promise<ImpactCard[]> {
      const dir = status === 'approved' ? paths.impactApprovedDir : paths.impactPendingDir;
      const cards = await listJsonFiles<ImpactCard>(dir);
      return cards.filter((card) => card.editorStatus === status);
    }
  };
}
