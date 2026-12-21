import { ChangeDetectionStrategy, Component, DestroyRef, Input, OnChanges, SimpleChanges, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService } from '../../../core/http/api.service';

interface TrackedPage {
  path: string;
  views: number;
}

interface PageHistory {
  values: number[];
  labels: string[];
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
        <div class="resource-views__metric-row">
          <div class="resource-views__metric">
            <strong>{{ views() | number }}</strong>
            <span>vues</span>
          </div>
          @if (history().length >= 2) {
            <svg class="resource-views__chart" viewBox="0 0 720 140" role="img" aria-label="Courbe de fréquentation">
              <polygon [attr.points]="chartAreaPoints" class="resource-views__area"></polygon>
              <polyline [attr.points]="chartPoints" class="resource-views__line"></polyline>
            </svg>
          }
        </div>
        @if (history().length >= 2) {
          <p class="resource-views__history-label">
            {{ historyLabels()[0] }} — {{ historyLabels()[historyLabels().length - 1] }}
          </p>
        } @else {
          <p class="resource-views__message">Historique quotidien non disponible pour cette page.</p>
        }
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
  readonly history = signal<number[]>([]);
  readonly historyLabels = signal<string[]>([]);

  get chartPoints(): string {
    const values = this.history();
    if (values.length < 2) return '';
    const width = 720;
    const height = 140;
    const padding = 8;
    const max = Math.max(...values, 1);
    return values.map((value, index) => {
      const x = padding + (index * (width - padding * 2)) / (values.length - 1);
      const y = height - padding - (value / max) * (height - padding * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
  }

  get chartAreaPoints(): string {
    const points = this.chartPoints;
    if (!points) return '';
    return `8,140 ${points} 712,140`;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['path']) this.load();
  }

  load(): void {
    this.error.set('');
    this.views.set(null);
    this.history.set([]);
    this.historyLabels.set([]);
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
          const history = this.normalizeHistory(rows, path);
          this.history.set(history.values);
          this.historyLabels.set(history.labels);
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

  private normalizeHistory(rows: unknown, path: string): PageHistory {
    if (!Array.isArray(rows)) return { values: [], labels: [] };
    const pageRow = rows
      .map((row) => this.asRecord(row))
      .find((row) => {
        const rawPath = row?.['path'] ?? row?.['page'];
        return typeof rawPath === 'string' && this.normalizedPath(rawPath) === path;
      });
    if (!pageRow) return { values: [], labels: [] };

    const rawHistory = pageRow['history'] ?? pageRow['dailyViews'] ?? pageRow['viewsByDay'] ?? pageRow['series'];
    if (!Array.isArray(rawHistory)) return { values: [], labels: [] };

    const points = rawHistory.map((item) => {
      const row = this.asRecord(item);
      if (row) {
        const rawDate = row['date'] ?? row['label'] ?? row['day'];
        const rawValue = row['views'] ?? row['count'] ?? row['value'];
        if (typeof rawValue === 'number' && typeof rawDate === 'string') {
          return { date: rawDate, value: Math.max(0, rawValue) };
        }
      }
      if (typeof item === 'number') return { date: '', value: Math.max(0, item) };
      return null;
    }).filter((point): point is { date: string; value: number } => point !== null);

    points.sort((left, right) => left.date.localeCompare(right.date));
    return {
      values: points.map((point) => point.value),
      labels: points.map((point) => point.date
        ? new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(new Date(point.date))
        : '')
        .filter((label) => !!label)
    };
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
