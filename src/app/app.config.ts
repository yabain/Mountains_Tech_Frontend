import { ApplicationConfig, ErrorHandler, inject, isDevMode, provideAppInitializer, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, withPreloading, withViewTransitions } from '@angular/router';
import { HTTP_INTERCEPTORS, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideServiceWorker } from '@angular/service-worker';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { provideHighcharts } from 'highcharts-angular';
import { PrimeNG, providePrimeNG } from 'primeng/config';

import { routes } from './app.routes';
import { AuthInterceptor } from './core/auth/interceptors/auth.interceptor';
import { LoadingInterceptor } from './core/auth/interceptors/loading.interceptor';
import { ErrorInterceptor } from './core/auth/interceptors/error.interceptor';
import { GlobalErrorHandler } from './core/errors/global-error-handler';
import { SelectivePreloadingStrategy } from './core/router/selective-preloading.strategy';
import { EN_TRANSLATIONS, FR_TRANSLATIONS } from './core/i18n/translations';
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
    provideRouter(routes, withViewTransitions(), withPreloading(SelectivePreloadingStrategy)),
    provideTranslateService({ fallbackLang: 'fr' }),
    provideAppInitializer(() => {
      const translate = inject(TranslateService);
      translate.setTranslation('fr', FR_TRANSLATIONS);
      translate.setTranslation('en', EN_TRANSLATIONS);
      const stored = typeof localStorage !== 'undefined' ? localStorage.getItem('mt_lang') : null;
      translate.use(stored === 'en' ? 'en' : 'fr');
    }),
    provideAnimationsAsync(),
    providePrimeNG(),
    provideAppInitializer(async () => {
      const primeNG = inject(PrimeNG);
      const [{ default: Aura }, { definePreset }] = await Promise.all([
        import('@primeuix/themes/aura'),
        import('@primeuix/themes')
      ]);
      const MountainsPrimePreset = definePreset(Aura, {
        semantic: {
          primary: {
            50: '#eaf4fb',
            100: '#cfe5f4',
            200: '#a7cfea',
            300: '#78b5dc',
            400: '#4898c9',
            500: '#2378ac',
            600: '#005b91',
            700: '#00447e',
            800: '#00345f',
            900: '#002544',
            950: '#00172c'
          }
        }
      });
      primeNG.setConfig({
        theme: {
          preset: MountainsPrimePreset,
          options: { darkModeSelector: '.dark' }
        },
        translation: {
          dayNames: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],
          dayNamesShort: ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'],
          dayNamesMin: ['Di', 'Lu', 'Ma', 'Me', 'Je', 'Ve', 'Sa'],
          monthNames: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
          monthNamesShort: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'],
          dateFormat: 'dd/mm/yy',
          firstDayOfWeek: 1,
          today: "Aujourd'hui",
          clear: 'Effacer',
          weekHeader: 'Sem.',
          prevMonth: 'Mois précédent',
          nextMonth: 'Mois suivant',
          prevYear: 'Année précédente',
          nextYear: 'Année suivante',
          prevHour: 'Heure précédente',
          nextHour: 'Heure suivante',
          prevMinute: 'Minute précédente',
          nextMinute: 'Minute suivante',
          aria: {
            close: 'Fermer',
            previous: 'Précédent',
            next: 'Suivant',
            navigation: 'Navigation du calendrier'
          }
        }
      });
    }),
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
    { provide: HTTP_INTERCEPTORS, useClass: ErrorInterceptor, multi: true },
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000'
    }),
    provideClientHydration(withEventReplay(), withHttpTransferCacheOptions({ includePostRequests: false }))
  ]
};
