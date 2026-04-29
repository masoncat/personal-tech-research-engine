import type { ImpactCard } from '../domain.js';

export function renderImpactCard(card: ImpactCard): string {
  return [
    `id: ${card.id}`,
    `status: ${card.editorStatus}`,
    `publisher: ${card.publisher}`,
    `title: ${card.sourceTitle}`,
    `productArea: ${card.productArea}`,
    `workflowAction: ${card.changedWorkflowAction || '(missing)'}`,
    `actionability: ${card.actionability}`,
    `priority: ${card.writePriority}`,
    `editorNote: ${card.editorNote}`,
  ].join('\n');
}
