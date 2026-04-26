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

export function mergeRuntimePaths(
  defaults: Partial<RuntimePaths> = {},
  overrides: Partial<RuntimePaths> = {}
): RuntimePaths {
  return resolveRuntimePaths({
    stateRoot: overrides.stateRoot ?? defaults.stateRoot,
    vaultRoot: overrides.vaultRoot ?? defaults.vaultRoot
  });
}
