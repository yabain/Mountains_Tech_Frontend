import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { MonitoringService } from './monitoring.service';

describe('MonitoringService', () => {
  let service: MonitoringService;
  const originalEndpoint = environment.monitoringUrl;

  beforeEach(() => {
    spyOn(console, 'error');
    TestBed.configureTestingModule({});
    service = TestBed.inject(MonitoringService);
  });

  afterEach(() => {
    environment.monitoringUrl = originalEndpoint;
  });

  it('does nothing network-wise when no endpoint is configured', () => {
    environment.monitoringUrl = '';
    const fetchSpy = spyOn(window, 'fetch');

    service.captureException(new Error('boom'));

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('posts normalised errors to the configured endpoint', () => {
    environment.monitoringUrl = 'https://monitor.example.com/collect';
    const fetchSpy = spyOn(window, 'fetch').and.returnValue(Promise.resolve({} as Response));

    service.captureException(new Error('boom'), { source: 'unit-test', status: 500 });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.calls.mostRecent().args;
    expect(url).toBe(environment.monitoringUrl);
    const body = JSON.parse(String(init?.body));
    expect(body.message).toBe('boom');
    expect(body.context.source).toBe('unit-test');
    expect(body.context.status).toBe(500);
  });

  it('never throws when the transport fails', () => {
    environment.monitoringUrl = 'https://monitor.example.com/collect';
    spyOn(window, 'fetch').and.returnValue(Promise.reject(new Error('offline')));

    expect(() => service.captureMessage('hello')).not.toThrow();
  });
});
