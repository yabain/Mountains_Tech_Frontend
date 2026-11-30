const CONTACT_RESPONSE_WINDOW_MS = 12 * 60 * 60 * 1000;

export function shouldMoveContactToInProgress(contact: Record<string, unknown>, now = Date.now()): boolean {
  if (String(contact['status'] ?? '').toUpperCase() !== 'NEW') {
    return false;
  }

  const submittedAt = contact['createdAt'] ?? contact['submittedAt'] ?? contact['submissionDate'];
  const timestamp = typeof submittedAt === 'string' || typeof submittedAt === 'number'
    ? new Date(submittedAt).getTime()
    : Number.NaN;

  return Number.isFinite(timestamp) && now - timestamp >= CONTACT_RESPONSE_WINDOW_MS;
}
