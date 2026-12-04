import { announcementQueueFailure } from './announcement-queue';

describe('announcementQueueFailure', () => {
  it('accepts a queued campaign with a job ID', () => {
    expect(announcementQueueFailure(
      { status: 'PROCESSING', jobId: 'job-1' },
      'PROCESSING'
    )).toBe('');
  });

  it('surfaces the backend message when the queue is disabled', () => {
    expect(announcementQueueFailure(
      { status: 'QUEUED_NOOP', message: "La file d'attente est désactivée." },
      'PROCESSING'
    )).toBe("La file d'attente est désactivée.");
  });

  it('rejects a response without a job ID', () => {
    expect(announcementQueueFailure({ status: 'PROCESSING' }, 'PROCESSING'))
      .toBe("La campagne n'a pas été ajoutée à la file d'envoi.");
  });
});
