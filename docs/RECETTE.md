# Recette et traçabilité

## Environnement de test

- Navigateur : Chrome Headless 158 (tests automatisés), vérification manuelle recommandée sur Chrome, Firefox et Safari.
- Date de dernière exécution : 08/12/2026.
- Commandes : `npm run lint`, `npm run test:ci`, `npm run build`.

## Résultats automatisés

| Contrôle | Résultat |
| --- | --- |
| ESLint TS + templates | ✅ Aucun problème |
| Tests unitaires | ✅ 52/52 |
| Couverture statements | 63,89 % (430/673) |
| Couverture branches | 48,41 % |
| Couverture fonctions | 48,45 % |
| Couverture lignes | 64,19 % |
| Build production + SSR | ✅ Réussi (avertissements de budget SCSS) |
| Audit dépendances de production | ⚠️ 16 vulnérabilités (1 low, 8 moderate, 7 high), corrections majeures Angular 19 requises |

La revendication initiale de 84 % de couverture n'est pas reproductible en l'état ; la couverture mesurée est de 63,89 % sur les statements. Les priorités de test restent `core/` (auth, consentement, erreurs, SEO, médias).

## Checklist fonctionnelle

### Public

- [ ] Accueil : hero, sections, animations, liens.
- [ ] À propos : contenu et équipe.
- [ ] Membres : liste, recherche, fiche détail.
- [ ] Activités : liste, détail, images.
- [ ] Événements : liste, détail, inscription complète.
- [ ] Projets : liste, détail.
- [ ] Hackathons : liste, détail, inscription d'équipe.
- [ ] Partenaires : liste ou état vide avec invitation à contacter.
- [ ] Contact : validation e-mail, consentement obligatoire, envoi.
- [ ] Newsletter : validation e-mail, limite 254 caractères, envoi.
- [ ] Pages légales : mentions, politique de confidentialité, bouton de réinitialisation du consentement.
- [ ] 404 : route inconnue affiche la page d'erreur.
- [ ] Header : navigation, menu mobile, sélecteur FR/EN, focus clavier.
- [ ] Footer : liens, réseaux sociaux, contraste.
- [ ] Cookie banner : accepter, refuser, persistance, révocation.
- [ ] PWA : manifest, installation, mode hors-ligne de l'app shell.

### Authentification

- [ ] Connexion valide.
- [ ] Connexion invalide : message générique.
- [ ] Mot de passe oublié : message générique anti-énumération.
- [ ] Réinitialisation : token valide, token expiré, mot de passe trop court, confirmation différente.
- [ ] Refresh silencieux sur 401.
- [ ] Échec du refresh : session vidée et redirection `/login?returnUrl=…`.
- [ ] Déconnexion.
- [ ] Protection des routes admin par rôle et permissions explicites.

### Administration

- [ ] Tableau de bord et graphiques.
- [ ] CRUD activités, événements, projets, hackathons.
- [ ] Membres et candidatures.
- [ ] Partenaires.
- [ ] Médias (upload, alt, réutilisation).
- [ ] Contacts et newsletter.
- [ ] Annonces et envoi d'e-mails.
- [ ] Utilisateurs et rôles.
- [ ] Journal d'audit.
- [ ] Paramètres et visibilité.
- [ ] Profil : nom, e-mail, photo, mot de passe.
- [ ] Permissions explicites : la navigation se limite aux droits reçus.

### SEO et performance

- [ ] Titre et description uniques par page.
- [ ] Open Graph et Twitter Card.
- [ ] URL canonique correcte.
- [ ] `noindex` sur login/admin.
- [ ] Contenu SSR présent dans la réponse HTML des pages publiques.
- [ ] Préchargement sélectif : pas de téléchargement de l'admin pour un visiteur.
- [ ] Images : `alt`, lazy loading, dimensions.
- [x] Contraste footer vérifié : texte atténué `#a8bac9` sur `#0b1d2c` = 8,59:1 (WCAG AAA).
- [x] Boutons icônes : audit automatique, aucun bouton sans `aria-label`.

### Sécurité

- [ ] En-têtes de sécurité présents (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, HSTS, CSP report-only).
- [ ] Aucun token dans les logs.
- [ ] Aucun tracking avant consentement.
- [ ] Formulaires protégés côté backend (validation, rate limiting).
- [ ] CORS restreint.

## Anomalies connues / limites

1. Le refresh token dépend d'un endpoint backend `/auth/refresh` à confirmer.
2. Les pages mot de passe oublié/réinitialisation/changement dépendent d'endpoints backend non encore livrés.
3. La mesure d'audience dépend de `POST /tracking` et du consentement.
4. Le WebSocket, le CDN, le monitoring et le staging nécessitent une infrastructure.
5. L'admin reste en CSR ; un SSR admin exige une migration des tokens vers des cookies `HttpOnly`.
6. Les budgets SCSS sont temporairement relevés (24 kB warning / 40 kB error) en attendant un refactor.
7. L'i18n couvre le header et le footer, pas encore les pages métier.
8. La couverture de tests est de 63,89 %, pas 84 %.
9. Les vulnérabilités npm restantes doivent être traitées (voir `docs/DETTE-TECHNIQUE.md`). `npm audit fix` a réduit les vulnérabilités de production de 19 à 16 ; les restantes exigent une montée de version majeure Angular.

## Scénarios de non-régression prioritaires

1. Connexion → navigation admin → déconnexion.
2. Expiration du token → refresh → requête rejouée.
3. Refus cookies → aucune requête `/tracking`.
4. Acceptation cookies → tracking après navigation.
5. Inscription événement → consentement obligatoire → confirmation.
6. Route inconnue → page 404.
7. Navigation mobile → menu accessible au clavier.
8. Build production → démarrage SSR → page publique rendue côté serveur.
