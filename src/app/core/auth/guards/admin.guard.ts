import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { Observable, catchError, map, of } from 'rxjs';
import { AuthService } from '../services/auth.service';

/**
 * Guard qui protège les routes réservées aux administrateurs.
 * Redirige vers / si l'utilisateur n'a pas accès au dashboard.
 */
@Injectable({ providedIn: 'root' })
export class AdminGuard implements CanActivate {
  constructor(private authService: AuthService, private router: Router) {}

  canActivate(): Observable<boolean | UrlTree> {
    return this.authService.restoreSession().pipe(
      map((user) => user && this.authService.hasDashboardAccess() ? true : this.router.createUrlTree(['/'])),
      catchError(() => of(this.router.createUrlTree(['/'])))
    );
  }
}
