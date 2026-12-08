import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
import { environment } from '../../../../environments/environment';

describe('AuthService refresh', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('stores the new access token returned by /auth/refresh', () => {
    const tokens: (string | null)[] = [];
    service.refreshAccessToken().subscribe((value) => tokens.push(value));

    const req = httpMock.expectOne(`${environment.apiUrl}/auth/refresh`);
    expect(req.request.method).toBe('POST');
    req.flush({ data: { accessToken: 'new-token' } });

    expect(tokens).toEqual(['new-token']);
    expect(localStorage.getItem('access_token')).toBe('new-token');
  });

  it('shares a single refresh request between concurrent callers', () => {
    const values: (string | null)[] = [];
    service.refreshAccessToken().subscribe((value) => values.push(value));
    service.refreshAccessToken().subscribe((value) => values.push(value));

    const req = httpMock.expectOne(`${environment.apiUrl}/auth/refresh`);
    req.flush({ accessToken: 'shared-token' });

    expect(values).toEqual(['shared-token', 'shared-token']);
  });

  it('clears the session when refresh fails', () => {
    localStorage.setItem('access_token', 'expired');
    localStorage.setItem('refresh_token', 'refresh');

    service.refreshAccessToken().subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/auth/refresh`);
    req.flush({ message: 'nope' }, { status: 401, statusText: 'Unauthorized' });

    expect(localStorage.getItem('access_token')).toBeNull();
    expect(localStorage.getItem('refresh_token')).toBeNull();
  });
});
