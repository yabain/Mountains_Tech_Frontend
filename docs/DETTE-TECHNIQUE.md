# Dette technique et travaux dépendants du backend/infrastructure

Ce document distingue ce qui est livré côté frontend de ce qui nécessite une action backend ou infrastructure.

## 1. Travaux backend requis

| Sujet | Attendu | Impact si absent |
| --- | --- | --- |
| Refresh token | `POST /auth/refresh` (corps ou cookie), rotation, révocation | Le refresh silencieux échoue et déconnecte l'utilisateur |
| Mot de passe oublié | `POST /auth/forgot-password`, envoi d'e-mail, token à usage unique | Les pages affichent une erreur propre mais la fonctionnalité est inutilisable |
| Réinitialisation | `POST /auth/reset-password` avec token valide 30 min | Idem |
| Changement de mot de passe | `POST /auth/change-password` avec vérification de l'ancien | Le formulaire profil renvoie une erreur |
| Permissions explicites | Champ `permissions: string[]` dans `/auth/me` et les réponses utilisateur | Le frontend retombe sur la matrice de rôle |
| Mise à jour e-mail | `PATCH /admin/users/:id` accepte `email` (ou endpoint profil dédié) | L'e-mail ne peut pas être modifié |
| Tracking | `POST /tracking` pseudonymisé, purge 13 mois | Mesure d'audience indisponible |
| WebSocket | Endpoint `wss://…`, authentification, format des messages | `RealtimeService` reste désactivé |
| CDN | Domaine et upload des médias `/uploads/**` | Les médias restent servis par l'application |

## 2. Migration sécurité recommandée

- Passer les JWT en cookies `HttpOnly` + `Secure` + `SameSite`.
- Ajouter une protection CSRF.
- Supprimer `localStorage` pour les tokens.
- Adapter `AuthInterceptor` et `ErrorInterceptor`.
- Tests de sécurité : XSS stocké, CSRF, fixation de session, révocation.

Cette migration est un **prérequis** à un éventuel SSR de l'administration.

## 3. Infrastructure

- **Staging** : environnement dédié, base anonymisée, accès restreint, déploiement automatique.
- **Monitoring** : endpoint de collecte (Sentry/GlitchTip/interne), alertes 5xx et disponibilité.
- **Sauvegardes** : MongoDB chiffré, rétention 30 jours, test de restauration.
- **CDN** : cache des médias, purge à la mise à jour, en-têtes de cache.
- **WAF / rate limiting** : login, forgot-password, contact, newsletter.
- **Sitemap / robots.txt** : génération côté backend ou statique.

## 4. Frontend — dette acceptée

| Sujet | Détail | Priorité |
| --- | --- | --- |
| Budgets SCSS | Relevés à 24 kB/40 kB ; `home.component.scss` (34,5 kB) et 3 écrans admin dépassent 24 kB | Moyenne |
| Bundle initial | ~855 kB (avertissement) ; analyser et scinder les dépendances lourdes (Highcharts, éditeur) | Haute |
| i18n | Header/footer traduits ; pages métier à migrer | Moyenne |
| Couverture tests | 63,89 % statements ; objectif 70 % sur `core/`, 84 % global à terme | Haute |
| `any` | Nombreux payloads API typés `any` ; règle ESLint désactivée | Moyenne |
| Accessibilité templates | Règles `click-events-have-key-events` et `interactive-supports-focus` désactivées (backdrops de modales) ; labels corrigés sur les formulaires | Moyenne |
| Modales | Backdrops cliquables à migrer vers des `<button>` ou gestion clavier complète | Moyenne |
| Images | `alt` présent partout ; optimiser formats/dimensions et `srcset` | Basse |
| PWA | Pas de page de mise à jour explicite ; le service worker s'active au rechargement | Basse |
| Tests E2E | Aucun test end-to-end (Playwright/Cypress) | Haute |
| Dépendances | 16 vulnérabilités de production restantes (7 high, 8 moderate, 1 low) ; corrections majeures Angular 19 → 21 requises | Haute |
| Dépendances inutilisées | Vérifier `@angular/localize`, Angular Material, etc. | Basse |

## 5. Contrats à figer

1. Forme exacte des réponses de login/refresh (`data` vs racine).
2. Nom du champ de réinitialisation (`password` vs `newPassword`).
3. Champ d'e-mail dans `PATCH /admin/users/:id`.
4. Format des messages WebSocket.
5. Politique de purge et de pseudonymisation du tracking.

## 6. Definition of Done pour lever la dette

- [ ] Endpoints backend livrés et documentés (OpenAPI/Swagger).
- [ ] Migration cookies `HttpOnly` + CSRF testée.
- [ ] Couverture ≥ 70 % sur `core/`, tests E2E des parcours critiques.
- [ ] Build sans avertissement de budget SCSS.
- [ ] Staging, monitoring et sauvegardes opérationnels.
- [ ] Audit npm sans vulnérabilité high/critical.
- [ ] Recette complète validée sur staging.
