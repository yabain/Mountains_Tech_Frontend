export type ContactWorkflowStatus = 'NEW' | 'IN_PROGRESS' | 'RESOLVED' | 'SPAM';

export function availableContactTransitions(status: unknown): ContactWorkflowStatus[] {
  switch (String(status ?? '').toUpperCase()) {
    case 'NEW':
      return ['IN_PROGRESS', 'SPAM'];
    case 'IN_PROGRESS':
      return ['RESOLVED', 'SPAM'];
    default:
      return [];
  }
}
