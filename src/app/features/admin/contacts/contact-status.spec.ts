import { shouldMoveContactToInProgress } from './contact-status';

describe('shouldMoveContactToInProgress', () => {
  const now = Date.parse('2026-03-16T12:00:00.000Z');

  it('moves a NEW contact at the 12-hour threshold', () => {
    const createdAt = new Date(now - 12 * 60 * 60 * 1000).toISOString();
    expect(shouldMoveContactToInProgress({ status: 'NEW', createdAt }, now)).toBeTrue();
  });

  it('keeps a NEW contact before the 12-hour threshold', () => {
    const createdAt = new Date(now - 11 * 60 * 60 * 1000).toISOString();
    expect(shouldMoveContactToInProgress({ status: 'NEW', createdAt }, now)).toBeFalse();
  });

  it('does not alter a contact that already has another status', () => {
    const createdAt = new Date(now - 24 * 60 * 60 * 1000).toISOString();
    expect(shouldMoveContactToInProgress({ status: 'RESOLVED', createdAt }, now)).toBeFalse();
  });
});
