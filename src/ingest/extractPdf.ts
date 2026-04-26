import { readFile } from 'node:fs/promises';
import pdfParse from 'pdf-parse';

export async function extractPdfText(filePath: string): Promise<string> {
  const buffer = await readFile(filePath);
  const result = await pdfParse(buffer);
  return result.text.trim();
}
