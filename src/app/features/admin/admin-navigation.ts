/**
 * Définit les rôles, permissions et éléments de navigation de l'espace admin.
 *
 * - AdminRole : les 4 rôles possibles (SUPER_ADMIN, ADMIN, EDITOR, COMMUNICATION)
 * - AdminPermission : clés de permission associées à chaque section du dashboard
 * - ROLE_PERMISSIONS : matrice rôle → liste de permissions autorisées
 * - ADMIN_NAV_ITEMS : liste des entrées de navigation avec icône, route et groupe
 * - permissionsForUser : retourne les permissions d'un utilisateur selon son rôle
 * - navigationForUser : filtre les items de nav accessibles à un utilisateur
 */
import { AuthUser } from '../../core/auth/services/auth.service';

export type AdminRole = 'SUPER_ADMIN' | 'ADMIN' | 'EDITOR' | 'COMMUNICATION';
export type AdminPermission =
  | 'dashboard'
  | 'users'
  | 'audit-logs'
  | 'member-applications'
  | 'settings'
  | 'media'
  | 'contacts'
  | 'members'
  | 'projects'
  | 'activities'
  | 'events'
  | 'hackathons'
  | 'partners'
  | 'newsletter'
  | 'announcements'
  | 'tracking'
  | 'visibility';

export interface AdminNavItem {
  permission: AdminPermission;
  label: string;
  route: string;
  icon: string;
  group: 'principal' | 'contenu' | 'communication' | 'système';
}

export const ROLE_PERMISSIONS: Record<AdminRole, readonly AdminPermission[]> = {
  // SUPER_ADMIN a accès à tout
  SUPER_ADMIN: ['dashboard', 'users', 'audit-logs', 'member-applications', 'settings', 'media', 'members', 'contacts', 'events', 'activities', 'projects', 'hackathons', 'partners', 'newsletter', 'announcements', 'tracking', 'visibility'],
  // ADMIN : tout sauf audit-logs et tracking/visibility
  ADMIN: ['dashboard', 'users', 'member-applications', 'settings', 'media', 'members', 'contacts', 'events', 'activities', 'projects', 'hackathons', 'partners', 'newsletter', 'announcements'],
  // EDITOR : gestion du contenu uniquement
  EDITOR: ['activities', 'events', 'projects', 'hackathons', 'media', 'settings'],
  // COMMUNICATION : accès aux outils de communication autorisés par l'API
  COMMUNICATION: ['announcements', 'newsletter', 'media', 'settings']
};

export const ADMIN_NAV_ITEMS: readonly AdminNavItem[] = [
  { permission: 'dashboard', label: 'Tableau de bord', route: '/dashboard', icon: 'bi-grid-1x2-fill', group: 'principal' },
  { permission: 'tracking', label: 'Tracking', route: '/dashboard/tracking', icon: 'bi-crosshair', group: 'principal' },
  { permission: 'member-applications', label: 'Demandes d’adhésion', route: '/dashboard/members/applications', icon: 'bi-person-vcard-fill', group: 'principal' },
  { permission: 'members', label: 'Membres', route: '/dashboard/members', icon: 'bi-person-badge-fill', group: 'contenu' },
  { permission: 'events', label: 'Événements', route: '/dashboard/events', icon: 'bi-calendar-event-fill', group: 'contenu' },
  { permission: 'activities', label: 'Actualités', route: '/dashboard/activities', icon: 'bi-newspaper', group: 'contenu' },
  { permission: 'projects', label: 'Projets', route: '/dashboard/projects', icon: 'bi-kanban-fill', group: 'contenu' },
  { permission: 'hackathons', label: 'Hackathons', route: '/dashboard/hackathons', icon: 'bi-trophy-fill', group: 'contenu' },
  { permission: 'contacts', label: 'Contacts', route: '/dashboard/contacts', icon: 'bi-person-lines-fill', group: 'communication' },
  { permission: 'newsletter', label: 'E-mails', route: '/dashboard/email-settings', icon: 'bi-envelope-at-fill', group: 'communication' },
  { permission: 'newsletter', label: 'Prospect', route: '/dashboard/newsletter', icon: 'bi-clipboard', group: 'communication' },
  { permission: 'partners', label: 'Partenaires', route: '/dashboard/partners', icon: 'bi-building-fill', group: 'communication' },
  { permission: 'announcements', label: 'Annonces', route: '/dashboard/announcements', icon: 'bi-megaphone-fill', group: 'communication' },
  { permission: 'users', label: 'Utilisateurs', route: '/dashboard/users', icon: 'bi-people-fill', group: 'système' },
  { permission: 'audit-logs', label: 'Journaux d’audit', route: '/dashboard/audit-logs', icon: 'bi-journal-text', group: 'système' },
  { permission: 'media', label: 'Médias', route: '/dashboard/media', icon: 'bi-images', group: 'système' },
  { permission: 'settings', label: 'Paramètres', route: '/dashboard/settings', icon: 'bi-sliders', group: 'système' },
  { permission: 'visibility', label: 'Visibilité du site', route: '/dashboard/visibility', icon: 'bi-eye-fill', group: 'système' }
];

/** Normalise un rôle en majuscules et vérifie qu'il est valide. Retourne null si inconnu. */
export function normalizeRole(role: string): AdminRole | null {
  const normalized = role.toUpperCase() as AdminRole;
  return normalized in ROLE_PERMISSIONS ? normalized : null;
}

/** Liste de toutes les permissions connues. */
const ALL_PERMISSIONS = new Set<AdminPermission>(
  Object.values(ROLE_PERMISSIONS).flat() as AdminPermission[]
);

/** Vérifie qu'une chaîne est une permission admin connue. */
export function isAdminPermission(value: string): value is AdminPermission {
  return ALL_PERMISSIONS.has(value as AdminPermission);
}

/** Retourne la liste des permissions d'un utilisateur.
 *  Les permissions explicites du backend priment sur la matrice de rôle. */
export function permissionsForUser(user: AuthUser | null): readonly AdminPermission[] {
  if (user && Array.isArray(user.permissions)) {
    return user.permissions.filter(isAdminPermission);
  }
  const role = user ? normalizeRole(user.role) : null;
  return role ? ROLE_PERMISSIONS[role] : [];
}

/** Retourne les items de navigation accessibles à un utilisateur. */
export function navigationForUser(user: AuthUser | null): readonly AdminNavItem[] {
  const permissions = permissionsForUser(user);
  return ADMIN_NAV_ITEMS.filter((item) => permissions.includes(item.permission));
}
