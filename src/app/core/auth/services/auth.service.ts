import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, catchError, map, of, switchMap, tap, throwError } from 'rxjs';

import { API_ROUTES } from '../../constants/api-routes';
import { ApiService } from '../../http/api.service';

/**
 * Représente un utilisateur authentifié dans l'application.
 * Toutes les propriétés optionnelles peuvent être absentes selon la réponse du backend.
 */
export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string;
  avatar?: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  createdAt?: string;
  lastLoginAt?: string;
  location?: string;
}

/**
 * Service central d'authentification.
 * Gère la connexion, la déconnexion, la restauration de session et les permissions.
 * Le token JWT est stocké dans localStorage. L'utilisateur courant est exposé via currentUser$.
 */
@Injectable({
  providedIn: 'root'
})
export class AuthService {
  /** Flux réactif de l'utilisateur connecté. null = non connecté. */
  readonly currentUser$ = new BehaviorSubject<AuthUser | null>(null);

  constructor(private api: ApiService) {}

  /** Envoie les identifiants au backend, stocke le token et charge le profil. */
  login(email: string, password: string): Observable<AuthUser> {
    return this.api.post<unknown>(API_ROUTES.auth.login, { email, password }).pipe(
      tap((response) => {
        console.log('[AUTH] login response:', JSON.stringify(response));
        this.storeToken(this.extractToken(response));
      }),
      switchMap(() => this.loadProfile())
    );
  }

  /** Récupère le profil de l'utilisateur connecté depuis /auth/me et met à jour currentUser$. */
  loadProfile(): Observable<AuthUser> {
    return this.api.get<unknown>(API_ROUTES.auth.me).pipe(
      tap((response) => console.log('[AUTH] me response:', JSON.stringify(response))),
      map((response) => this.extractUser(response)),
      tap((user) => {
        this.currentUser$.next(user);
        localStorage.setItem('auth_user', JSON.stringify(user));
      })
    );
  }

  /**
   * Tente de restaurer la session depuis le token stocké.
   * Appelé par les guards à chaque navigation protégée.
   * Ne déconnecte que sur 401/403 — pas si le backend est indisponible.
   */
  restoreSession(): Observable<AuthUser | null> {
    if (!this.getToken()) {
      return of(null);
    }

    if (this.currentUser$.value) {
      return of(this.currentUser$.value);
    }

    return this.loadProfile().pipe(
      catchError((err) => {
        const status = err?.status ?? err?.statusCode;
        // Ne déconnecte que si c'est un rejet d'authentification (401/403), pas si le backend est down
        if (status === 401 || status === 403) {
          this.clearSession();
        }
        return of(null);
      })
    );
  }

  /** Supprime le token et l'utilisateur courant. Retourne true une fois terminé. */
  logout(): Observable<boolean> {
    return of(true).pipe(
      tap(() => {
        this.clearSession();
      })
    );
  }

  /** Retourne true si un token ET un utilisateur sont présents en mémoire. */
  isAuthenticated(): boolean {
    return Boolean(this.getToken() && this.currentUser$.value);
  }

  /** Met à jour partiellement l'utilisateur courant (ex: après modification du profil). */
  updateCurrentUser(updates: Partial<AuthUser>): void {
    const currentUser = this.currentUser$.value;
    if (!currentUser) return;

    const updatedUser = { ...currentUser, ...updates };
    this.currentUser$.next(updatedUser);
    localStorage.setItem('auth_user', JSON.stringify(updatedUser));
  }

  /** Retourne true si le rôle est admin ou super_admin. */
  isAdmin(): boolean {
    const role = this.currentUser$.value?.role.toLowerCase();
    return role === 'admin' || role === 'super_admin';
  }

  /** Retourne true si le rôle donne accès à l'espace d'administration. */
  hasDashboardAccess(): boolean {
    const role = this.currentUser$.value?.role.toUpperCase().replace(/-/g, '_');
    return ['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'COMMUNICATION'].includes(role ?? '');
  }

  /** Lit le token JWT depuis localStorage ou sessionStorage. */
  getToken(): string | null {
    return localStorage.getItem('access_token') ?? sessionStorage.getItem('access_token');
  }

  /** Supprime toutes les données de session (token + utilisateur). */
  clearSession(): void {
    localStorage.removeItem('access_token');
    localStorage.removeItem('auth_user');
    sessionStorage.removeItem('access_token');
    this.currentUser$.next(null);
  }

  /** Persiste le token JWT en localStorage. Lève une erreur si absent. */
  private storeToken(token: string | undefined): void {
    if (!token) {
      throw new Error('No token returned by the backend.');
    }
    localStorage.setItem('access_token', token);
  }

  /**
   * Extrait le token JWT de la réponse du backend.
   * Supporte plusieurs formats de réponse (data.accessToken, token, access_token…).
   */
  private extractToken(response: unknown): string | undefined {
    const root = this.asRecord(response);
    const data = this.asRecord(root?.['data']);
    return this.asString(data?.['accessToken'])
      ?? this.asString(data?.['access_token'])
      ?? this.asString(data?.['token'])
      ?? this.asString(root?.['accessToken'])
      ?? this.asString(root?.['access_token'])
      ?? this.asString(root?.['token']);
  }

  /**
   * Extrait et normalise l'objet utilisateur depuis la réponse du backend.
   * Lève une erreur si les champs obligatoires (id, email, role, name) sont absents.
   */
  private extractUser(response: unknown): AuthUser {
    const root = this.asRecord(response) ?? {};
    const data = this.asRecord(root['data']) ?? root;
    const user = this.asRecord(data['user']) ?? data;
    const id = this.asString(user['id']) ?? this.asString(user['_id']);
    const email = this.asString(user['email']);
    const rawRole = this.asString(user['role']) ?? '';
    const role = rawRole.replace(/-/g, '_');
    const name = this.asString(user['name'])
      ?? [this.asString(user['firstName']), this.asString(user['lastName'])].filter(Boolean).join(' ');

    if (!id || !email || !role || !name) {
      throw new Error('Incomplete user profile returned by the backend.');
    }

    return {
      id,
      email,
      name,
      role,
      avatar: this.asString(user['avatar']) ?? this.asString(user['avatarUrl']) ?? this.asString(user['profileImage']),
      firstName: this.asString(user['firstName']),
      lastName: this.asString(user['lastName']),
      phoneNumber: this.asString(user['phoneNumber']) ?? this.asString(user['phone']),
      createdAt: this.asString(user['createdAt']),
      lastLoginAt: this.asString(user['lastLoginAt']) ?? this.asString(user['lastLogin']) ?? this.asString(user['lastSeenAt']),
      location: this.asString(user['location'])
    };
  }

  /** Caste une valeur en objet si possible, sinon retourne null. */
  private asRecord(value: unknown): Record<string, unknown> | null {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
      ? value as Record<string, unknown>
      : null;
  }

  /** Retourne la valeur si c'est une chaîne non vide, sinon undefined. */
  private asString(value: unknown): string | undefined {
    return typeof value === 'string' && value.length > 0 ? value : undefined;
  }
}
