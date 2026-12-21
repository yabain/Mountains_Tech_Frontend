import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/http/api.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RESOURCE_CONFIG, AdminResourceConfig } from '../resource/admin-resource.config';
import { AdminResourceBase } from '../resource/admin-resource.base';
import { API_ROUTES } from '../../../core/constants/api-routes';
import { AuthService } from '../../../core/auth/services/auth.service';
import { apiErrorMessage } from '../../../core/utils/api-error';
import { ContentSkeletonComponent } from '../../../shared/components/content-skeleton/content-skeleton.component';

const config: AdminResourceConfig = {
  title: "Journaux d'audit",
  icon: 'bi-journal-text',
  endpoint: API_ROUTES.admin.auditLogs,
  shape: 'items',
  columns: [
    { key: 'createdAt', label: 'Date et heure', type: 'datetime' },
    { key: 'category', label: 'Catégorie' },
    { key: 'action', label: 'Action' },
    { key: 'userId', label: 'E-mail de l’acteur' },
    { key: 'method', label: 'Méthode' },
    { key: 'resource', label: 'Ressource' },
    { key: 'statusCode', label: 'Statut requête' }
  ],
  fields: []
};

@Component({
  selector: 'app-admin-audit-logs',
  standalone: true,
  imports: [CommonModule, FormsModule, ContentSkeletonComponent],
  templateUrl: './admin-audit-logs.component.html',
  styleUrl: './admin-audit-logs.component.scss',
  providers: [{ provide: RESOURCE_CONFIG, useValue: config }],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminAuditLogsComponent extends AdminResourceBase {
  private readonly userApi = inject(ApiService);
  private readonly auth = inject(AuthService);
  readonly userEmails = signal<Record<string, string>>({});

  constructor() {
    super();
    this.auth.currentUser$.pipe(takeUntilDestroyed()).subscribe((user) => {
      if (user?.id && user.email) {
        this.userEmails.update((emails) => ({ ...emails, [user.id]: user.email }));
      }
    });
    this.loadUsers();
  }

  private loadUsers(): void {
    this.userApi.get(API_ROUTES.admin.users, { page: 1, limit: 100 }).pipe(takeUntilDestroyed()).subscribe({
      next: (response: unknown) => {
        const users = this.userItems(response);
        const emails: Record<string, string> = {};
        for (const user of users) {
          const id = user['id'] ?? user['_id'] ?? user['userId'];
          const email = user['email'];
          if (id !== null && id !== undefined && typeof email === 'string' && email.trim()) {
            emails[String(id)] = email.trim();
          }
        }
        this.userEmails.update((current) => ({ ...current, ...emails }));
      },
      error: (error: unknown) => this.notification.error(
        apiErrorMessage(error, 'Impossible de résoudre les e-mails des autres acteurs.')
      )
    });
  }

  actorEmail(actor: unknown, directEmail?: unknown): string {
    if (typeof directEmail === 'string' && directEmail.includes('@')) {
      return directEmail;
    }

    if (typeof actor === 'object' && actor !== null) {
      const actorRecord = actor as Record<string, unknown>;
      const email = actorRecord['email'];
      if (typeof email === 'string' && email.includes('@')) {
        return email;
      }
      actor = actorRecord['id'] ?? actorRecord['_id'] ?? actorRecord['userId'];
    }

    if (typeof actor !== 'string' && typeof actor !== 'number') {
      return 'E-mail indisponible';
    }
    const key = String(actor);
    if (!key || key === 'null' || key === 'undefined') {
      return 'E-mail indisponible';
    }
    if (key.includes('@')) {
      return key;
    }
    return this.userEmails()[key] ?? 'E-mail indisponible';
  }

  requestStatus(row: Record<string, unknown>): string {
    const metadata = row['metadata'];
    const metadataRecord = typeof metadata === 'object' && metadata !== null
      ? metadata as Record<string, unknown>
      : {};
    const code = row['statusCode']
      ?? row['responseStatus']
      ?? row['status']
      ?? metadataRecord['statusCode']
      ?? metadataRecord['responseStatus']
      ?? metadataRecord['status'];
    return code === null || code === undefined || code === '' ? '—' : String(code);
  }

  requestStatusClass(row: Record<string, unknown>): string {
    const code = Number(this.requestStatus(row));
    if (!Number.isFinite(code)) {
      return 'res-status res-status--neutral';
    }
    return code >= 200 && code < 400
      ? 'res-status res-status--success'
      : 'res-status res-status--danger';
  }

  private userItems(response: unknown): Record<string, unknown>[] {
    if (Array.isArray(response)) {
      return response.filter((item): item is Record<string, unknown> =>
        typeof item === 'object' && item !== null
      );
    }
    if (typeof response !== 'object' || response === null) {
      return [];
    }

    const record = response as Record<string, unknown>;
    const data = record['data'];
    const items = Array.isArray(record['items'])
      ? record['items']
      : Array.isArray(data)
        ? data
        : typeof data === 'object' && data !== null && Array.isArray((data as Record<string, unknown>)['items'])
          ? (data as Record<string, unknown>)['items'] as unknown[]
          : [];
    return items.filter((item): item is Record<string, unknown> =>
      typeof item === 'object' && item !== null
    );
  }
}
