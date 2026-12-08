import { TestBed } from '@angular/core/testing';
import { ConsentService } from './consent.service';

describe('ConsentService', () => {
  let service: ConsentService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(ConsentService);
  });

  afterEach(() => localStorage.clear());

  it('starts with no choice', () => {
    expect(service.consent()).toBeNull();
    expect(service.needsChoice()).toBeTrue();
    expect(service.hasAnalyticsConsent()).toBeFalse();
  });

  it('persists acceptance and enables analytics', () => {
    service.accept();

    expect(service.hasAnalyticsConsent()).toBeTrue();
    expect(localStorage.getItem(ConsentService.STORAGE_KEY)).toBe('accepted');
  });

  it('persists refusal without enabling analytics', () => {
    service.refuse();

    expect(service.hasAnalyticsConsent()).toBeFalse();
    expect(service.needsChoice()).toBeFalse();
    expect(localStorage.getItem(ConsentService.STORAGE_KEY)).toBe('refused');
  });

  it('resets the choice', () => {
    service.accept();
    service.reset();

    expect(service.needsChoice()).toBeTrue();
    expect(localStorage.getItem(ConsentService.STORAGE_KEY)).toBeNull();
  });

  it('ignores an invalid stored value', () => {
    localStorage.setItem(ConsentService.STORAGE_KEY, 'maybe');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    const fresh = TestBed.inject(ConsentService);

    expect(fresh.consent()).toBeNull();
  });
});
