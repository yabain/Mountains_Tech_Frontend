import { ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RESOURCE_CONFIG, AdminResourceConfig, ResourceRowAction } from '../resource/admin-resource.config';
import { AdminResourceBase } from '../resource/admin-resource.base';
import { API_ROUTES, adminDynamicRoutes } from '../../../core/constants/api-routes';
import { DashboardDataService } from '../dashboard/dashboard-data.service';
import { apiErrorMessage } from '../../../core/utils/api-error';
import { availableContactTransitions, ContactWorkflowStatus } from './contact-status';
import { ContentSkeletonComponent } from '../../../shared/components/content-skeleton/content-skeleton.component';

const config: AdminResourceConfig = {
  title: 'Contacts',
  icon: 'bi-envelope-fill',
  endpoint: API_ROUTES.admin.contacts,
  shape: 'items',
  searchable: false,
  statusParam: 'status',
  statusField: 'status',
  statusOptions: ['NEW', 'IN_PROGRESS', 'RESOLVED', 'SPAM'],
  statusEndpoint: '/status',
  detailRoute: '/dashboard/contacts/:slug',
  rowActions: [
    {
      kind: 'view',
      label: 'Voir',
      icon: 'bi-eye',
      route: '/dashboard/contacts/:id'
    },
    {
      kind: 'read',
      label: 'Marquer comme lu',
      icon: 'bi-envelope-open',
      tone: 'success',
      readField: 'isRead',
      readEndpoint: '/read',
      labelByReadState: {
        read: 'Marquer comme non lu',
        unread: 'Marquer comme lu'
      }
    }
  ],
  columns: [
    { key: 'name', label: 'Nom' },
    { key: 'email', label: 'Email' },
    { key: 'subject', label: 'Sujet' },
    { key: 'isRead', label: 'Lecture', type: 'read' },
    { key: 'status', label: 'Statut', type: 'status' },
    { key: 'createdAt', label: 'Reçu le', type: 'date' }
  ],
  fields: []
};

@Component({
  selector: 'app-admin-contacts',
  standalone: true,
  imports: [CommonModule, FormsModule, ContentSkeletonComponent],
  templateUrl: './admin-contacts.component.html',
  styleUrl: './admin-contacts.component.scss',
  providers: [{ provide: RESOURCE_CONFIG, useValue: config }],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminContactsComponent extends AdminResourceBase {
  private readonly destroyRef = inject(DestroyRef);
  private readonly dashboardData = inject(DashboardDataService);

  override rowActionsFor(row: Record<string, any>): ResourceRowAction[] {
    const statusActions = availableContactTransitions(row['status']).map((status): ResourceRowAction => ({
      kind: 'status',
      status,
      label: this.contactStatusActionLabel(status),
      icon: this.contactStatusActionIcon(status),
      tone: status === 'SPAM' ? 'danger' : 'success'
    }));

    return [...super.rowActionsFor(row), ...statusActions];
  }

  override runRowAction(action: ResourceRowAction, row: Record<string, any>): void {
    if (action.kind === 'status') {
      const status = availableContactTransitions(row['status'])
        .find((transition) => transition === action.status);
      if (status) this.updateContactStatus(row, status);
      return;
    }

    super.runRowAction(action, row);
  }

  private updateContactStatus(row: Record<string, any>, status: ContactWorkflowStatus): void {
    const id = this.rowId(row);
    if (!id || this.statusBusyId() === id) return;

    this.statusBusyId.set(id);
    this.api.patch<unknown>(
      adminDynamicRoutes.contactStatus(encodeURIComponent(id)),
      { status }
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.rows.update((rows) => rows.map((item) =>
            this.rowId(item) === id ? { ...item, status } : item
          ));
          this.statusBusyId.set('');
          this.dashboardData.invalidate();
          this.notification.success('Statut du message mis à jour.');
          this.load(true);
        },
        error: (error: unknown) => {
          this.statusBusyId.set('');
          this.notification.error(apiErrorMessage(error, 'Impossible de modifier le statut du message.'));
        }
      });
  }

  private contactStatusActionLabel(status: ContactWorkflowStatus): string {
    const labels: Record<ContactWorkflowStatus, string> = {
      NEW: 'Nouveau',
      IN_PROGRESS: 'Prendre en charge',
      RESOLVED: 'Résoudre',
      SPAM: 'Marquer comme indésirable'
    };
    return labels[status];
  }

  private contactStatusActionIcon(status: ContactWorkflowStatus): string {
    const icons: Record<ContactWorkflowStatus, string> = {
      NEW: 'bi-envelope',
      IN_PROGRESS: 'bi-play-circle',
      RESOLVED: 'bi-check-circle',
      SPAM: 'bi-exclamation-octagon'
    };
    return icons[status];
  }

  override resourceStatusIcon(status: string): string {
    const icons: Record<string, string> = {
      NEW: 'bi-envelope',
      IN_PROGRESS: 'bi-play-circle',
      RESOLVED: 'bi-check-circle',
      SPAM: 'bi-exclamation-octagon'
    };
    return icons[status] ?? super.resourceStatusIcon(status);
  }
}
