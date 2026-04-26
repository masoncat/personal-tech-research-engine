import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Material, MaterialEvaluation } from '../domain.js';
import { slugify } from '../utils/slug.js';
import { renderSourceCard } from './renderSourceCard.js';

function resolveBucket(sourceType: Material['sourceType']): string {
  switch (sourceType) {
    case 'paper':
      return 'Papers';
    case 'doc':
      return 'Docs';
    case 'news':
      return 'News';
    case 'article':
    default:
      return 'Articles';
  }
}

export async function writeSourceCard(
  material: Material,
  evaluation: MaterialEvaluation,
  options: { vaultRoot: string }
): Promise<{ path: string }> {
  const folder = path.join(options.vaultRoot, '02 Sources', resolveBucket(material.sourceType));
  await mkdir(folder, { recursive: true });
  const filePath = path.join(folder, `${slugify(material.title)}.md`);
  await writeFile(filePath, renderSourceCard(material, evaluation));
  return { path: filePath };
}
