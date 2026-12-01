import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { API_ROUTES } from '../../../../core/constants/api-routes';
import { ApiService } from '../../../../core/http/api.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { environment } from '../../../../../environments/environment';
import { AdminResourceViewsComponent } from '../../resource/admin-resource-views.component';
import { AdminDateTimePickerComponent } from '../../resource/admin-date-time-picker.component';
import { extractUploadedMediaUrl } from '../../../../core/utils/media-url';
import { apiErrorMessage } from '../../../../core/utils/api-error';

interface EventForm {
  title: string;
  slug: string;
  category: string;
  location: string;
  startAt: string;
  endAt: string;
  excerpt: string;
  coverUrl: string;
  registrationRequired: boolean;
  capacity: string;
  status: string;
}

@Component({
  selector: 'app-admin-event-editor',
  standalone: true,
  imports: [CommonModule, FormsModule, AdminResourceViewsComponent, AdminDateTimePickerComponent],
  templateUrl: './admin-event-editor.component.html',
  styleUrl: '../../resource/admin-editor.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminEventEditorComponent {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly notification = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly uploading = signal(false);
  readonly error = signal('');
  readonly draftConfirmation = signal(false);
  readonly eventId = this.route.snapshot.paramMap.get('id') ?? '';
  readonly panelists = signal<{ name: string; role: string; photoUrl?: string }[]>([]);
  readonly localCoverPreview = signal('');
  coverSource: 'url' | 'upload' = 'url';
  private coverPreviewObjectUrl = '';
  readonly form: EventForm = {
    title: '',
    slug: '',
    category: '',
    location: '',
    startAt: '',
    endAt: '',
    excerpt: '',
    coverUrl: '',
    registrationRequired: false,
    capacity: '',
    status: 'DRAFT'
  };
  private initialSnapshot = '';

  constructor() {
    this.destroyRef.onDestroy(() => this.clearLocalCoverPreview());
    this.initialSnapshot = JSON.stringify(this.form);
    if (this.eventId) {
      this.loading.set(true);
      this.api.get<unknown>(`${API_ROUTES.admin.events}/${encodeURIComponent(this.eventId)}`)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (response) => {
            const event = this.unwrap(response);
            if (!event) {
              this.error.set('Les informations de cet événement sont indisponibles.');
            } else {
              this.form.title = String(event['title'] ?? '');
              this.form.slug = String(event['slug'] ?? '');
              this.form.category = String(event['category'] ?? '');
              this.form.location = String(event['location'] ?? '');
              this.form.startAt = this.dateTimeInput(event['startAt']);
              this.form.endAt = this.dateTimeInput(event['endAt']);
              this.form.excerpt = String(event['excerpt'] ?? '');
              this.form.coverUrl = String(event['coverUrl'] ?? '');
              this.form.registrationRequired = event['registrationRequired'] === true;
              this.form.capacity = event['capacity'] == null ? '' : String(event['capacity']);
              this.form.status = String(event['status'] ?? 'DRAFT').toUpperCase();
              this.initialSnapshot = JSON.stringify(this.form);
            }
            this.loading.set(false);
          },
          error: () => {
            this.error.set('Impossible de charger cet événement.');
            this.loading.set(false);
          }
        });
    }
  }

  submit(targetStatus: 'DRAFT' | 'PUBLISHED' = this.saveTargetStatus()): void {
    if (this.saving() || this.loading() || this.uploading()) return;
    if (this.localCoverPreview()) {
      this.error.set('L’image sélectionnée n’a pas été téléversée. Réessayez ou retirez-la avant d’enregistrer.');
      return;
    }
    if (!this.form.title.trim() || !this.form.startAt || !this.form.location.trim()) {
      this.error.set('Le titre, le lieu et la date de début sont obligatoires.');
      return;
    }
    this.saving.set(true);
    this.error.set('');
    const coverUrl = this.form.coverUrl.trim();
    const payload = {
      title: this.form.title.trim(),
      ...(this.form.slug.trim() ? { slug: this.form.slug.trim() } : {}),
      ...(this.form.category.trim() ? { category: this.form.category.trim() } : {}),
      ...(this.form.location.trim() ? { location: this.form.location.trim() } : {}),
      startAt: new Date(this.form.startAt).toISOString(),
      endAt: this.form.endAt ? new Date(this.form.endAt).toISOString() : undefined,
      ...(this.form.excerpt.trim() ? { excerpt: this.form.excerpt.trim() } : {}),
      ...(coverUrl ? { coverUrl: this.mediaUrl(coverUrl) } : {}),
      registrationRequired: this.form.registrationRequired,
      capacity: this.form.capacity ? Number(this.form.capacity) : undefined,
      status: targetStatus
    };
    const request = this.eventId
      ? this.api.patch<unknown>(`${API_ROUTES.admin.events}/${encodeURIComponent(this.eventId)}`, payload)
      : this.api.post<unknown>(API_ROUTES.admin.events, payload);
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false);
        this.draftConfirmation.set(false);
        this.notification.success(targetStatus === 'DRAFT'
          ? 'L’événement a été enregistré comme brouillon.'
          : this.eventId ? 'L’événement a été mis à jour.' : 'L’événement a été publié.');
        void this.router.navigate(['/dashboard/events']);
      },
      error: (error: { error?: { message?: string | string[] } }) => {
        this.saving.set(false);
        this.error.set(apiErrorMessage(error, 'Impossible d’enregistrer cet événement.'));
      }
    });
  }

  addPanelist(): void {
    this.panelists.set([...this.panelists(), { name: '', role: '' }]);
  }

  removePanelist(index: number): void {
    const updated = this.panelists().filter((_, i) => i !== index);
    this.panelists.set(updated);
  }

  onPanelistPhoto(event: Event, index: number): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const body = new FormData();
    body.append('file', file);
    body.append('name', this.panelists()[index]?.name ?? '');
    body.append('role', this.panelists()[index]?.role ?? '');
    this.api.post<unknown>(`${API_ROUTES.admin.events}/${this.eventId}/panelists`, body)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => { input.value = ''; },
        error: () => { this.error.set('Impossible d’ajouter le panéliste.'); input.value = ''; }
      });
  }

  onCoverSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      this.error.set('Sélectionnez un fichier image.');
      input.value = '';
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      this.error.set('L’image ne doit pas dépasser 10 Mo.');
      input.value = '';
      return;
    }
    this.clearLocalCoverPreview();
    this.coverPreviewObjectUrl = URL.createObjectURL(file);
    this.localCoverPreview.set(this.coverPreviewObjectUrl);
    const body = new FormData();
    body.append('file', file);
    this.uploading.set(true);
    this.error.set('');
    this.api.post<unknown>(API_ROUTES.admin.mediaUpload, body)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          const url = extractUploadedMediaUrl(response);
          if (!url) {
            this.error.set('Le téléversement a réussi, mais aucune URL d’image n’a été renvoyée.');
          } else {
            this.form.coverUrl = this.mediaUrl(url);
            this.clearLocalCoverPreview();
          }
          input.value = '';
          this.uploading.set(false);
        },
        error: (error: unknown) => {
          this.error.set(apiErrorMessage(error, 'Impossible de téléverser l’image. Utilisez le mode « Adresse URL » pour saisir un lien direct.'));
          input.value = '';
          this.uploading.set(false);
        }
      });
  }

  private clearLocalCoverPreview(): void {
    if (this.coverPreviewObjectUrl) {
      URL.revokeObjectURL(this.coverPreviewObjectUrl);
      this.coverPreviewObjectUrl = '';
    }
    this.localCoverPreview.set('');
  }

  cancel(): void {
    if (this.hasUnsavedChanges()) {
      this.draftConfirmation.set(true);
      return;
    }
    void this.router.navigate(['/dashboard/events']);
  }

  continueEditing(): void {
    this.draftConfirmation.set(false);
  }

  saveFromConfirmation(): void {
    this.submit(this.confirmationTargetStatus());
  }

  hasUnsavedChanges(): boolean {
    return this.initialSnapshot !== JSON.stringify(this.form);
  }

  publicPath(): string {
    const slug = this.form.slug.trim();
    return this.eventId && slug ? `/evenements/${encodeURIComponent(slug)}` : '';
  }

  primaryActionLabel(): string {
    if (this.form.status === 'ARCHIVED') return 'Restaurer comme brouillon';
    return this.form.status === 'PUBLISHED' ? 'Enregistrer les modifications' : 'Publier';
  }

  confirmationActionLabel(): string {
    if (this.form.status === 'ARCHIVED') return 'Restaurer comme brouillon';
    return this.form.status === 'PUBLISHED' ? 'Enregistrer les modifications' : 'Enregistrer comme brouillon';
  }

  confirmationTargetStatus(): 'DRAFT' | 'PUBLISHED' {
    if (this.form.status === 'ARCHIVED') return 'DRAFT';
    return this.form.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';
  }

  private saveTargetStatus(): 'DRAFT' | 'PUBLISHED' {
    return this.form.status === 'ARCHIVED' ? 'DRAFT' : 'PUBLISHED';
  }

  setCoverSource(source: 'url' | 'upload'): void {
    this.coverSource = source;
    if (source === 'url' && !this.uploading()) {
      this.clearLocalCoverPreview();
    }
  }

  removeSelectedCover(): void {
    this.clearLocalCoverPreview();
  }

  previewUrl(): string {
    return this.mediaUrl(this.form.coverUrl);
  }

  private unwrap(response: unknown): Record<string, unknown> | null {
    if (!response || typeof response !== 'object') return null;
    const outer = response as Record<string, unknown>;
    const data = outer['data'] && typeof outer['data'] === 'object'
      ? outer['data'] as Record<string, unknown>
      : outer;
    const item = data['event'] && typeof data['event'] === 'object'
      ? data['event'] as Record<string, unknown>
      : data;
    return item;
  }

  private dateTimeInput(value: unknown): string {
    if (!value) return '';
    const date = new Date(String(value));
    if (Number.isNaN(date.getTime())) return '';
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 16);
  }

  private mediaUrl(value: unknown): string {
    const path = String(value ?? '').trim();
    if (!path) return '';
    if (/^https?:\/\//i.test(path)) return path;
    return new URL(path.startsWith('/') ? path : `/${path}`, environment.apiUrl).toString();
  }
}
