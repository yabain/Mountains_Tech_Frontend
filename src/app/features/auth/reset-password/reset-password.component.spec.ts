import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { ResetPasswordComponent } from './reset-password.component';

describe('ResetPasswordComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ResetPasswordComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap({ token: 'reset-token' }), fragment: null } }
        }
      ]
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('reads the token from the query string', () => {
    const fixture = TestBed.createComponent(ResetPasswordComponent);
    expect(fixture.componentInstance.token).toBe('reset-token');
  });

  it('rejects mismatched passwords', () => {
    const fixture = TestBed.createComponent(ResetPasswordComponent);
    fixture.componentInstance.form.setValue({ password: 'password123', confirmation: 'different123' });

    expect(fixture.componentInstance.form.hasError('mismatch')).toBeTrue();
    fixture.componentInstance.submit();
    httpMock.expectNone(`${environment.apiUrl}/auth/reset-password`);
  });

  it('sends the token and the new password', () => {
    const fixture = TestBed.createComponent(ResetPasswordComponent);
    fixture.componentInstance.form.setValue({ password: 'password123', confirmation: 'password123' });
    fixture.componentInstance.submit();

    const req = httpMock.expectOne(`${environment.apiUrl}/auth/reset-password`);
    expect(req.request.body).toEqual({ token: 'reset-token', password: 'password123' });
    req.flush({});

    expect(fixture.componentInstance.success()).toBeTrue();
  });
});
