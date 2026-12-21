import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, Observable } from 'rxjs';
import { RESOURCE_CONFIG, AdminResourceConfig } from '../resource/admin-resource.config';
import { AdminResourceBase } from '../resource/admin-resource.base';
import { API_ROUTES } from '../../../core/constants/api-routes';
import { MediaUploadService } from '../../../core/services/media-upload.service';
import { apiErrorMessage } from '../../../core/utils/api-error';
import { ContentSkeletonComponent } from '../../../shared/components/content-skeleton/content-skeleton.component';
import { LazyImageDirective } from '../../../shared/directives/lazy-image.directive';

const config: AdminResourceConfig = {
  title: 'Médias',
  icon: 'bi-images',
  endpoint: API_ROUTES.admin.media,
  shape: 'items',
  searchable: true,
  creatable: true,
  deletable: true,
  columns: [
    { key: 'url', label: 'Aperçu', type: 'media' },
    { key: 'originalName', label: 'Nom' },
    { key: 'alt', label: 'Texte alternatif' },
    { key: 'mimeType', label: 'Type' },
    { key: 'size', label: 'Taille' }
  ],
  fields: []
};

type MediaMode = 'file' | 'url' | 'pdf';

@Component({
  selector: 'app-admin-media',
  standalone: true,
  imports: [CommonModule, FormsModule, ContentSkeletonComponent, LazyImageDirective],
  templateUrl: './admin-media.component.html',
  styleUrl: './admin-media.component.scss',
  providers: [{ provide: RESOURCE_CONFIG, useValue: config }],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminMediaComponent extends AdminResourceBase {
  private readonly destroyRef = inject(DestroyRef);
  private readonly mediaUpload = inject(MediaUploadService);

  readonly mediaModalOpen = signal(false);
  readonly mediaMode = signal<MediaMode>('file');
  readonly file = signal<File | null>(null);
  readonly mediaPreviewUrl = signal('');
  readonly mediaUrlValue = signal('');
  readonly mediaAlt = signal('');
  readonly mediaError = signal('');
  readonly mediaSaving = signal(false);
  readonly isDragOver = signal(false);

  private readonly allowedExts = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.pdf'];
  private readonly maxFileSize = 10 * 1024 * 1024;

  private sanitizeFileName(name: string): string {
    return name.replace(/[^\w\-.]/g, '').replace(/\.{2,}/g, '.');
  }

  private isAllowedFile(name: string): boolean {
    const lower = name.toLowerCase();
    return this.allowedExts.some(ext => lower.endsWith(ext));
  }

  openMediaCreate(): void {
    this.mediaMode.set('file');
    this.file.set(null);
    this.mediaUrlValue.set('');
    this.mediaAlt.set('');
    this.mediaError.set('');
    this.revokePreview();
    this.mediaModalOpen.set(true);
  }

  closeMediaCreate(): void {
    this.mediaModalOpen.set(false);
    this.file.set(null);
    this.mediaUrlValue.set('');
    this.mediaAlt.set('');
    this.mediaError.set('');
    this.revokePreview();
  }

  setMediaMode(mode: MediaMode): void {
    if (mode === this.mediaMode()) {
      return;
    }
    this.mediaMode.set(mode);
    this.mediaError.set('');
    this.file.set(null);
    this.revokePreview();
  }

  onMediaFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectMediaFile(input.files?.[0] ?? null);
    input.value = '';
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'copy';
    }
    this.isDragOver.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    const zone = event.currentTarget as HTMLElement;
    if (event.relatedTarget instanceof Node && zone.contains(event.relatedTarget)) {
      return;
    }
    this.isDragOver.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(false);
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.selectMediaFile(files[0]);
    }
  }

  onMediaUrlInput(value: string): void {
    this.mediaUrlValue.set(value.trim());
    this.mediaError.set('');
  }

  submitMedia(): void {
    if (this.mediaSaving()) return;
    this.mediaError.set('');

    if (this.mediaMode() === 'file' || this.mediaMode() === 'pdf') {
      const file = this.file();
      if (!file) {
        this.mediaError.set('Sélectionnez un fichier à envoyer.');
        return;
      }
      const alt = this.mediaAlt().trim();
      this.saveMedia(
        () => this.mediaUpload.upload(
          API_ROUTES.admin.mediaUpload,
          file,
          file.name,
          alt ? { alt } : {}
        ),
        'Média envoyé.'
      );
      return;
    }

    const url = this.mediaUrlValue();
    if (!/^https?:\/\//i.test(url)) {
      this.mediaError.set('Saisissez une adresse URL complète (http:// ou https://).');
      return;
    }
    this.saveMedia(
      () => this.api.post<unknown>(API_ROUTES.admin.mediaLink, { url, alt: this.mediaAlt().trim() || undefined }),
      'Média enregistré depuis son adresse URL.'
    );
  }

  get currentMediaPreview(): string {
    return this.mediaMode() === 'url' ? this.mediaUrlValue() : this.mediaPreviewUrl();
  }

  private saveMedia(request: () => Observable<unknown>, successMessage: string): void {
    this.mediaSaving.set(true);
    request()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.mediaSaving.set(false))
      )
      .subscribe({
        next: () => {
          this.notification.success(successMessage);
          this.closeMediaCreate();
          this.load();
        },
        error: (error: unknown) => {
          this.mediaError.set(apiErrorMessage(error, 'Impossible d’enregistrer ce média.'));
        }
      });
  }

  private revokePreview(): void {
    const preview = this.mediaPreviewUrl();
    if (preview) URL.revokeObjectURL(preview);
    this.mediaPreviewUrl.set('');
  }

  private selectMediaFile(file: File | null): void {
    this.file.set(null);
    this.mediaError.set('');
    this.revokePreview();
    if (!file) {
      return;
    }

    const extension = file.name.match(/\.[^.]+$/)?.[0].toLowerCase() ?? '';
    const isPdf = extension === '.pdf';
    const isImage = this.allowedExts.includes(extension) && !isPdf;
    const validForMode = this.mediaMode() === 'pdf' ? isPdf : isPdf || isImage;
    if (!validForMode || !this.isAllowedFile(file.name)) {
      this.mediaError.set(this.mediaMode() === 'pdf'
        ? 'Fichier non autorisé. Sélectionnez un fichier PDF.'
        : 'Fichier non autorisé. Extensions acceptées : jpg, jpeg, png, gif, webp, pdf.');
      return;
    }
    if (file.size > this.maxFileSize) {
      this.mediaError.set('Le fichier ne doit pas dépasser 10 Mo.');
      return;
    }

    const mimeType = file.type.toLowerCase();
    const mimeTypesByExtension: Record<string, string[]> = {
      '.jpg': ['image/jpeg', 'image/pjpeg'],
      '.jpeg': ['image/jpeg', 'image/pjpeg'],
      '.png': ['image/png', 'image/x-png'],
      '.gif': ['image/gif'],
      '.webp': ['image/webp'],
      '.pdf': ['application/pdf']
    };
    const mimeMatchesExtension = !mimeType || mimeType === 'application/octet-stream'
      || mimeTypesByExtension[extension]?.includes(mimeType) === true;
    if (!mimeMatchesExtension) {
      this.mediaError.set('Le type du fichier ne correspond pas à son extension.');
      return;
    }

    const safeName = this.sanitizeFileName(file.name);
    const safeFile = safeName === file.name
      ? file
      : new File([file], safeName, { type: file.type, lastModified: file.lastModified });
    this.file.set(safeFile);
    if (isImage) {
      this.mediaPreviewUrl.set(URL.createObjectURL(safeFile));
    }
  }
}
