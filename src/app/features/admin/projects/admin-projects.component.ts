import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RESOURCE_CONFIG, AdminResourceConfig } from '../resource/admin-resource.config';
import { AdminResourceBase } from '../resource/admin-resource.base';
import { API_ROUTES } from '../../../core/constants/api-routes';
import { ContentSkeletonComponent } from '../../../shared/components/content-skeleton/content-skeleton.component';
import { LazyImageDirective } from '../../../shared/directives/lazy-image.directive';

const config: AdminResourceConfig = {
  title: 'Projets',
  icon: 'bi-kanban-fill',
  endpoint: API_ROUTES.admin.projects,
  shape: 'items',
  searchable: true,
  statusParam: 'status',
  statusField: 'status',
  statusOptions: ['DRAFT', 'PUBLISHED', 'ARCHIVED'],
  creatable: true,
  editable: true,
  deletable: true,
  createRoute: '/dashboard/projects/new',
  editorRoute: '/dashboard/projects',
  detailRoute: '/projets/:slug',
  rowActions: [
    { kind: 'edit', label: 'Modifier', icon: 'bi-pencil' },
    { kind: 'status', label: 'Publier', icon: 'bi-globe2', status: 'PUBLISHED', hideForStatuses: ['PUBLISHED', 'ARCHIVED'] },
    { kind: 'status', label: 'Archiver', icon: 'bi-archive', status: 'ARCHIVED', hideForStatuses: ['ARCHIVED'] },
    { kind: 'status', label: 'Restaurer en brouillon', icon: 'bi-arrow-counterclockwise', status: 'DRAFT', showWhenField: 'status', showWhenValue: 'ARCHIVED' },
    { kind: 'delete', label: 'Supprimer', icon: 'bi-trash', tone: 'danger' }
  ],
  columns: [
    { key: 'coverUrl', label: 'Aperçu', type: 'image' },
    { key: 'title', label: 'Titre' },
    { key: 'createdAt', label: 'Créé le', type: 'date' }
  ],
  fields: [
    { key: 'title', label: 'Titre', type: 'text', required: true },
    { key: 'slug', label: 'Slug', type: 'text', placeholder: 'Genere automatiquement si vide' },
    { key: 'excerpt', label: 'Resume', type: 'textarea' },
    { key: 'coverUrl', label: 'Image de couverture', type: 'url' },
    { key: 'startDate', label: 'Debut', type: 'date' },
    { key: 'endDate', label: 'Fin', type: 'date' },
    { key: 'partners', label: 'Partenaires (IDs membres)', type: 'tags', placeholder: 'IDs séparés par des virgules' },
    { key: 'tags', label: 'Tags', type: 'tags' }
  ]
};

@Component({
  selector: 'app-admin-projects',
  standalone: true,
  imports: [CommonModule, FormsModule, ContentSkeletonComponent, LazyImageDirective],
  templateUrl: './admin-projects.component.html',
  styleUrl: './admin-projects.component.scss',
  providers: [{ provide: RESOURCE_CONFIG, useValue: config }],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminProjectsComponent extends AdminResourceBase {}
