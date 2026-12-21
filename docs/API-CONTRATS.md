# Contrats API attendus

Cette page décrit les endpoints consommés par le frontend et les réponses attendues. Les routes déjà présentes dans `src/app/core/constants/api-routes.ts` sont utilisées ; les contrats marqués **à implémenter** doivent être confirmés côté backend.

## Enveloppes de réponse

Le frontend tolère plusieurs formes :

```json
{ "data": { "...": "..." } }
{ "success": true, "data": { "...": "..." } }
{ "token": "..." }
{ "accessToken": "..." }
```

Pour l'authentification, les champs suivants sont reconnus : `accessToken`, `access_token`, `token`, `data.accessToken`, `data.access_token`, `data.token`. Le refresh token est reconnu via `refreshToken`, `refresh_token`, `data.refreshToken`, `data.refresh_token`.

## Authentification

### `POST /auth/login`

```json
{ "email": "user@example.com", "password": "secret" }
```

Réponse attendue :

```json
{
  "data": {
    "accessToken": "jwt",
    "refreshToken": "refresh-jwt",
    "user": { "id": "...", "email": "...", "name": "...", "role": "EDITOR" }
  }
}
```

### `GET /auth/me`

Retourne l'utilisateur courant. Champs optionnels reconnus : `permissions` (tableau de chaînes), `avatar`, `firstName`, `lastName`, `phoneNumber`, `location`, `lastLoginAt`.

### `POST /auth/refresh` — **à confirmer**

- Corps : `{ "refreshToken": "..." }` si un refresh token est stocké, sinon `{}`.
- Envoyé avec `withCredentials: true` (supporte aussi un cookie `HttpOnly`).
- Réponse : nouvel access token, éventuellement nouveau refresh token.
- En cas d'échec : `401`. Le frontend vide la session.

### `POST /auth/logout`

Best-effort, envoyé avec `withCredentials: true`, puis la session locale est vidée même si l'appel échoue.

### `POST /auth/forgot-password` — **à implémenter côté backend**

```json
{ "email": "user@example.com" }
```

Réponse générique `200/204`, que le compte existe ou non (anti-énumération). Envoi d'un e-mail contenant un lien vers :

```text
https://<site>/reinitialiser-mot-de-passe?token=<token>
```

### `POST /auth/reset-password` — **à implémenter côté backend**

```json
{ "token": "<token>", "password": "<nouveau mot de passe>" }
```

Le token doit être à usage unique et expirer (30 minutes recommandé). Le mot de passe doit respecter la politique serveur (8 caractères minimum côté frontend).

### `POST /auth/change-password` — **à implémenter côté backend**

```json
{ "currentPassword": "...", "newPassword": "..." }
```

Vérifie l'ancien mot de passe, applique la politique de robustesse, invalide les autres sessions si possible.

## Mesure d'audience

### `POST /tracking` — **consentement obligatoire**

Aucune requête n'est envoyée avant acceptation explicite du bandeau cookies. Aucun identifiant n'est créé avant acceptation.

```json
{
  "visitorId": "uuid",
  "sessionId": "uuid",
  "page": "/activites",
  "event": "page_view"
}
```

Recommandations backend : pseudonymiser les IP, ne pas stocker l'URL complète avec query string, purger les données brutes après 13 mois maximum.

## Temps réel

### `environment.wsUrl` — **à implémenter côté backend/infra**

- URL `wss://…`.
- Authentification recommandée : cookie de session ou premier message `{ "type": "auth", "token": "<jwt>" }`.
- Messages JSON libres, exposés par `RealtimeService.messages`.
- Reconnexion automatique côté client (backoff 1 s → 30 s).

## Médias

`resolveMediaUrl` préfixe les chemins `/uploads/**` et `/media/**` avec `environment.mediaBaseUrl` si un CDN est configuré. Les assets applicatifs (`/logoMountainsTech/**`, etc.) restent servis par l'application.

Les éléments illustrés peuvent fournir un champ optionnel `dominantColor` (chaîne hexadécimale, par exemple `#6f8fa8`) sur les réponses d'événements, membres, partenaires, projets, activités, hackathons et médias. Le frontend valide ce champ et l'utilise comme couleur de fond pendant le chargement de l'image, sans calcul côté navigateur. Ce champ n'est pas garanti par l'API actuelle ; en son absence ou si sa valeur est invalide, le fond bleu clair de marque `#e5f3fb` est utilisé.

## Contacts, newsletter, inscriptions

Les routes existantes (`/public/contact`, `/public/newsletter/subscriptions`, `/public/events/:id/registrations`, etc.) sont inchangées. Le frontend envoie désormais `consent: true` pour les formulaires contact et inscription, et valide l'e-mail côté client.
