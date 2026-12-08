# Sécurité et RGPD

## 1. Authentification et gestion du JWT

### État actuel

- Access token JWT stocké dans `localStorage` (`access_token`), refresh token optionnel (`refresh_token`).
- Intercepteur HTTP ajoutant `Authorization: Bearer …`.
- Rafraîchissement silencieux sur 401, mutualisé, avec rejeu unique de la requête.
- Déconnexion locale best-effort côté serveur.

### Risque résiduel

Un JWT dans `localStorage` est lisible par tout script exécuté dans la page en cas de XSS. Les mesures actuelles réduisent le risque mais ne l'annulent pas :

- CSP en mode `Report-Only` (à durcir après validation).
- Pas de `innerHTML` non maîtrisé côté application (ngx-editor côté admin uniquement).
- En-têtes `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS.

### Migration recommandée (backend + frontend)

1. Émettre l'access token et le refresh token dans des cookies `HttpOnly`, `Secure`, `SameSite=Strict` (ou `Lax`).
2. Supprimer totalement les tokens de `localStorage`.
3. Ajouter une protection CSRF (double-submit cookie ou token synchronisé) sur les requêtes mutantes.
4. Adapter `AuthInterceptor` (`withCredentials`) et `ErrorInterceptor` (refresh par cookie).
5. Tester : login, refresh, logout, expiration, révocation, CSRF, XSS stocké.

Tant que cette migration n'est pas faite, **ne pas activer de SSR admin** et conserver des durées de vie de token courtes.

## 2. Mots de passe

- Connexion : formulaire réactif, validation e-mail, message d'erreur générique.
- Mot de passe oublié : réponse générique anti-énumération.
- Réinitialisation : token à usage unique, 8 caractères minimum, confirmation.
- Changement de mot de passe depuis le profil : ancien mot de passe requis.
- Politique backend recommandée : 12 caractères, blocage des mots de passe compromis (HaveIBeenPwned k-anonymity), limitation du nombre de tentatives, journalisation.

## 3. Cookies et consentement

- Bandeau cookies avec **Accepter** / **Refuser**, lien vers la politique de confidentialité.
- Choix persisté dans `localStorage` (`mt_cookie_consent`), révocable depuis la politique de confidentialité.
- Mesure d'audience **désactivée par défaut** : aucun identifiant, aucune requête `/tracking` avant acceptation.
- Aucun cookie publicitaire, réseau social ou tracking tiers.
- Stockage strictement nécessaire : session d'authentification, préférence de langue, consentement.

## 4. Données personnelles

| Traitement | Base légale | Durée recommandée |
| --- | --- | --- |
| Compte administrateur | Exécution du contrat / intérêt légitime | Durée du compte + 12 mois |
| Demandes de contact | Consentement | 13 mois |
| Candidatures membres | Consentement | 13 mois si non retenue |
| Inscriptions événements/hackathons | Exécution du contrat | Durée de l'événement + 13 mois |
| Newsletter | Consentement | Jusqu'au désabonnement + preuve 13 mois |
| Mesure d'audience | Consentement | 13 mois maximum, données pseudonymisées |
| Logs techniques/monitoring | Intérêt légitime (sécurité) | 90 jours |

Le backend doit permettre l'accès, la rectification, l'effacement, la limitation, l'opposition et la portabilité. Les demandes peuvent transiter par la page contact.

## 5. Monitoring et journaux

- `MonitoringService` envoie message, pile, URL, user-agent et contexte technique.
- **Ne jamais** journaliser : mot de passe, token, numéro de carte, contenu de formulaire sensible.
- Configurer la rétention côté collecteur (90 jours recommandé) et restreindre l'accès.
- En développement, les erreurs restent dans la console.

## 6. En-têtes HTTP

Ajoutés par `src/server.ts` :

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: SAMEORIGIN`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `Cross-Origin-Opener-Policy: same-origin`
- `Strict-Transport-Security` si HTTPS
- `Content-Security-Policy-Report-Only` (à convertir en mode bloquant après validation)

## 7. Checklist avant mise en production

- [ ] HTTPS obligatoire et redirection HTTP → HTTPS.
- [ ] Secrets backend hors dépôt, rotation régulière.
- [ ] CORS restreint au domaine du frontend.
- [ ] Rate limiting sur login, forgot-password, contact, newsletter.
- [ ] Validation serveur de toutes les entrées.
- [ ] Sauvegardes chiffrées et test de restauration.
- [ ] Journal d'audit des actions admin.
- [ ] Politique de confidentialité et mentions légales à jour.
- [ ] Procédure de réponse aux incidents (contact, délais, notification).
