import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { ForgotPasswordComponent } from './forgot-password.component';

describe('ForgotPasswordComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ForgotPasswordComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('does not submit an invalid e-mail', () => {
    const fixture = TestBed.createComponent(ForgotPasswordComponent);
    fixture.componentInstance.submit();

    expect(fixture.componentInstance.sent()).toBeFalse();
    httpMock.expectNone(`${environment.apiUrl}/auth/forgot-password`);
  });

  it('sends the request and shows the generic confirmation', () => {
    const fixture = TestBed.createComponent(ForgotPasswordComponent);
    fixture.componentInstance.form.setValue({ email: 'user@example.com' });
    fixture.componentInstance.submit();

    const req = httpMock.expectOne(`${environment.apiUrl}/auth/forgot-password`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'user@example.com' });
    req.flush({});

    expect(fixture.componentInstance.sent()).toBeTrue();
  });

  it('shows a generic confirmation even when the backend rejects the request', () => {
    const fixture = TestBed.createComponent(ForgotPasswordComponent);
    fixture.componentInstance.form.setValue({ email: 'user@example.com' });
    fixture.componentInstance.submit();

    const req = httpMock.expectOne(`${environment.apiUrl}/auth/forgot-password`);
    req.flush({ message: 'unknown' }, { status: 404, statusText: 'Not Found' });

    expect(fixture.componentInstance.sent()).toBeTrue();
  });
});
