# Guide administrateur

## Connexion

1. Aller sur `/login`.
2. Saisir l'e-mail et le mot de passe fournis par un super-administrateur.
3. En cas d'oubli, utiliser **Mot de passe oublié ?**.
4. Après connexion, le tableau de bord affiche les sections autorisées par les permissions du compte.

## Rôles et permissions

| Rôle | Accès principal |
| --- | --- |
| `SUPER_ADMIN` | Tout, y compris utilisateurs, journaux d'audit, tracking et visibilité |
| `ADMIN` | Gestion complète sauf audit/tracking/visibilité |
| `EDITOR` | Activités, événements, projets, hackathons, médias, paramètres |
| `COMMUNICATION` | Annonces, newsletter, médias, paramètres |

Le backend peut fournir une liste `permissions` explicite par utilisateur ; elle remplace alors la matrice de rôle. Les entrées de navigation sont filtrées automatiquement.

## Tableau de bord

- Indicateurs et graphiques (période 24 h, 7 j, 30 j, 12 mois).
- Météo/localisation du tableau de bord.
- Accès rapide aux sections selon permissions.

## Contenus

### Activités / actualités

Créer, modifier, publier ou dépublier une actualité. Ajouter une image de couverture (URL ou upload) et un contenu riche. Vérifier le titre et le résumé avant publication.

### Événements

Gérer dates, lieu, capacité, image et description. Suivre les inscriptions et exporter si disponible. Un événement publié apparaît dans l'agenda public.

### Projets et hackathons

Renseigner titre, description, technologies, liens et visuels. Pour un hackathon, suivre les équipes et leurs idées de projet.

### Membres et candidatures

- **Membres** : annuaire public et fiches.
- **Demandes d'adhésion** : examiner, accepter ou refuser. Vérifier la complétude des informations de l'entreprise.

### Partenaires

Ajouter logo, nom, description et site web. Si la liste publique est vide, un message invite les visiteurs à contacter l'association.

### Médias

Téléverser des images (5 Mo maximum, converties en WebP). Réutiliser les médias existants pour éviter les doublons. Renseigner un texte alternatif pertinent.

### Contacts et newsletter

Consulter les messages et les abonnés. Respecter les demandes de désabonnement et les délais de conservation RGPD.

### Annonces et e-mails

Rédiger le contenu HTML, choisir les destinataires, prévisualiser puis envoyer. Les variables disponibles sont affichées dans l'éditeur.

### Utilisateurs

Créer/modifier un compte, changer le rôle. Les permissions explicites peuvent restreindre ou étendre les droits du rôle.

### Paramètres et visibilité

Configurer les informations du site, les réseaux sociaux et la visibilité des sections publiques.

## Profil

Depuis **Profil** :

- Modifier prénom, nom et adresse e-mail.
- Changer la photo de profil (convertie en WebP).
- Modifier le mot de passe (ancien mot de passe requis).

## Bonnes pratiques

- Se déconnecter sur les postes partagés.
- Ne pas partager les comptes ; créer un compte par personne.
- Vérifier les contenus avant publication.
- Signaler toute anomalie de droits à un super-administrateur.
- Ne jamais désactiver le bandeau cookies ou le consentement analytics.
