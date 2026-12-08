import { Injectable, isDevMode, signal } from '@angular/core';

export type ConsentValue = 'accepted' | 'refused' | null;

/**
 * Gère le consentement de l'utilisateur pour la mesure d'audience (RGPD/ePrivacy).
 *
 * Le choix est persisté dans localStorage. Tant que le consentement n'est pas
 * explicitement accordé, aucun identifiant de visiteur n'est créé et aucune
 * requête de tracking n'est envoyée.
 */
@Injectable({ providedIn: 'root' })
export class ConsentService {
  static readonly STORAGE_KEY = 'mt_cookie_consent';

  readonly consent = signal<ConsentValue>(this.readConsent());

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (event) => {
        if (event.key === ConsentService.STORAGE_KEY) {
          this.consent.set(this.normalize(event.newValue));
        }
      });
    }
  }

  /** true uniquement si l'utilisateur a explicitement accepté la mesure d'audience. */
  hasAnalyticsConsent(): boolean {
    return this.consent() === 'accepted';
  }

  /** true si l'utilisateur n'a pas encore fait de choix. */
  needsChoice(): boolean {
    return this.consent() === null;
  }

  accept(): void {
    this.write('accepted');
  }

  refuse(): void {
    this.write('refused');
  }

  /** Réinitialise le choix (utile pour rouvrir le bandeau). */
  reset(): void {
    try {
      localStorage.removeItem(ConsentService.STORAGE_KEY);
    } catch {
      // localStorage indisponible (navigation privée stricte) : on garde l'état mémoire.
    }
    this.consent.set(null);
  }

  private write(value: Exclude<ConsentValue, null>): void {
    try {
      localStorage.setItem(ConsentService.STORAGE_KEY, value);
    } catch {
      // Le site reste fonctionnel, le choix n'est simplement pas persisté.
      if (isDevMode()) {
        console.warn('Le consentement cookies n’a pas pu être persisté.');
      }
    }
    this.consent.set(value);
  }

  private readConsent(): ConsentValue {
    try {
      return this.normalize(localStorage.getItem(ConsentService.STORAGE_KEY));
    } catch {
      return null;
    }
  }

  private normalize(value: string | null): ConsentValue {
    return value === 'accepted' || value === 'refused' ? value : null;
  }
}
