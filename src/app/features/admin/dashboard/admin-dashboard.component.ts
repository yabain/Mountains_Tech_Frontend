import { ChangeDetectionStrategy, Component, computed, inject, PLATFORM_ID, signal } from '@angular/core';
import { AsyncPipe, isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { interval } from 'rxjs';
import { HighchartsChartComponent } from 'highcharts-angular';
import type Highcharts from 'highcharts/esm/highcharts';
import { AuthService } from '../../../core/auth/services/auth.service';
import { DashboardDataService } from './dashboard-data.service';
import { cityFromGeocodingResult, isDaylightAtLocation } from './dashboard-location.utils';
import { ContentSkeletonComponent } from '../../../shared/components/content-skeleton/content-skeleton.component';

type ChartPeriod = '24h' | '7d' | '30d' | '12m';
interface DashboardLocation { city: string | null; latitude: number; longitude: number }

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [AsyncPipe, RouterLink, HighchartsChartComponent, ContentSkeletonComponent],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminDashboardComponent {
  private readonly dataService = inject(DashboardDataService);
  private readonly authService = inject(AuthService);
  private readonly platformId = inject(PLATFORM_ID);

  readonly currentUser$ = this.authService.currentUser$;
  readonly loading = this.dataService.loading;
  readonly error = this.dataService.error;
  readonly sections = this.dataService.sections;
  readonly metrics = this.dataService.metrics;

  readonly period = signal<ChartPeriod>('24h');
  readonly currentDateTime = signal(new Date());
  readonly location = signal<DashboardLocation | null>(null);
  readonly locationStatus = signal<'loading' | 'ready' | 'error'>('loading');
  readonly locationError = signal<string | null>(null);
  readonly cityLabel = computed(() => this.location()?.city
    ?? (this.locationStatus() === 'loading' ? 'Recherche de votre ville…' : 'Ville indisponible'));
  readonly isDaytime = computed(() => {
    const now = this.currentDateTime();
    const location = this.location();
    return location
      ? isDaylightAtLocation(now, location.latitude, location.longitude)
      : now.getHours() >= 6 && now.getHours() < 18;
  });
  readonly currentTimeLabel = computed(() => new Intl.DateTimeFormat('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  }).format(this.currentDateTime()));
  readonly currentDateLabel = computed(() => new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(this.currentDateTime()));
  readonly chart = computed(() => {
    const selectedPeriod = this.period();
    const points = this.dataService.activityFor(selectedPeriod);
    const total = points.reduce((sum, point) => sum + point.value, 0);

    return {
      points,
      total,
      labelEvery: selectedPeriod === '24h' ? 2 : selectedPeriod === '7d' ? 1 : selectedPeriod === '30d' ? 5 : 1
    };
  });
  readonly chartOptions = computed<Highcharts.Options>(() => {
    const chart = this.chart();
    const motionEnabled = typeof window !== 'undefined'
      && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return {
      chart: {
        type: 'areaspline',
        height: null,
        spacing: [12, 10, 8, 8],
        animation: motionEnabled ? { duration: 350 } : false
      },
      title: { text: '' },
      xAxis: {
        categories: chart.points.map((point) => point.label),
        lineColor: '#d8e1e9',
        tickLength: 0,
        labels: {
          step: chart.labelEvery,
          style: { color: '#526374', fontSize: '11px' }
        }
      },
      yAxis: {
        min: 0,
        allowDecimals: false,
        title: { text: undefined },
        gridLineColor: '#dce4eb',
        gridLineDashStyle: 'Dash',
        labels: { style: { color: '#526374', fontSize: '11px' } }
      },
      tooltip: {
        headerFormat: '',
        pointFormat: '<b>{point.y}</b> éléments<br/>{point.category}'
      },
      plotOptions: {
        areaspline: {
          lineWidth: 3,
          color: '#005ca8',
          fillColor: 'rgba(0, 92, 168, 0.10)',
          marker: {
            enabled: chart.points.length <= 14,
            radius: 3,
            lineWidth: 2,
            lineColor: '#ffffff',
            fillColor: '#005ca8'
          }
        },
        series: {
          animation: motionEnabled ? { duration: 350 } : false,
          states: { hover: { lineWidthPlus: 0 } }
        }
      },
      series: [{
        type: 'areaspline',
        name: 'Activité enregistrée',
        data: chart.points.map((point) => point.value),
        color: '#005ca8'
      }],
      accessibility: {
        enabled: true,
        description: 'Nombre d’activités enregistrées pendant la période sélectionnée.'
      }
    };
  });
  constructor() {
    this.dataService.load();
    interval(1_000).pipe(takeUntilDestroyed()).subscribe(() => this.currentDateTime.set(new Date()));
    if (isPlatformBrowser(this.platformId)) {
      this.loadLocation();
    }
  }

  private loadLocation(): void {
    if (!navigator.geolocation) {
      this.locationStatus.set('error');
      this.locationError.set('La géolocalisation n’est pas disponible dans ce navigateur.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        this.location.set({ city: null, latitude, longitude });
        void this.resolveCity(latitude, longitude);
      },
      (error) => {
        this.locationStatus.set('error');
        this.locationError.set(error.code === error.PERMISSION_DENIED
          ? 'Autorisez la localisation dans votre navigateur pour afficher votre ville.'
          : error.code === error.TIMEOUT
            ? 'La recherche de votre position a expiré.'
            : 'Votre position est momentanément indisponible.');
      },
      { enableHighAccuracy: true, maximumAge: 60_000, timeout: 15_000 }
    );
  }

  private async resolveCity(latitude: number, longitude: number): Promise<void> {
    const query = new URLSearchParams({
      format: 'jsonv2',
      lat: String(latitude),
      lon: String(longitude),
      zoom: '10',
      addressdetails: '1',
      'accept-language': 'fr'
    });

    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${query}`);
      if (!response.ok) {
        throw new Error(`Le service de géocodage a répondu ${response.status}.`);
      }

      const city = cityFromGeocodingResult(await response.json());
      if (!city) {
        throw new Error('Aucune ville n’a été trouvée pour cette position.');
      }

      this.location.update((current) => current ? { ...current, city } : current);
      this.locationStatus.set('ready');
    } catch (error) {
      this.locationStatus.set('error');
      this.locationError.set(error instanceof Error
        ? error.message
        : 'Impossible de récupérer le nom de la ville.');
    }
  }

  sectionTotal(key: string): number {
    return this.sections().find((section) => section.key === key)?.total ?? 0;
  }

  firstName(user: { name?: string } | null): string {
    const name = user?.name ? user.name.trim().split(/\s+/)[0] : '';
    return name || 'votre espace';
  }

  setPeriod(period: string): void {
    if (period === '24h' || period === '7d' || period === '30d' || period === '12m') {
      this.period.set(period);
    }
  }

  exportReport(): void {
    const header = ['Catégorie', 'Nom', 'Détail', 'Statut', 'Date'];
    const rows: string[][] = this.sections().flatMap((section) =>
      section.entries.map((entry) => [section.label, entry.name, entry.detail, entry.status ?? '', entry.time])
    );
    const csv = [header, ...rows]
      .map((cells) => cells.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(';'))
      .join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'rapport-activites.csv';
    anchor.click();
    URL.revokeObjectURL(url);
  }

}
