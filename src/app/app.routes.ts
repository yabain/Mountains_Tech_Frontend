import { Routes } from '@angular/router';
import { AuthGuard } from './core/auth/guards/auth.guard';
import { AdminGuard } from './core/auth/guards/admin.guard';
import { AdminPermissionGuard } from './core/auth/guards/admin-permission.guard';

import { PublicLayoutComponent } from './layouts/public-layout/public-layout.component';
import { AdminLayoutComponent } from './layouts/admin-layout/admin-layout.component';

/**
 * Définition de toutes les routes de l'application.
 *
 * Structure :
 * - Routes hors layout (inscription événement/hackathon, devenir-membre) : rendues sans header/footer
 * - Routes publiques : enveloppées dans PublicLayoutComponent (header + footer + animation)
 * - /login : page de connexion standalone
 * - /dashboard : espace admin protégé par AuthGuard + AdminGuard, chaque sous-route protégée par AdminPermissionGuard
 * - Toutes les routes utilisent le lazy loading (loadComponent) pour réduire le bundle initial
 * - Les anciennes URLs (anglais/anciens formats) sont redirigées vers les nouvelles
 */
export const routes: Routes = [
  { path: 'devenir-membre', loadComponent: () => import('./features/members/member-application/member-application.component').then((m) => m.MemberApplicationComponent) },
  { path: 'members/apply', redirectTo: 'devenir-membre' },
  { path: 'evenements/:slug/inscription', loadComponent: () => import('./features/events/event-registration/event-registration.component').then((m) => m.EventRegistrationComponent) },
  { path: 'evenements/:id/register', redirectTo: 'evenements/:slug/inscription' },
  { path: 'events/:id/register', redirectTo: 'evenements/:slug/inscription' },
  { path: 'hackathons/:slug/inscription', loadComponent: () => import('./features/hackathons/team-registration/team-registration.component').then((m) => m.TeamRegistrationComponent) },
  { path: 'hackathons/:id/register', redirectTo: 'hackathons/:slug/inscription' },
  {
    path: '',
    component: PublicLayoutComponent,
    children: [
      { path: '', loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent) },
      { path: 'about', loadComponent: () => import('./features/about/about.component').then((m) => m.AboutComponent) },
      { path: 'a-propos', redirectTo: 'about' },
      { path: 'membres', loadComponent: () => import('./features/members/member-list/member-list.component').then((m) => m.MemberListComponent) },
      { path: 'members', redirectTo: 'membres' },
      { path: 'membres/:slug', loadComponent: () => import('./features/members/member-detail/member-detail.component').then((m) => m.MemberDetailComponent) },
      { path: 'members/:id', redirectTo: 'membres/:slug' },
      { path: 'activites', data: { preload: true }, loadComponent: () => import('./features/activities/activity-list/activity-list.component').then((m) => m.ActivityListComponent) },
      { path: 'activities', redirectTo: 'activites' },
      { path: 'activites/:slug', loadComponent: () => import('./features/activities/activity-detail/activity-detail.component').then((m) => m.ActivityDetailComponent) },
      { path: 'activities/:id', redirectTo: 'activites/:slug' },
      { path: 'evenements', data: { preload: true }, loadComponent: () => import('./features/events/event-list/event-list.component').then((m) => m.EventListComponent) },
      { path: 'events', redirectTo: 'evenements' },
      { path: 'evenements/:slug', loadComponent: () => import('./features/events/event-detail/event-detail.component').then((m) => m.EventDetailComponent) },
      { path: 'events/:id', redirectTo: 'evenements/:slug' },
      { path: 'projets', data: { preload: true }, loadComponent: () => import('./features/projects/project-list/project-list.component').then((m) => m.ProjectListComponent) },
      { path: 'projects', redirectTo: 'projets' },
      { path: 'projets/:slug', loadComponent: () => import('./features/projects/project-detail/project-detail.component').then((m) => m.ProjectDetailComponent) },
      { path: 'projects/:id', redirectTo: 'projets/:slug' },
      { path: 'hackathons', data: { preload: true }, loadComponent: () => import('./features/hackathons/hackathon-list/hackathon-list.component').then((m) => m.HackathonListComponent) },
      { path: 'hackathons/:slug', loadComponent: () => import('./features/hackathons/hackathon-detail/hackathon-detail.component').then((m) => m.HackathonDetailComponent) },
      { path: 'hackathons/:id', redirectTo: 'hackathons/:slug' },
      { path: 'partenaires', loadComponent: () => import('./features/partners/partners.component').then((m) => m.PartnersComponent) },
      { path: 'partners', redirectTo: 'partenaires' },
      { path: 'contact', data: { preload: true }, loadComponent: () => import('./features/contact/contact.component').then((m) => m.ContactComponent) },
      { path: 'newsletter', loadComponent: () => import('./features/newsletter/newsletter-subscription/newsletter-subscription.component').then((m) => m.NewsletterSubscriptionComponent) },
      { path: 'mentions-legales', loadComponent: () => import('./features/legal/mentions-legales/mentions-legales.component').then((m) => m.MentionsLegalesComponent) },
      { path: 'politique-confidentialite', loadComponent: () => import('./features/legal/politique-confidentialite/politique-confidentialite.component').then((m) => m.PolitiqueConfidentialiteComponent) }
    ]
  },
  { path: 'login', loadComponent: () => import('./features/auth/login/login.component').then((m) => m.LoginComponent) },
  { path: 'mot-de-passe-oublie', loadComponent: () => import('./features/auth/forgot-password/forgot-password.component').then((m) => m.ForgotPasswordComponent) },
  { path: 'forgot-password', redirectTo: 'mot-de-passe-oublie' },
  { path: 'reinitialiser-mot-de-passe', loadComponent: () => import('./features/auth/reset-password/reset-password.component').then((m) => m.ResetPasswordComponent) },
  { path: 'reset-password', redirectTo: 'reinitialiser-mot-de-passe' },
  {
    path: 'dashboard',
    component: AdminLayoutComponent,
    canActivate: [AuthGuard, AdminGuard],
    children: [
      { path: '', data: { permission: 'dashboard' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/dashboard/admin-dashboard.component').then((m) => m.AdminDashboardComponent) },
      { path: 'profile', loadComponent: () => import('./features/admin/profile/admin-profile.component').then((m) => m.AdminProfileComponent) },
      { path: 'users/new', data: { permission: 'users' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/users/user-create/admin-user-create.component').then((m) => m.AdminUserCreateComponent) },
      { path: 'users/:id/edit', data: { permission: 'users' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/users/user-edit/admin-user-edit.component').then((m) => m.AdminUserEditComponent) },
      { path: 'users', data: { permission: 'users' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/users/admin-users.component').then((m) => m.AdminUsersComponent) },
      { path: 'audit-logs', data: { permission: 'audit-logs' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/audit-logs/admin-audit-logs.component').then((m) => m.AdminAuditLogsComponent) },
      { path: 'members/applications/new', data: { permission: 'members', resourceKey: 'memberApplications', listRoute: '/dashboard/members/applications' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/resource/admin-resource-editor.component').then((m) => m.AdminResourceEditorComponent) },
      { path: 'members/applications/:id/edit', data: { permission: 'members' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/members/member-application-editor/admin-member-application-editor.component').then((m) => m.AdminMemberApplicationEditorComponent) },
      { path: 'members/applications', data: { permission: 'members' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/members/admin-member-applications.component').then((m) => m.AdminMemberApplicationsComponent) },
      { path: 'members/:id', data: { permission: 'members' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/members/admin-member-detail.component').then((m) => m.AdminMemberDetailComponent) },
      { path: 'members', data: { permission: 'members' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/members/admin-members.component').then((m) => m.AdminMembersComponent) },
      { path: 'contacts', data: { permission: 'contacts' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/contacts/admin-contacts.component').then((m) => m.AdminContactsComponent) },
      { path: 'contacts/:id', data: { permission: 'contacts' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/contacts/contact-detail/admin-contact-detail.component').then((m) => m.AdminContactDetailComponent) },
      { path: 'events/new', data: { permission: 'events' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/events/event-editor/admin-event-editor.component').then((m) => m.AdminEventEditorComponent) },
      { path: 'events/:id/edit', data: { permission: 'events' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/events/event-editor/admin-event-editor.component').then((m) => m.AdminEventEditorComponent) },
      { path: 'events/:id/registrations', data: { permission: 'events', registrationType: 'event' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/registrations/admin-registration-list.component').then((m) => m.AdminRegistrationListComponent) },
      { path: 'events', data: { permission: 'events' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/events/admin-events.component').then((m) => m.AdminEventsComponent) },
      { path: 'activities/new', data: { permission: 'activities' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/activities/activity-editor/admin-activity-editor.component').then((m) => m.AdminActivityEditorComponent) },
      { path: 'activities/:id/edit', data: { permission: 'activities' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/activities/activity-editor/admin-activity-editor.component').then((m) => m.AdminActivityEditorComponent) },
      { path: 'activities', data: { permission: 'activities' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/activities/admin-activities.component').then((m) => m.AdminActivitiesComponent) },
      { path: 'projects/new', data: { permission: 'projects', resourceKey: 'projects', listRoute: '/dashboard/projects' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/resource/admin-resource-editor.component').then((m) => m.AdminResourceEditorComponent) },
      { path: 'projects/:id/edit', data: { permission: 'projects', resourceKey: 'projects', listRoute: '/dashboard/projects' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/resource/admin-resource-editor.component').then((m) => m.AdminResourceEditorComponent) },
      { path: 'projects', data: { permission: 'projects' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/projects/admin-projects.component').then((m) => m.AdminProjectsComponent) },
      { path: 'hackathons/new', data: { permission: 'hackathons', resourceKey: 'hackathons', listRoute: '/dashboard/hackathons' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/resource/admin-resource-editor.component').then((m) => m.AdminResourceEditorComponent) },
      { path: 'hackathons/:id/edit', data: { permission: 'hackathons', resourceKey: 'hackathons', listRoute: '/dashboard/hackathons' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/resource/admin-resource-editor.component').then((m) => m.AdminResourceEditorComponent) },
      { path: 'hackathons/:id/registrations', data: { permission: 'hackathons', registrationType: 'hackathon' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/registrations/admin-registration-list.component').then((m) => m.AdminRegistrationListComponent) },
      { path: 'hackathons', data: { permission: 'hackathons' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/hackathons/admin-hackathons.component').then((m) => m.AdminHackathonsComponent) },
      { path: 'partners/new', data: { permission: 'partners', resourceKey: 'partners', listRoute: '/dashboard/partners' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/resource/admin-resource-editor.component').then((m) => m.AdminResourceEditorComponent) },
      { path: 'partners/:id/edit', data: { permission: 'partners', resourceKey: 'partners', listRoute: '/dashboard/partners' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/resource/admin-resource-editor.component').then((m) => m.AdminResourceEditorComponent) },
      { path: 'partners', data: { permission: 'partners' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/partners/admin-partners.component').then((m) => m.AdminPartnersComponent) },
      { path: 'media', data: { permission: 'media' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/media/admin-media.component').then((m) => m.AdminMediaComponent) },
      { path: 'newsletter', data: { permission: 'newsletter' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/newsletter/admin-newsletter.component').then((m) => m.AdminNewsletterComponent) },
      { path: 'email-settings', data: { permission: 'newsletter' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/email-settings/admin-email-settings.component').then((m) => m.AdminEmailSettingsComponent) },
      { path: 'announcements/new', data: { permission: 'announcements' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/announcements/announcement-editor.component').then((m) => m.AnnouncementEditorComponent) },
      { path: 'announcements/:id/edit', data: { permission: 'announcements' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/announcements/announcement-editor.component').then((m) => m.AnnouncementEditorComponent) },
      { path: 'announcements', data: { permission: 'announcements' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/announcements/admin-announcements.component').then((m) => m.AdminAnnouncementsComponent) },
      { path: 'tracking', data: { permission: 'tracking' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/tracking/admin-tracking-module.component').then((m) => m.AdminTrackingModuleComponent) },
      { path: 'visibility', data: { permission: 'visibility' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/visibility/admin-visibility-state.component').then((m) => m.AdminVisibilityStateComponent) },
      { path: 'settings', data: { permission: 'settings' }, canActivate: [AdminPermissionGuard], loadComponent: () => import('./features/admin/settings/admin-settings.component').then((m) => m.AdminSettingsComponent) }
    ]
  },
  { path: 'admin/dashboard', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'admin', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: '**', loadComponent: () => import('./shared/components/error-page/error-page.component').then((m) => m.ErrorPageComponent) }
];
