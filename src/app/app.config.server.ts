import { mergeApplicationConfig, ApplicationConfig } from '@angular/core';
import { provideServerRendering } from '@angular/platform-server';
import { provideServerRoutesConfig, RenderMode, ServerRoute } from '@angular/ssr';
import { appConfig } from './app.config';

/**
 * Stratégie de rendu :
 * - Pages publiques : SSR (ou pré-rendu pour les pages statiques) pour le SEO et le temps d'affichage.
 * - Espace admin / authentification : CSR uniquement. Le JWT est stocké côté navigateur
 *   (localStorage) ; rendre l'admin côté serveur n'apporterait aucun bénéfice SEO et
 *   exposerait inutilement la logique d'administration. La migration vers des cookies
 *   HttpOnly est documentée comme prérequis si un SSR admin devient nécessaire.
 */
const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Server },
  { path: 'about', renderMode: RenderMode.Prerender },
  { path: 'mentions-legales', renderMode: RenderMode.Prerender },
  { path: 'politique-confidentialite', renderMode: RenderMode.Prerender },
  { path: 'membres', renderMode: RenderMode.Server },
  { path: 'membres/:slug', renderMode: RenderMode.Server },
  { path: 'activites', renderMode: RenderMode.Server },
  { path: 'activites/:slug', renderMode: RenderMode.Server },
  { path: 'evenements', renderMode: RenderMode.Server },
  { path: 'evenements/:slug', renderMode: RenderMode.Server },
  { path: 'projets', renderMode: RenderMode.Server },
  { path: 'projets/:slug', renderMode: RenderMode.Server },
  { path: 'hackathons', renderMode: RenderMode.Server },
  { path: 'hackathons/:slug', renderMode: RenderMode.Server },
  { path: 'partenaires', renderMode: RenderMode.Server },
  { path: 'contact', renderMode: RenderMode.Server },
  { path: 'newsletter', renderMode: RenderMode.Server },
  // Admin, login, formulaires d'inscription et 404 : rendu client.
  { path: '**', renderMode: RenderMode.Client }
];

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(),
    provideServerRoutesConfig(serverRoutes)
  ]
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
