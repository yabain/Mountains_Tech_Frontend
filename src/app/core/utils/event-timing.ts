export type EventTimingStatus = 'UPCOMING' | 'ONGOING' | 'COMPLETED';

export interface EventTimingItem {
  startAt?: string | null;
  startDate?: string | null;
  endAt?: string | null;
  endDate?: string | null;
  status?: string | null;
}

export function eventTimingStatus(event: EventTimingItem, now: Date = new Date()): EventTimingStatus {
  const startValue = event.startAt ?? event.startDate;
  const endValue = event.endAt ?? event.endDate;
  const start = startValue ? new Date(startValue) : null;
  const end = endValue ? new Date(endValue) : null;

  if (end && !Number.isNaN(end.getTime()) && end.getTime() < now.getTime()) {
    return 'COMPLETED';
  }

  if (start && !Number.isNaN(start.getTime())) {
    if (start.getTime() > now.getTime()) return 'UPCOMING';
    if (!end || Number.isNaN(end.getTime()) || end.getTime() >= now.getTime()) return 'ONGOING';
  }

  return 'UPCOMING';
}

export function eventTimingLabel(status: EventTimingStatus): string {
  if (status === 'ONGOING') return 'En cours';
  if (status === 'COMPLETED') return 'Terminé';
  return 'À venir';
}
