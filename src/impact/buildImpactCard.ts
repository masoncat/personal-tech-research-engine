import type { ImpactCard, Material, MaterialEvaluation } from '../domain.js';
import { classifyWorkAction } from './classifyWorkAction.js';

function getWritePriority(totalScore: number): ImpactCard['writePriority'] {
  if (totalScore >= 85) {
    return 'high';
  }
  if (totalScore >= 70) {
    return 'medium';
  }
  return 'low';
}

export async function buildImpactCard({
  material,
  evaluation,
}: {
  material: Material;
  evaluation: MaterialEvaluation;
}): Promise<ImpactCard> {
  const hint = classifyWorkAction(material.title, material.content);

  return {
    id: `impact-${material.id}`,
    sourceTitle: material.title,
    sourceUrl: material.sourceUrl,
    sourceType: 'blog',
    publisher: String(material.normalizedMetadata.publisher ?? 'Unknown'),
    publishedAt: material.publishedAt,
    updateSummary: material.content.slice(0, 220),
    productArea: hint.productArea,
    changedWorkflowAction: hint.changedWorkflowAction,
    targetWorkerTypes: hint.targetWorkerTypes,
    whyItMatters:
      hint.changedWorkflowAction.length > 0
        ? `This update changes how office workers handle ${hint.changedWorkflowAction}.`
        : 'This update needs manual review before writing.',
    actionability: hint.changedWorkflowAction.length > 0 && evaluation.totalScore >= 75 ? 'now' : 'watch',
    writePriority: getWritePriority(evaluation.totalScore),
    confidence: Math.min(1, evaluation.totalScore / 100),
    editorStatus: 'pending',
    editorNote: '',
  };
}
