# Architecture

## Vue d'ensemble

Application Angular 19 standalone, rendue côté serveur par Express via `@angular/ssr`. Le backend REST est externe et n'est pas inclus dans ce dépôt.

```text
Navigateur / crawler
        │
        ▼
Express (src/server.ts)
  ├── en-têtes de sécurité
  ├── fichiers statiques hashés (cache long)
  └── SSR Angular (pages publiques) / CSR (admin, auth, formulaires)
        │
        ▼
API REST (environments.apiUrl)
```

## Organisation du code

| Dossier | Rôle |
| --- | --- |
| `src/app/core` | Auth, intercepteurs HTTP, services transverses (SEO, consentement, monitoring, temps réel), modèles, utilitaires |
| `src/app/features` | Pages publiques et fonctionnalités d'administration, chargées en lazy |
| `src/app/layouts` | `PublicLayoutComponent` (header/footer/cookie banner) et `AdminLayoutComponent` |
| `src/app/shared` | Composants réutilisables (header, footer, alertes, cookie banner…) |
| `src/environments` | Configuration par environnement |
| `public` | Assets statiques, manifest PWA, icônes |
| `docs` | Documentation fonctionnelle, technique et d'exploitation |

## Rendu et SEO

- Pages publiques : **SSR** pour les listes et détails, **prérendu** pour `about`, mentions légales et politique de confidentialité.
- Admin, login, mot de passe oublié/réinitialisation, inscriptions : **CSR**.
- `SeoService` met à jour titre, description, Open Graph, Twitter Card, robots et URL canonique à chaque navigation.
- Les pages privées sont en `noindex, nofollow`.

### Pourquoi l'admin reste en CSR

Le JWT est stocké dans `localStorage`, inaccessible au serveur. Rendre l'admin côté serveur n'apporterait aucun bénéfice SEO et exposerait la logique d'administration. Un SSR admin nécessiterait d'abord une migration vers des cookies `HttpOnly` + protection CSRF (voir `docs/SECURITE-RGPD.md`).

## Authentification

1. `POST /auth/login` → access token (+ refresh token si fourni).
2. Stockage navigateur (`access_token`, `refresh_token`).
3. `AuthInterceptor` ajoute `Authorization: Bearer <token>`.
4. Sur 401, `ErrorInterceptor` appelle `POST /auth/refresh` **une seule fois**, mutualise les appels concurrents, rejoue la requête puis, en cas d'échec, vide la session et redirige vers `/login?returnUrl=…`.
5. `AuthGuard`, `AdminGuard` et `AdminPermissionGuard` protègent les routes.
6. Les permissions effectives viennent du backend (`user.permissions`) si fournies, sinon de la matrice `ROLE_PERMISSIONS`.

## État et services transverses

| Service | Responsabilité |
| --- | --- |
| `ConsentService` | Choix cookies persisté (`mt_cookie_consent`), réactif et synchronisé entre onglets |
| `PageTrackingService` | Mesure d'audience **uniquement après consentement** ; aucun identifiant créé avant |
| `MonitoringService` | Remontée d'erreurs vers `monitoringUrl` (best-effort, jamais bloquant) |
| `GlobalErrorHandler` | Capture les erreurs Angular non gérées |
| `SeoService` | Métadonnées SEO par route |
| `RealtimeService` | WebSocket optionnel avec reconnexion exponentielle |
| `SelectivePreloadingStrategy` | Précharge seulement les routes publiques marquées `data.preload` |

## PWA

- `public/manifest.webmanifest` : nom, icônes 192/512, thème.
- `ngsw-config.json` : app shell en prefetch, assets en lazy. Aucune donnée API n'est mise en cache (évite les réponses obsolètes).
- `provideServiceWorker` activé hors développement.

## i18n

`@ngx-translate/core` est configuré avec des dictionnaires FR/EN inline (`src/app/core/i18n/translations.ts`). Le header et le footer sont traduits, avec sélecteur de langue persistant (`mt_lang`). Les pages métier restent en français et seront migrées progressivement.

## Qualité

- ESLint TS + templates Angular (`eslint.config.js`).
- Tests Karma/Jasmine, couverture générée dans `coverage/`.
- CI GitHub Actions : lint, tests, build, audit.
