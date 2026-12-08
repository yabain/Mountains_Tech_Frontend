import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { provideRouter, Router } from '@angular/router';
import { AuthService, AuthUser } from '../../../core/auth/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  const user: AuthUser = {
    id: 'user-1',
    email: 'admin@example.com',
    name: 'Test Admin',
    role: 'ADMIN'
  };

  let authService: jasmine.SpyObj<AuthService>;
  let notificationService: jasmine.SpyObj<NotificationService>;
  let router: Router;

  beforeEach(async () => {
    authService = jasmine.createSpyObj<AuthService>('AuthService', ['login', 'hasDashboardAccess']);
    authService.login.and.returnValue(of(user));
    authService.hasDashboardAccess.and.returnValue(true);

    notificationService = jasmine.createSpyObj<NotificationService>('NotificationService', ['success', 'error']);

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: NotificationService, useValue: notificationService },
        provideRouter([])
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    spyOn(router, 'navigateByUrl').and.returnValue(Promise.resolve(true));
  });

  it('shows one welcome notification after a successful login', () => {
    const fixture = TestBed.createComponent(LoginComponent);
    const component = fixture.componentInstance;
    component.loginForm.setValue({ email: user.email, password: 'password123' });

    component.onSubmit();
    component.onSubmit();

    expect(authService.login).toHaveBeenCalledOnceWith(user.email, 'password123');
    expect(notificationService.success).toHaveBeenCalledOnceWith(
      'Vous êtes connecté à Mountains Tech.',
      `Bienvenue, ${user.name} !`
    );
    expect(router.navigateByUrl).toHaveBeenCalledOnceWith('/dashboard');
  });
});
