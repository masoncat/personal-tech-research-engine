import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Material, MaterialEvaluation, RawSourceRecord, SyncRecord } from '../domain.js';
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

export function createStore(stateRoot: string) {
  const paths = getDataPaths(stateRoot);

  return {
    async ensureReady(): Promise<void> {
      await ensureDataDirectories(stateRoot);
    },
    async writeRaw(record: RawSourceRecord): Promise<void> {
      await ensureDataDirectories(stateRoot);
      await writeFile(path.join(paths.rawDir, `${record.id}.json`), JSON.stringify(record, null, 2));
    },
    async readRaw(id: string): Promise<RawSourceRecord | null> {
      return readJsonFile<RawSourceRecord>(path.join(paths.rawDir, `${id}.json`));
    },
    async listRaw(): Promise<RawSourceRecord[]> {
      return listJsonFiles<RawSourceRecord>(paths.rawDir);
    },
    async writeMaterial(material: Material): Promise<void> {
      await ensureDataDirectories(stateRoot);
      await writeFile(path.join(paths.materialsDir, `${material.id}.json`), JSON.stringify(material, null, 2));
    },
    async listMaterials(): Promise<Material[]> {
      return listJsonFiles<Material>(paths.materialsDir);
    },
    async writeEvaluation(evaluation: MaterialEvaluation): Promise<void> {
      await ensureDataDirectories(stateRoot);
      await writeFile(path.join(paths.evaluationsDir, `${evaluation.materialId}.json`), JSON.stringify(evaluation, null, 2));
    },
    async listEvaluations(): Promise<MaterialEvaluation[]> {
      return listJsonFiles<MaterialEvaluation>(paths.evaluationsDir);
    },
    async writeSyncRecord(record: SyncRecord): Promise<void> {
      await ensureDataDirectories(stateRoot);
      await writeFile(path.join(paths.syncDir, `${record.materialId}.json`), JSON.stringify(record, null, 2));
    },
    async readSyncRecord(materialId: string): Promise<SyncRecord | null> {
      return readJsonFile<SyncRecord>(path.join(paths.syncDir, `${materialId}.json`));
    }
  };
}
