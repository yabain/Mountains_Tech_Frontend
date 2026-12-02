import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, withViewTransitions } from '@angular/router';
import { HTTP_INTERCEPTORS, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideHighcharts } from 'highcharts-angular';

import { routes } from './app.routes';
import { AuthInterceptor } from './core/auth/interceptors/auth.interceptor';
import { LoadingInterceptor } from './core/auth/interceptors/loading.interceptor';
import { ErrorInterceptor } from './core/auth/interceptors/error.interceptor';
import { provideClientHydration, withEventReplay, withHttpTransferCacheOptions } from '@angular/platform-browser';

/**
 * Configuration globale de l'application Angular.
 * Définit les providers utilisés dans toute l'app :
 * - ZoneChangeDetection avec coalescence pour réduire les cycles de détection
 * - Router avec View Transitions natives du navigateur
 * - Animations asynchrones (chargées à la demande)
 * - HttpClient avec intercepteurs (auth, loading, erreurs) enregistrés via DI
 * - Hydratation SSR avec replay des événements
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, withViewTransitions()),
    provideAnimationsAsync(),
    provideHighcharts({
      instance: () => import('highcharts/esm/highcharts').then((module) => module.default),
      modules: () => [import('highcharts/esm/modules/accessibility')],
      options: {
        chart: {
          backgroundColor: 'transparent',
          style: { fontFamily: 'Roboto, sans-serif' }
        },
        title: { text: '' },
        credits: { enabled: false },
        legend: { enabled: false },
        tooltip: {
          backgroundColor: '#ffffff',
          borderColor: '#d8e1e9',
          borderRadius: 6,
          shadow: false,
          style: { color: '#172838', fontSize: '12px' }
        }
      }
    }),
    provideHttpClient(
      withInterceptorsFromDi()
    ),
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
    { provide: HTTP_INTERCEPTORS, useClass: LoadingInterceptor, multi: true },
    { provide: HTTP_INTERCEPTORS, useClass: ErrorInterceptor, multi: true }, provideClientHydration(withEventReplay(), withHttpTransferCacheOptions({ includePostRequests: false }))
  ]
};
