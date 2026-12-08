import { isPlatformBrowser } from '@angular/common';
import { inject, Injectable, isDevMode, PLATFORM_ID } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ConsentService } from './consent.service';

/**
 * Mesure d'audience interne, conditionnée au consentement RGPD.
 * Aucun identifiant visiteur/session n'est créé et aucune requête n'est envoyée
 * tant que l'utilisateur n'a pas explicitement accepté le bandeau cookies.
 */
@Injectable({ providedIn: 'root' })
export class PageTrackingService {
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly consent = inject(ConsentService);
  private visitorId = '';
  private sessionId = '';

  constructor() {
    if (!isPlatformBrowser(this.platformId)) return;

    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => this.trackPage(event.urlAfterRedirects));

    if (this.router.navigated) {
      this.trackPage(this.router.url);
    }
  }

  private trackPage(url: string): void {
    if (!this.consent.hasAnalyticsConsent()) return;

    const page = url.split(/[?#]/, 1)[0] || '/';
    if (page === '/login' || page.startsWith('/dashboard')) return;

    this.ensureIds();

    void fetch(`${environment.apiUrl}/tracking`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        visitorId: this.visitorId,
        sessionId: this.sessionId,
        page,
        event: 'page_view'
      }),
      keepalive: true
    }).then((response) => {
      if (!response.ok && isDevMode()) {
        console.warn(`Page tracking request failed with status ${response.status}.`);
      }
    }).catch((error: unknown) => {
      if (isDevMode()) {
        console.warn('Page tracking request could not be sent.', error);
      }
    });
  }

  private ensureIds(): void {
    if (!this.visitorId) this.visitorId = this.readId('mountains-tracking-visitor');
    if (!this.sessionId) this.sessionId = this.readId('mountains-tracking-session');
  }

  private readId(key: string): string {
    try {
      const current = sessionStorage.getItem(key);
      if (current) return current;

      const id = this.newId();
      sessionStorage.setItem(key, id);
      return id;
    } catch (error: unknown) {
      if (isDevMode()) {
        console.warn('Page tracking session identifier could not be persisted.', error);
      }
      return this.newId();
    }
  }

  private newId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `mt-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }
}
