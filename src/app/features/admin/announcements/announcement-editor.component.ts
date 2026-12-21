import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgxEditorModule, Editor, Toolbar } from 'ngx-editor';
import { finalize, map, Observable, switchMap } from 'rxjs';
import DOMPurify from 'dompurify';

import { API_ROUTES, adminDynamicRoutes } from '../../../core/constants/api-routes';
import { ApiService } from '../../../core/http/api.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Announcement, AnnouncementPreviewData } from '../../../core/models/announcement.interface';
import { ApiResponse } from '../../../core/models/api-response.interface';
import { apiErrorMessage } from '../../../core/utils/api-error';
import { AdminDateTimePickerComponent } from '../resource/admin-date-time-picker.component';
import { ContentSkeletonComponent } from '../../../shared/components/content-skeleton/content-skeleton.component';
import { announcementQueueFailure, AnnouncementQueueResult } from './announcement-queue';

@Component({
  selector: 'app-announcement-editor',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, NgxEditorModule, AdminDateTimePickerComponent, ContentSkeletonComponent],
  templateUrl: './announcement-editor.component.html',
  styleUrl: './announcement-editor.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AnnouncementEditorComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly notification = inject(NotificationService);
  private readonly cdr = inject(ChangeDetectorRef);

  editor!: Editor;
  toolbar: Toolbar = [
    ['bold', 'italic', 'underline', 'strike'],
    ['code', 'blockquote'],
    ['ordered_list', 'bullet_list'],
    ['link'],
    ['text_color', 'background_color'],
    ['align_left', 'align_center', 'align_right', 'align_justify'],
    ['horizontal_rule', 'format_clear', 'indent', 'outdent'],
    ['undo', 'redo']
  ];

  isEditing = false;
  announcementId = '';
  announcement: Announcement | null = null;
  loading = true;
  saving = false;
  previewMode = false;
  errorMessage = '';
  recipientCount: number | null = null;
  recipientCountError = '';
  countingRecipients = false;

  form = this.fb.nonNullable.group({
    subject: ['', [Validators.required, Validators.maxLength(200)]],
    contentHtml: ['', Validators.required],
    scheduleType: ['immediate' as 'immediate' | 'scheduled'],
    scheduledAt: ['']
  });

  previewData: AnnouncementPreviewData | null = null;
  previewTab: 'desktop' | 'mobile' = 'desktop';

  get subjectCtrl(): FormControl { return this.form.get('subject') as FormControl; }
  get contentHtmlCtrl(): FormControl { return this.form.get('contentHtml') as FormControl; }
  get scheduleTypeCtrl(): FormControl { return this.form.get('scheduleType') as FormControl; }
  get scheduledAtCtrl(): FormControl { return this.form.get('scheduledAt') as FormControl; }

  ngOnInit(): void {
    this.editor = new Editor();
    this.announcementId = this.route.snapshot.paramMap.get('id') || '';
    this.isEditing = !!this.announcementId;

    this.countRecipients();
    if (this.isEditing) {
      this.loadAnnouncement();
    } else {
      this.loading = false;
      this.cdr.markForCheck();
    }
  }

  ngOnDestroy(): void {
    this.editor?.destroy();
  }

  private get detailUrl(): string {
    return `${API_ROUTES.admin.announcements}/${encodeURIComponent(this.announcementId)}`;
  }

  private loadAnnouncement(): void {
    this.api.get<ApiResponse<Announcement>>(this.detailUrl)
      .pipe(finalize(() => {
        this.loading = false;
        this.cdr.markForCheck();
      }))
      .subscribe({
        next: (response) => {
          const data = response?.data;
          if (!data) {
            this.errorMessage = 'Les informations de cette annonce sont indisponibles.';
            return;
          }
          this.announcement = data;
          this.form.patchValue({
            subject: data.subject || '',
            contentHtml: data.contentHtml || '',
            scheduleType: data.status === 'SCHEDULED' ? 'scheduled' : 'immediate',
            scheduledAt: data.scheduledAt ? this.toLocalDateTimeInput(data.scheduledAt) : ''
          });
        },
        error: (error: unknown) => {
          this.errorMessage = apiErrorMessage(error, 'Impossible de charger cette annonce.');
        }
      });
  }

  private buildPayload(sendModeOverride?: 'NOW' | 'SCHEDULED'): Record<string, unknown> {
    const value = this.form.getRawValue();
    return {
      subject: value.subject.trim(),
      contentHtml: value.contentHtml,
      audience: { groups: ['NEWSLETTER'] },
      sendMode: sendModeOverride ?? (value.scheduleType === 'scheduled' ? 'SCHEDULED' : 'NOW')
    };
  }

  private persist(sendModeOverride?: 'NOW' | 'SCHEDULED'): Observable<string> {
    const payload = this.buildPayload(sendModeOverride);
    const request = this.isEditing
      ? this.api.patch<ApiResponse<Announcement>>(this.detailUrl, payload)
      : this.api.post<ApiResponse<Announcement>>(API_ROUTES.admin.announcements, payload);

    return request.pipe(map((response) => {
      const data = response?.data as (Announcement & { _id?: string }) | undefined;
      const id = String(data?.id || data?._id || this.announcementId).trim();
      if (!id) {
        throw new Error('Le serveur n’a pas renvoyé l’identifiant de la campagne.');
      }
      this.announcementId = id;
      this.isEditing = true;
      return id;
    }));
  }

  saveDraft(): void {
    if (!this.validateForm()) return;

    this.saving = true;
    this.persist('NOW')
      .pipe(finalize(() => {
        this.saving = false;
        this.cdr.markForCheck();
      }))
      .subscribe({
        next: () => {
          this.notification.success('Brouillon enregistré.');
          this.goBack();
        },
        error: (error: unknown) => {
          this.errorMessage = apiErrorMessage(error, 'Impossible d’enregistrer le brouillon.');
        }
      });
  }

  schedule(): void {
    if (!this.validateForm()) return;
    const value = this.form.getRawValue();
    if (!value.scheduledAt) {
      this.form.markAllAsTouched();
      this.errorMessage = 'Choisissez une date et une heure d’envoi.';
      return;
    }
    const sendAt = new Date(value.scheduledAt);
    if (!Number.isFinite(sendAt.getTime()) || sendAt.getTime() <= Date.now()) {
      this.errorMessage = 'La date d’envoi doit être dans le futur.';
      return;
    }
    if (this.recipientCount === null) {
      this.errorMessage = 'Le nombre de destinataires est indisponible. Recalculez-le avant de programmer l’envoi.';
      return;
    }
    if (this.recipientCount === 0) {
      this.errorMessage = 'Aucun abonné à la newsletter ne peut recevoir cette annonce.';
      return;
    }
    if (!confirm(`Programmer l’envoi à ${this.recipientCount} destinataire(s) ?`)) return;

    this.saving = true;
    this.persist(this.isEditing ? undefined : 'NOW')
      .pipe(
        switchMap((id) => this.api.post<ApiResponse<AnnouncementQueueResult>>(
          adminDynamicRoutes.announcementSchedule(id),
          { scheduledAt: sendAt.toISOString() }
        )),
        finalize(() => {
          this.saving = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: (response) => {
          const failure = announcementQueueFailure(response?.data, 'SCHEDULED');
          if (failure) {
            this.errorMessage = failure;
            return;
          }
          this.notification.success('Envoi programmé.');
          this.goBack();
        },
        error: (error: unknown) => {
          this.errorMessage = apiErrorMessage(error, 'Impossible de programmer cet envoi.');
        }
      });
  }

  sendNow(): void {
    if (!this.validateForm()) return;
    if (this.recipientCount === null) {
      this.errorMessage = 'Le nombre de destinataires est indisponible. Recalculez-le avant l’envoi.';
      return;
    }
    if (this.recipientCount === 0) {
      this.errorMessage = 'Aucun abonné à la newsletter ne peut recevoir cette annonce.';
      return;
    }
    if (!confirm(`Envoyer immédiatement cette annonce à ${this.recipientCount} destinataire(s) ?`)) return;

    this.saving = true;
    this.persist()
      .pipe(
        switchMap((id) => this.api.post<ApiResponse<AnnouncementQueueResult>>(adminDynamicRoutes.announcementSend(id), {})),
        finalize(() => {
          this.saving = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: (response) => {
          const failure = announcementQueueFailure(response?.data, 'PROCESSING');
          if (failure) {
            this.errorMessage = failure;
            return;
          }
          this.notification.success('Campagne ajoutée à la file d’envoi.');
          this.goBack();
        },
        error: (error: unknown) => {
          this.errorMessage = apiErrorMessage(error, 'Impossible de lancer l’envoi.');
        }
      });
  }

  cancelScheduled(): void {
    if (!this.announcementId) return;
    if (!confirm('Annuler l’envoi programmé ?')) return;

    this.saving = true;
    this.api.post<ApiResponse<unknown>>(adminDynamicRoutes.announcementCancel(this.announcementId), {})
      .pipe(finalize(() => {
        this.saving = false;
        this.cdr.markForCheck();
      }))
      .subscribe({
        next: () => {
          this.notification.success('Envoi programmé annulé.');
          this.goBack();
        },
        error: (error: unknown) => {
          this.errorMessage = apiErrorMessage(error, 'Impossible d’annuler cet envoi.');
        }
      });
  }

  countRecipients(): void {
    if (this.countingRecipients) return;
    this.countingRecipients = true;
    this.recipientCountError = '';
    this.cdr.markForCheck();

    this.api.get<ApiResponse<{ pagination?: { total?: number }; total?: number }>>(
      API_ROUTES.admin.newsletter,
      { status: 'SUBSCRIBED', page: 1, limit: 1 }
    )
      .pipe(finalize(() => {
        this.countingRecipients = false;
        this.cdr.markForCheck();
      }))
      .subscribe({
        next: (response) => {
          const total = response?.data?.pagination?.total ?? response?.data?.total;
          if (typeof total !== 'number' || !Number.isFinite(total)) {
            this.recipientCount = null;
            this.recipientCountError = 'Le serveur n’a pas renvoyé le nombre de destinataires.';
            return;
          }
          this.recipientCount = total;
        },
        error: (error: unknown) => {
          this.recipientCount = null;
          this.recipientCountError = apiErrorMessage(error, 'Impossible de compter les abonnés.');
        }
      });
  }

  openPreview(): void {
    const value = this.form.getRawValue();
    if (!value.subject || !value.contentHtml) {
      this.errorMessage = 'Renseignez l’objet et le contenu avant de prévisualiser.';
      return;
    }
    this.previewData = { subject: value.subject, contentHtml: value.contentHtml };
    this.previewMode = true;
    this.cdr.markForCheck();
  }

  closePreview(): void {
    this.previewMode = false;
    this.previewData = null;
    this.cdr.markForCheck();
  }

  get sanitizedContent(): string {
    if (!this.previewData?.contentHtml) return '';
    return DOMPurify.sanitize(this.previewData.contentHtml, {
      ALLOWED_TAGS: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'br', 'strong', 'em', 'u', 's', 'code', 'pre', 'blockquote', 'ul', 'ol', 'li', 'a', 'img', 'hr', 'div', 'span', 'table', 'thead', 'tbody', 'tr', 'th', 'td'],
      ALLOWED_ATTR: ['href', 'src', 'alt', 'style', 'class', 'target', 'rel']
    });
  }

  get nowISO(): string {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  }

  private toLocalDateTimeInput(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
    return date.toISOString().slice(0, 16);
  }

  goBack(): void {
    this.router.navigate(['/dashboard/announcements']);
  }

  private validateForm(): boolean {
    this.errorMessage = '';
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage = 'Vérifiez les champs obligatoires avant de continuer.';
      return false;
    }
    return true;
  }
}
