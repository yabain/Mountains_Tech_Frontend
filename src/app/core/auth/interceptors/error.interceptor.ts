import { HttpErrorResponse, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Injectable, Injector, inject, PLATFORM_ID } from '@angular/core';
import { Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { Observable, catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { MonitoringService } from '../../services/monitoring.service';

/**
 * Intercepteur HTTP de gestion globale des erreurs.
 *
 * - 401 : tente un rafraîchissement silencieux du token puis rejoue la requête une fois.
 *   Si le refresh échoue, la session est vidée et l'utilisateur est redirigé vers /login.
 * - 0 / 5xx : remontée au monitoring, puis l'erreur est propagée au composant.
 * - Toutes les erreurs restent relancées pour permettre une gestion locale.
 */
@Injectable()
export class ErrorInterceptor implements HttpInterceptor {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly monitoring = inject(MonitoringService);

  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<any> {
    return next.handle(req).pipe(
      catchError((error: HttpErrorResponse) => {
        const isAuthRequest = req.url.includes('/auth/login')
          || req.url.includes('/auth/refresh')
          || req.url.includes('/auth/forgot-password')
          || req.url.includes('/auth/reset-password');

        if (isPlatformBrowser(this.platformId) && error.status === 401 && !isAuthRequest) {
          return this.refreshAndRetry(req, next, error);
        }

        if (error.status === 0 || error.status >= 500) {
          this.monitoring.captureException(error, {
            source: 'http-interceptor',
            url: req.url,
            status: error.status
          });
        }

        return throwError(() => error);
      })
    );
  }

  /** Rafraîchit le token puis rejoue la requête une seule fois. */
  private refreshAndRetry(
    req: HttpRequest<unknown>,
    next: HttpHandler,
    originalError: HttpErrorResponse
  ): Observable<unknown> {
    const auth = this.injector.get(AuthService);

    return auth.refreshAccessToken().pipe(
      switchMap((token) => {
        if (!token) return this.failAuth(originalError);

        const retryReq = req.clone({
          setHeaders: { Authorization: `Bearer ${token}` }
        });

        return next.handle(retryReq).pipe(
          catchError((retryError: HttpErrorResponse) => {
            if (retryError.status === 401) return this.failAuth(retryError);
            return throwError(() => retryError);
          })
        );
      }),
      catchError((refreshError) => this.failAuth(refreshError))
    );
  }

  /** Vide la session et redirige vers la page de connexion. */
  private failAuth(error: unknown): Observable<never> {
    this.injector.get(AuthService).clearSession();

    if (isPlatformBrowser(this.platformId) && !this.router.url.startsWith('/login')) {
      void this.router.navigate(['/login'], {
        queryParams: { returnUrl: this.router.url }
      });
    }

    return throwError(() => error);
  }
}
