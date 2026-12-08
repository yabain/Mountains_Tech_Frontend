# Déploiement et exploitation

## Prérequis

- Node.js 20 (ou version compatible Angular 19)
- npm
- Un backend API accessible
- Un reverse proxy HTTPS (Nginx, Caddy, Render, Fly.io…)

## Variables et configuration

Les URLs sont dans `src/environments/*.ts`. Variables runtime du serveur SSR :

| Variable | Rôle | Défaut |
| --- | --- | --- |
| `PORT` | Port d'écoute Express | `4000` |
| `SSR_ALLOWED_HOSTS` | Liste d'hôtes autorisés (séparés par virgule) | `localhost,127.0.0.1` |
| `NODE_ENV` | Environnement Node | — |

`monitoringUrl`, `mediaBaseUrl` et `wsUrl` doivent être renseignés dans le fichier d'environnement avant build. Une valeur vide désactive la fonctionnalité.

## Build

```bash
npm ci
npm run build          # production
npm run build:staging  # staging
```

Sortie : `dist/mountains-tech/browser` et `dist/mountains-tech/server`.

## Lancement SSR

```bash
PORT=4000 SSR_ALLOWED_HOSTS=mt.yaba-in.com node dist/mountains-tech/server/server.mjs
```

## Docker

```bash
docker build -t mountainstech-frontend .
docker run -p 4000:4000 -e SSR_ALLOWED_HOSTS=mt.yaba-in.com mountainstech-frontend
```

Le `Dockerfile` effectue un build multi-étapes et exécute le serveur avec l'utilisateur `node`.

## Exemple Nginx

```nginx
server {
  listen 443 ssl http2;
  server_name mt.yaba-in.com;

  ssl_certificate     /etc/letsencrypt/live/mt.yaba-in.com/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/mt.yaba-in.com/privkey.pem;

  location / {
    proxy_pass http://127.0.0.1:4000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  }
}
```

Le serveur Express définit `trust proxy`, ce qui permet la détection HTTPS et l'en-tête HSTS derrière Nginx.

## Cache

- Assets hashés : `Cache-Control: max-age=1y, immutable` (via `express.static`).
- `index.html` et réponses SSR : `no-cache` pour éviter de servir un shell obsolète.
- Service worker : mise à jour au prochain chargement ; prévoir un bouton « Recharger » si nécessaire.

## Staging

1. Créer l'environnement `staging` avec un backend dédié et une base de données anonymisée.
2. Renseigner `environment.staging.ts` (API, `siteUrl`, monitoring, CDN, WS).
3. Déployer `npm run build:staging` sur une URL protégée par authentification basique si nécessaire.
4. Exécuter la checklist de recette (`docs/RECETTE.md`) avant toute mise en production.

## Monitoring et sauvegardes

- Renseigner `monitoringUrl` (Sentry, GlitchTip ou collecteur interne).
- Surveiller : disponibilité, taux d'erreur 5xx, latence SSR, échecs de refresh, taille du bundle.
- Sauvegardes MongoDB chiffrées quotidiennes, rétention 30 jours, test de restauration mensuel.
- Journaliser les déploiements (version, commit, date, auteur).

## Rollback

1. Redéployer l'image/le build précédent.
2. Vérifier `/`, `/login`, une page dynamique (`/evenements/:slug`) et l'admin.
3. En cas de problème de service worker, publier un `ngsw.json` avec un nouveau hash ou demander un vidage du cache.

## Après déploiement

- [ ] `https://<site>/` répond 200 et le contenu SSR est présent.
- [ ] `/sitemap.xml` et `/robots.txt` (à ajouter si absents) sont cohérents.
- [ ] Connexion, refresh, déconnexion fonctionnent.
- [ ] Les formulaires contact/newsletter/inscription répondent.
- [ ] Le bandeau cookies s'affiche et bloque le tracking avant acceptation.
- [ ] Les en-têtes de sécurité sont présents.
- [ ] Le service worker s'enregistre et la PWA est installable.
