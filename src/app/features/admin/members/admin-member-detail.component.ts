import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ContentSkeletonComponent } from '../../../shared/components/content-skeleton/content-skeleton.component';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { API_ROUTES } from '../../../core/constants/api-routes';
import { ApiService } from '../../../core/http/api.service';
import { NotificationService } from '../../../core/services/notification.service';
import { resolveMediaUrl } from '../../../core/utils/media-url';
import { apiErrorMessage } from '../../../core/utils/api-error';

type MemberRecord = Record<string, unknown>;

@Component({
  selector: 'app-admin-member-detail',
  standalone: true,
  imports: [CommonModule, ContentSkeletonComponent],
  templateUrl: './admin-member-detail.component.html',
  styleUrl: './admin-member-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminMemberDetailComponent {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly notification = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  readonly memberId = this.route.snapshot.paramMap.get('id') ?? '';
  readonly member = signal<MemberRecord | null>(null);
  readonly loading = signal(true);
  readonly savingStatus = signal(false);
  readonly error = signal('');

  constructor() {
    this.load();
  }

  load(): void {
    if (!this.memberId) {
      this.error.set('Aucun membre n’a été sélectionné.');
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.error.set('');
    this.api.get<unknown>(`${API_ROUTES.admin.members}/${encodeURIComponent(this.memberId)}`)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          const record = this.unwrap(response);
          if (!record) {
            this.error.set('Ce membre est introuvable.');
          } else {
            this.member.set(record);
          }
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.error.set(apiErrorMessage(error, 'Impossible de charger ce membre.'));
          this.loading.set(false);
        }
      });
  }

  value(key: string): string {
    const value = this.member()?.[key];
    if (Array.isArray(value)) return value.map((item) => String(item)).join(', ');
    return value === null || value === undefined || value === '' ? '—' : String(value);
  }

  logoUrl(): string {
    const path = String(this.member()?.['logoUrl'] ?? '').trim();
    return resolveMediaUrl(path);
  }

  currentStatus(): string {
    return String(this.member()?.['status'] ?? '').toUpperCase();
  }

  statusLabel(): string {
    const labels: Record<string, string> = {
      APPROVED: 'Approuvé',
      ACTIVE: 'Actif',
      INACTIVE: 'Inactif',
      PENDING: 'En attente',
      REJECTED: 'Refusé',
      SUSPENDED: 'Suspendu'
    };
    return labels[this.currentStatus()] ?? (this.currentStatus() || 'Inconnu');
  }

  changeStatus(status: 'APPROVED' | 'REJECTED' | 'SUSPENDED'): void {
    if (this.savingStatus() || !this.memberId) return;

    this.savingStatus.set(true);
    this.error.set('');
    this.api.patch<unknown>(`${API_ROUTES.admin.members}/${encodeURIComponent(this.memberId)}/status`, { status })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.member.update((member) => member ? { ...member, status } : member);
          this.savingStatus.set(false);
          this.notification.success('Le statut du membre a été mis à jour.');
        },
        error: (error: unknown) => {
          this.savingStatus.set(false);
          this.error.set(apiErrorMessage(error, 'Impossible de mettre à jour le statut du membre.'));
        }
      });
  }

  goBack(): void {
    void this.router.navigate(['/dashboard/members']);
  }

  private unwrap(response: unknown): MemberRecord | null {
    const outer = this.asRecord(response);
    const data = this.asRecord(outer?.['data']) ?? outer;
    return this.asRecord(data?.['member']) ?? data;
  }

  private asRecord(value: unknown): MemberRecord | null {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
      ? value as MemberRecord
      : null;
  }
}
