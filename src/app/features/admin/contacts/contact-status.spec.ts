import { availableContactTransitions } from './contact-status';

describe('availableContactTransitions', () => {
  it('matches the backend transitions from NEW', () => {
    expect(availableContactTransitions('NEW')).toEqual(['IN_PROGRESS', 'SPAM']);
  });

  it('matches the backend transitions from IN_PROGRESS', () => {
    expect(availableContactTransitions('IN_PROGRESS')).toEqual(['RESOLVED', 'SPAM']);
  });

  it('does not expose transitions from terminal statuses', () => {
    expect(availableContactTransitions('RESOLVED')).toEqual([]);
    expect(availableContactTransitions('SPAM')).toEqual([]);
  });
});
