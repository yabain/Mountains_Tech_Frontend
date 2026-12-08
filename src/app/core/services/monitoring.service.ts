import { Injectable, isDevMode } from '@angular/core';
import { environment } from '../../../environments/environment';

export interface MonitoringContext {
  source?: string;
  url?: string;
  status?: number;
  [key: string]: unknown;
}

/**
 * Point d'entrée unique pour la remontée d'erreurs.
 *
 * - En développement : log console lisible.
 * - En production : envoi best-effort vers `environment.monitoringUrl`
 *   (endpoint compatible Sentry/GlitchTip ou collecteur interne).
 *
 * Aucune erreur de monitoring ne doit jamais casser l'application.
 */
@Injectable({ providedIn: 'root' })
export class MonitoringService {
  captureException(error: unknown, context: MonitoringContext = {}): void {
    const normalized = this.normalize(error);

    if (isDevMode()) {
      console.error('[Monitoring]', normalized.message, context, error);
    }

    const endpoint = environment.monitoringUrl;
    if (!endpoint || typeof fetch !== 'function') return;

    const payload = {
      level: 'error',
      message: normalized.message,
      stack: normalized.stack,
      timestamp: new Date().toISOString(),
      url: typeof window !== 'undefined' ? window.location.href : undefined,
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
      context
    };

    void fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true
    }).catch(() => {
      // Le monitoring ne doit jamais provoquer d'erreur applicative.
    });
  }

  captureMessage(message: string, context: MonitoringContext = {}): void {
    this.captureException(new Error(message), context);
  }

  private normalize(error: unknown): { message: string; stack?: string } {
    if (error instanceof Error) {
      return { message: error.message, stack: error.stack };
    }
    if (typeof error === 'string') {
      return { message: error };
    }
    try {
      return { message: JSON.stringify(error) };
    } catch {
      return { message: 'Unknown error' };
    }
  }
}
