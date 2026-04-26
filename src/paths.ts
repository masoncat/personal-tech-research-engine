import path from 'node:path';
import { mkdir } from 'node:fs/promises';

export interface DataPaths {
  rawDir: string;
  materialsDir: string;
  evaluationsDir: string;
  syncDir: string;
}

export function getDataPaths(stateRoot: string): DataPaths {
  return {
    rawDir: path.join(stateRoot, 'raw'),
    materialsDir: path.join(stateRoot, 'materials'),
    evaluationsDir: path.join(stateRoot, 'evaluations'),
    syncDir: path.join(stateRoot, 'sync')
  };
}

export async function ensureDataDirectories(stateRoot: string): Promise<DataPaths> {
  const paths = getDataPaths(stateRoot);
  await Promise.all(Object.values(paths).map((dir) => mkdir(dir, { recursive: true })));
  return paths;
}
