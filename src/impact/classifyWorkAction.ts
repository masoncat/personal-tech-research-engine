import type { ProductArea, WorkerType } from '../domain.js';

export interface WorkActionHint {
  productArea: ProductArea;
  changedWorkflowAction: string;
  targetWorkerTypes: WorkerType[];
}

export function classifyWorkAction(title: string, content: string): WorkActionHint {
  const haystack = `${title} ${content}`.toLowerCase();

  if (haystack.includes('meeting') || haystack.includes('recap') || haystack.includes('action item')) {
    return {
      productArea: 'meetings',
      changedWorkflowAction: 'summarizing meetings',
      targetWorkerTypes: ['project-manager', 'operations', 'general-office'],
    };
  }

  if (haystack.includes('draft') || haystack.includes('rewrite') || haystack.includes('document')) {
    return {
      productArea: 'writing',
      changedWorkflowAction: 'writing first drafts',
      targetWorkerTypes: ['content', 'operations', 'general-office'],
    };
  }

  return {
    productArea: 'other',
    changedWorkflowAction: '',
    targetWorkerTypes: ['general-office'],
  };
}
