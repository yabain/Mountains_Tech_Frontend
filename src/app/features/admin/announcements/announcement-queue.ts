export interface AnnouncementQueueResult {
  jobId?: string;
  status?: string;
  message?: string;
}

export function announcementQueueFailure(
  result: AnnouncementQueueResult | null | undefined,
  expectedStatus: 'PROCESSING' | 'SCHEDULED'
): string {
  if (result?.status === expectedStatus && result.jobId) {
    return '';
  }
  return result?.message || "La campagne n'a pas été ajoutée à la file d'envoi.";
}
