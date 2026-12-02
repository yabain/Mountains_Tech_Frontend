import { ChangeDetectionStrategy, Component, DestroyRef, Input, OnChanges, SimpleChanges, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService } from '../../../core/http/api.service';

interface TrackedPage {
  path: string;
  views: number;
}

@Component({
  selector: 'app-admin-resource-views',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="resource-views" aria-labelledby="resource-views-title">
      <div class="resource-views__heading">
        <div>
          <h2 id="resource-views-title">Fréquentation</h2>
          <p>Vues enregistrées pour la page publique de cet élément.</p>
        </div>
        <button type="button" class="resource-views__refresh" (click)="load()" [disabled]="loading() || !path">
          <i class="bi bi-arrow-clockwise" [class.is-spinning]="loading()" aria-hidden="true"></i>
          Actualiser
        </button>
      </div>

      @if (!path) {
        <p class="resource-views__message">Les statistiques seront disponibles après la création de l’adresse publique.</p>
      } @else if (loading()) {
        <p class="resource-views__message" role="status">Chargement des vues…</p>
      } @else if (error()) {
        <p class="resource-views__message resource-views__message--error" role="alert">{{ error() }}</p>
      } @else if (views() !== null) {
        <div class="resource-views__metric">
          <strong>{{ views() | number }}</strong>
          <span>vues</span>
        </div>
      } @else {
        <p class="resource-views__message">Cette page ne figure pas dans les pages les plus consultées renvoyées par le suivi.</p>
      }
    </section>
  `,
  styleUrl: './admin-resource-views.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminResourceViewsComponent implements OnChanges {
  private readonly api = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  @Input() path = '';

  readonly loading = signal(false);
  readonly error = signal('');
  readonly views = signal<number | null>(null);

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['path']) this.load();
  }

  load(): void {
    this.error.set('');
    this.views.set(null);
    if (!this.path) {
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.api.get<unknown>('/tracking')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          const root = this.asRecord(response);
          const data = this.asRecord(root?.['data']) ?? root;
          const rows = data?.['topPages'] ?? data?.['popularPages'] ?? data?.['pages'];
          const path = this.normalizedPath(this.path);
          const page = Array.isArray(rows)
            ? rows.map((row) => this.normalizePage(row)).find((candidate) => candidate?.path === path)
            : undefined;
          this.views.set(page?.views ?? null);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Impossible de charger les statistiques de cette page.');
          this.loading.set(false);
        }
      });
  }

  private normalizePage(value: unknown): TrackedPage | null {
    const row = this.asRecord(value);
    const path = row?.['path'] ?? row?.['page'];
    const views = row?.['views'] ?? row?.['count'];
    if (typeof path !== 'string' || typeof views !== 'number' || !Number.isFinite(views) || views < 0) return null;
    return { path: this.normalizedPath(path), views };
  }

  private normalizedPath(value: string): string {
    const pathname = new URL(value, 'https://mountainstech.invalid').pathname.replace(/\/+$/, '');
    return pathname || '/';
  }

  private asRecord(value: unknown): Record<string, unknown> | null {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
      ? value as Record<string, unknown>
      : null;
  }
}
