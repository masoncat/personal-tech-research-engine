import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { RawSourceRecord } from '../domain.js';
import { sha256 } from '../utils/hash.js';

function collectedAtNow(): string {
  return new Date().toISOString();
}

export async function collectManualUrl(sourceUrl: string): Promise<RawSourceRecord> {
  return {
    id: sha256(`url:${sourceUrl}`),
    kind: 'url',
    sourceUrl,
    collectedAt: collectedAtNow()
  };
}

export async function collectManualPdf(sourcePath: string): Promise<RawSourceRecord> {
  return {
    id: sha256(`pdf:${sourcePath}`),
    kind: 'pdf',
    sourcePath,
    title: path.basename(sourcePath, path.extname(sourcePath)),
    collectedAt: collectedAtNow()
  };
}

export async function collectManualMarkdown(sourcePath: string): Promise<RawSourceRecord> {
  const rawText = await readFile(sourcePath, 'utf8');
  const titleLine = rawText.split('\n').find((line) => line.trim().startsWith('# '));

  return {
    id: sha256(`markdown:${sourcePath}`),
    kind: 'markdown',
    sourcePath,
    title: titleLine ? titleLine.replace(/^# /, '').trim() : path.basename(sourcePath, path.extname(sourcePath)),
    rawText,
    collectedAt: collectedAtNow()
  };
}
