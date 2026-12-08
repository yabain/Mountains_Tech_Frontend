# MountainsTech

Site public et espace d'administration de **Mountains Tech In Africa**, association à but non lucratif basée à Bangangté (Cameroun). L'application présente les membres, activités, événements, projets et hackathons, permet les inscriptions en ligne et fournit un back-office sécurisé.

## Stack

- Angular 19, TypeScript, RxJS
- SCSS + Bootstrap 5 + Bootstrap Icons (installés localement)
- SSR Angular (`@angular/ssr`) + prérendu des pages statiques
- PWA (manifest + service worker Angular)
- Tests Karma/Jasmine, ESLint (angular-eslint)
- API REST externe (Node/MongoDB côté backend)

## Démarrage

```bash
npm ci
npm start          # http://localhost:4200
```

L'API de développement est attendue sur `http://localhost:3000/api/v1` (voir `src/environments/environment.ts`).

## Commandes

```bash
npm start              # Serveur de développement
npm run build          # Build production + SSR
npm run build:staging  # Build staging
npm run test           # Tests unitaires (watch)
npm run test:ci        # Tests + couverture (ChromeHeadless)
npm run lint           # ESLint TS + templates Angular
npm run serve:ssr:MountainsTech  # Serveur SSR après build
```

## Environnements

| Environnement | Fichier | API |
| --- | --- | --- |
| Développement | `src/environments/environment.ts` | `http://localhost:3000/api/v1` |
| Staging | `src/environments/environment.staging.ts` | `https://staging.mt.yaba-in.com/api/v1` |
| Production | `src/environments/environment.production.ts` | `https://mt.yaba-in.com/api/v1` |

Chaque environnement expose aussi `siteUrl` (URL canonique/SEO), `monitoringUrl` (collecte d'erreurs), `mediaBaseUrl` (CDN médias) et `wsUrl` (WebSocket). Laisser vide désactive la fonctionnalité correspondante.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Contrats API attendus](docs/API-CONTRATS.md)
- [Sécurité et RGPD](docs/SECURITE-RGPD.md)
- [Déploiement et exploitation](docs/DEPLOIEMENT.md)
- [Guide utilisateur](docs/GUIDE-UTILISATEUR.md)
- [Guide administrateur](docs/GUIDE-ADMIN.md)
- [Recette / traçabilité](docs/RECETTE.md)
- [Dette technique et travaux backend](docs/DETTE-TECHNIQUE.md)

## Structure

```text
src/app/
  core/       services, modèles, auth, intercepteurs, SEO, i18n
  features/   pages publiques et modules d'administration
  layouts/    layouts public et admin
  shared/     composants réutilisables (header, footer, cookie banner…)
src/environments/
docs/
ngsw-config.json
```

## Licence

Projet propriétaire — voir [LICENSE](LICENSE). Tous droits réservés à Mountains Tech In Africa.
