import path from 'node:path';
import type { RuntimePaths } from './domain.js';

export function resolveRuntimePaths(overrides: Partial<RuntimePaths> = {}): RuntimePaths {
  return {
    stateRoot: overrides.stateRoot ? path.resolve(overrides.stateRoot) : path.resolve('data'),
    vaultRoot: overrides.vaultRoot ? path.resolve(overrides.vaultRoot) : path.resolve('Vault')
  };
}

export const scoreThresholds = {
  autoIngest: 70,
  archive: 35
};
