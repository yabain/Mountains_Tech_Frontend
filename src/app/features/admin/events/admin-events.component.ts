import { ChangeDetectionStrategy, Component, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { RESOURCE_CONFIG, AdminResourceConfig } from '../resource/admin-resource.config';
import { AdminResourceBase } from '../resource/admin-resource.base';
import { API_ROUTES } from '../../../core/constants/api-routes';
import { ContentSkeletonComponent } from '../../../shared/components/content-skeleton/content-skeleton.component';
import { LazyImageDirective } from '../../../shared/directives/lazy-image.directive';
import { eventTimingLabel, eventTimingStatus } from '../../../core/utils/event-timing';

const config: AdminResourceConfig = {
  title: 'Événements',
  icon: 'bi-calendar-event-fill',
  endpoint: API_ROUTES.admin.events,
  shape: 'items',
  searchable: true,
  statusParam: 'status',
  statusField: 'status',
  statusOptions: ['DRAFT', 'PUBLISHED', 'ARCHIVED'],
  creatable: true,
  editable: true,
  deletable: true,
  detailRoute: '/evenements/:slug',
  rowActions: [
    {
      kind: 'registrations',
      label: 'Inscriptions',
      icon: 'bi-person-check',
      route: '/dashboard/events/:id/registrations',
      showWhenField: 'registrationRequired',
      showWhenValue: true
    },
    { kind: 'edit', label: 'Modifier', icon: 'bi-pencil' },
    { kind: 'status', label: 'Publier', icon: 'bi-globe2', status: 'PUBLISHED', hideForStatuses: ['PUBLISHED', 'ARCHIVED'] },
    {
      kind: 'status',
      label: 'Archiver',
      icon: 'bi-archive',
      status: 'ARCHIVED',
      hideForStatuses: ['ARCHIVED']
    },
    { kind: 'status', label: 'Restaurer en brouillon', icon: 'bi-arrow-counterclockwise', status: 'DRAFT', showWhenField: 'status', showWhenValue: 'ARCHIVED' },
    { kind: 'delete', label: 'Supprimer', icon: 'bi-trash', tone: 'danger' }
  ],
  columns: [
    { key: 'coverUrl', label: 'Aperçu', type: 'image' },
    { key: 'title', label: 'Titre' },
    { key: 'category', label: 'Categorie' },
    { key: 'location', label: 'Lieu' },
    { key: 'startAt', label: 'Debut', type: 'date' },
    { key: 'lifecycle', label: 'Période' }
  ],
  fields: [
    { key: 'title', label: 'Titre', type: 'text', required: true },
    { key: 'slug', label: 'Slug', type: 'text', placeholder: 'Genere automatiquement si vide' },
    { key: 'excerpt', label: 'Resume', type: 'textarea' },
    { key: 'contentHtml', label: 'Contenu HTML', type: 'textarea' },
    { key: 'coverUrl', label: 'Image de couverture', type: 'url' },
    { key: 'category', label: 'Categorie', type: 'text' },
    { key: 'location', label: 'Lieu', type: 'text' },
    { key: 'startAt', label: 'Debut', type: 'datetime', required: true },
    { key: 'endAt', label: 'Fin', type: 'datetime' },
    { key: 'registrationRequired', label: 'Inscription requise', type: 'select', options: ['true', 'false'] },
    { key: 'capacity', label: 'Capacite', type: 'number' }
  ]
};

@Component({
  selector: 'app-admin-events',
  standalone: true,
  imports: [CommonModule, FormsModule, ContentSkeletonComponent, LazyImageDirective],
  templateUrl: './admin-events.component.html',
  styleUrl: './admin-events.component.scss',
  providers: [{ provide: RESOURCE_CONFIG, useValue: config }],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminEventsComponent extends AdminResourceBase implements OnDestroy {
  private readonly eventsRouter = inject(Router);
  readonly now = signal(new Date());
  private readonly lifecycleTimer = setInterval(() => this.now.set(new Date()), 60_000);

  ngOnDestroy(): void {
    clearInterval(this.lifecycleTimer);
  }

  lifecycleCount(status: 'UPCOMING' | 'ONGOING' | 'COMPLETED'): number {
    return this.rows().filter((row) => eventTimingStatus(row, this.now()) === status).length;
  }

  lifecycleLabel(status: 'UPCOMING' | 'ONGOING' | 'COMPLETED'): string {
    return eventTimingLabel(status);
  }

  override openCreate(): void {
    void this.eventsRouter.navigate(['/dashboard/events/new']);
  }

  override openEdit(row: Record<string, any>): void {
    void this.eventsRouter.navigate(['/dashboard/events', this.rowId(row), 'edit']);
  }
}
