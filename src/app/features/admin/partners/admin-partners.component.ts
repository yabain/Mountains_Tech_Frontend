import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RESOURCE_CONFIG, AdminResourceConfig } from '../resource/admin-resource.config';
import { AdminResourceBase } from '../resource/admin-resource.base';
import { API_ROUTES } from '../../../core/constants/api-routes';
import { ContentSkeletonComponent } from '../../../shared/components/content-skeleton/content-skeleton.component';
import { LazyImageDirective } from '../../../shared/directives/lazy-image.directive';

const config: AdminResourceConfig = {
  title: 'Partenaires',
  icon: 'bi-building-fill',
  endpoint: API_ROUTES.admin.partners,
  shape: 'array',
  statusField: 'status',
  statusOptions: ['ACTIVE', 'INACTIVE'],
  statusEndpoint: '',
  creatable: true,
  editable: true,
  deletable: true,
  createRoute: '/dashboard/partners/new',
  editorRoute: '/dashboard/partners',
  columns: [
    { key: 'logoUrl', label: 'Logo', type: 'image' },
    { key: 'name', label: 'Nom' },
    { key: 'type', label: 'Type' },
    { key: 'website', label: 'Site web' },
    { key: 'status', label: 'Statut', type: 'status' },
    { key: 'order', label: 'Ordre' }
  ],
  fields: [
    { key: 'name', label: 'Nom', type: 'text', required: true },
    { key: 'logoUrl', label: 'Logo', type: 'url' },
    { key: 'website', label: 'Site web', type: 'url' },
    { key: 'description', label: 'Description', type: 'textarea' },
    { key: 'type', label: 'Type', type: 'select', options: ['INSTITUTIONAL', 'TECHNICAL', 'FINANCIAL', 'MEDIA'] },
    { key: 'status', label: 'Statut', type: 'select', options: ['ACTIVE', 'INACTIVE'] },
    { key: 'order', label: 'Ordre', type: 'number' }
  ]
};

@Component({
  selector: 'app-admin-partners',
  standalone: true,
  imports: [CommonModule, FormsModule, ContentSkeletonComponent, LazyImageDirective],
  templateUrl: './admin-partners.component.html',
  styleUrl: './admin-partners.component.scss',
  providers: [{ provide: RESOURCE_CONFIG, useValue: config }],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminPartnersComponent extends AdminResourceBase {}
