import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ChangeDetectorRef, OnInit } from '@angular/core';
import { finalize } from 'rxjs';

import { API_ROUTES } from '../../../core/constants/api-routes';
import { ApiService } from '../../../core/http/api.service';
import { ApiResponse } from '../../../core/models/api-response.interface';
import { Hackathon, HackathonListData } from '../../../core/models/hackathon.interface';
import { ContentSkeletonComponent } from '../../../shared/components/content-skeleton/content-skeleton.component';
import { LazyImageDirective } from '../../../shared/directives/lazy-image.directive';

/**
 * Page listant tous les hackathons publics.
 * Propose une recherche locale et un filtre par catégorie.
 * Affiche les résultats par page (pageSize) avec un bouton "Voir plus".
 * Chaque hackathon reçoit une couleur de ton cyclique pour la mise en page.
 */
@Component({
  selector: 'app-hackathon-list',
  standalone: true,
  imports: [CommonModule, RouterLink, ContentSkeletonComponent, LazyImageDirective],
  templateUrl: './hackathon-list.component.html',
  styleUrl: './hackathon-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HackathonListComponent implements OnInit {
  readonly tones = ['orange', 'dark', 'blue', 'cyan', 'green', 'yellow', 'pink', 'purple'];
  readonly pageSize = 8;
  hackathons: Hackathon[] = [];
  searchTerm = '';
  selectedFilter = 'Tout les programmes';
  visibleCount = this.pageSize;
  isLoading = true;
  hasError = false;

  constructor(
    private api: ApiService,
    private changeDetectorRef: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.api.get<ApiResponse<HackathonListData | Hackathon[]>>(API_ROUTES.public.hackathons)
      .pipe(finalize(() => {
        this.isLoading = false;
        this.changeDetectorRef.markForCheck();
      }))
      .subscribe({
        next: (response) => {
          this.hackathons = this.itemsFromResponse(response.data);
          this.changeDetectorRef.markForCheck();
        },
        error: () => {
          this.hasError = true;
          this.changeDetectorRef.markForCheck();
        }
      });
  }

  get programs(): (Hackathon & { tone: string; featured: boolean })[] {
    return this.filteredHackathons.map((hackathon, index) => ({
      ...hackathon,
      tone: this.tones[index % this.tones.length],
      featured: index === 0
    }));
  }

  get featuredProgram(): Hackathon | undefined {
    return this.filteredHackathons[0];
  }

  get visiblePrograms(): (Hackathon & { tone: string; featured: boolean })[] {
    return this.programs.slice(0, this.visibleCount);
  }

  get hasMorePrograms(): boolean {
    return this.visibleCount < this.filteredHackathons.length;
  }

  get filteredHackathons(): Hackathon[] {
    const term = this.searchTerm.trim().toLowerCase();
    return this.hackathons.filter((hackathon) => {
      const matchesSearch = [hackathon.title, hackathon.category, hackathon.location, hackathon.description]
        .some((value) => value?.toLowerCase().includes(term));
      const matchesFilter = this.selectedFilter === 'Tout les programmes'
        || this.selectedFilter.toLowerCase().includes(hackathon.category?.toLowerCase() ?? '')
        || hackathon.category?.toLowerCase().includes(this.selectedFilter.replace(' Challenges', '').toLowerCase()) === true;
      return matchesSearch && matchesFilter;
    });
  }

  selectFilter(filter: string): void {
    this.selectedFilter = filter;
    this.visibleCount = this.pageSize;
  }

  showMore(): void {
    this.visibleCount = Math.min(this.visibleCount + this.pageSize, this.filteredHackathons.length);
  }

  /** Retourne true si la date de fin est passée ou si le statut est 'archived'. */
  isProgramEnded(program: Hackathon): boolean {
    const end = program.endAt || program.endDate;
    return program.status?.toLowerCase() === 'archived'
      || Boolean(end && new Date(end).getTime() < Date.now());
  }

  /** Retourne true si l'inscription est encore possible (non terminé, deadline non dépassée). */
  canRegister(program: Hackathon): boolean {
    const deadlinePassed = Boolean(
      program.registrationDeadline && new Date(program.registrationDeadline).getTime() < Date.now()
    );
    return !this.isProgramEnded(program) && !deadlinePassed && program.registrationRequired !== false;
  }

  formatDates(hackathon: Hackathon): string {
    const start = hackathon.startAt || hackathon.startDate;
    const end = hackathon.endAt || hackathon.endDate;
    if (!start) {
      return 'Dates à venir';
    }
    const format = (value: string) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(new Date(value));
    return end ? `${format(start)} - ${format(end)}` : format(start);
  }

  /** Extrait le tableau d'items quelle que soit la forme de la réponse API (tableau direct ou objet avec .items). */
  private itemsFromResponse(data: HackathonListData | Hackathon[]): Hackathon[] {
    return Array.isArray(data) ? data : data.items ?? [];
  }
}
