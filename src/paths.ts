import path from 'node:path';
import { mkdir } from 'node:fs/promises';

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
    impactApprovedDir: path.join(stateRoot, 'impact-cards', 'approved')
  };
}

export async function ensureDataDirectories(stateRoot: string): Promise<DataPaths> {
  const paths = getDataPaths(stateRoot);
  await Promise.all(Object.values(paths).map((dir) => mkdir(dir, { recursive: true })));
  return paths;
}
