import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  ViewChild
} from '@angular/core';
import { BehaviorSubject, finalize } from 'rxjs';

import { API_ROUTES } from '../../core/constants/api-routes';
import { ApiService } from '../../core/http/api.service';
import { resolveMediaUrl } from '../../core/utils/media-url';
import { ApiResponse } from '../../core/models/api-response.interface';
import { EventItem, EventListData } from '../../core/models/event.interface';
import { Partner } from '../../core/models/partner.interface';
import { SiteData } from '../../core/models/site.model';
import { SiteDataService } from '../../core/services/site-data.service';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { scrollRevealAnimation } from '../../core/animations/scroll-reveal.animation';
import { ContentSkeletonComponent } from '../../shared/components/content-skeleton/content-skeleton.component';
import { LazyImageDirective } from '../../shared/directives/lazy-image.directive';

/**
 * Page d'accueil du site public.
 * Charge les données de contenu, les partenaires et les 3 prochains événements.
 * Gère les animations de révélation au scroll via IntersectionObserver,
 * la barre de progression de scroll, le bouton retour en haut et le formulaire newsletter.
 * Compatible SSR : les accès à window sont protégés.
 */
@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonComponent, ContentSkeletonComponent, LazyImageDirective],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [scrollRevealAnimation]
})
export class HomeComponent implements OnInit, OnDestroy {
  readonly siteData$ = new BehaviorSubject<SiteData | undefined>(undefined);
  readonly showScrollTop$ = new BehaviorSubject(false);
  readonly loading = new BehaviorSubject(true);
  readonly revealedSections: Record<string, boolean> = {};
  readonly logoTrackCopies = [0, 1];
  partners: Partner[] = [];
  partnerLogoColumns: Partner[][] = [];
  isLoadingPartners = true;
  hasPartnersError = false;
  readonly activityImages = [
    '/activictyImage/4A47B955802C4CBF91351C27774EEB99.jpg',
    '/activictyImage/B367EC4ACEF20DB6D26EC8BDCDA9A0A0.jpg',
    '/activictyImage/IMG_3846.jpg'
  ];
  readonly projectImages = [
    '/projetImage/IMG_3822.jpg',
    '/projetImage/IMG_3824.jpg',
    '/projetImage/IMG_3843.jpg'
  ];
  readonly hackathonImages = [
    '/hackatonImage/IMG_3816.jpg',
    '/hackatonImage/IMG_3821.jpg',
    '/hackatonImage/IMG_3823.jpg'
  ];
  readonly prefersReducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  scrollProgress = 0;
  events: EventItem[] = [];
  isLoadingEvents = true;
  hasEventsError = false;
  newsletterForm: Record<string, string> = {};
  newsletterSubmitting = false;
  newsletterSubmitted = false;
  newsletterSubmittedEmail = '';
  newsletterError = '';
  private sectionObserver?: IntersectionObserver;

  /** Observe les sections pour déclencher les animations au scroll. Se déconnecte après chaque intersection. */
  @ViewChild('homeContent')
  set homeContent(element: ElementRef<HTMLElement> | undefined) {
    this.sectionObserver?.disconnect();
    if (!element) {
      return;
    }

    const sections = element.nativeElement.querySelectorAll<HTMLElement>(':scope > section[id]');
    if (typeof IntersectionObserver === 'undefined') {
      sections.forEach((section) => {
        this.revealedSections[section.id] = true;
      });
      return;
    }

    this.sectionObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }
        const section = entry.target as HTMLElement;
        this.revealedSections[section.id] = true;
        observer.unobserve(section);
        this.changeDetectorRef.markForCheck();
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });

    sections.forEach((section) => this.sectionObserver?.observe(section));
  }

  constructor(
    private siteDataService: SiteDataService,
    private api: ApiService,
    private changeDetectorRef: ChangeDetectorRef
  ) {}

  isNavbarLogo(source: string | undefined): boolean {
    return !!source && /(?:^|\/)logoNavBar\.png(?:[?#].*)?$/i.test(source);
  }

  mediaUrl(value?: string): string {
    return resolveMediaUrl(value);
  }

  ngOnInit(): void {
    this.siteDataService.getSiteData().subscribe((data) => {
      this.siteData$.next(data);
      this.loading.next(false);
      this.updateScrollState();
    });

    this.loadEvents();
    this.loadPartners();
    this.updateScrollState();
  }

  ngOnDestroy(): void {
    this.sectionObserver?.disconnect();
  }

  @HostListener('window:scroll')
  onWindowScroll(): void {
    this.updateScrollState();
  }

  /** Met à jour la progression de scroll et la visibilité du bouton retour en haut. */
  private updateScrollState(): void {
    const hero = document.querySelector<HTMLElement>('.page-home .hero');
    const scrollY = window.scrollY || document.documentElement.scrollTop;
    const heroHasPassed = hero ? hero.getBoundingClientRect().bottom <= 0 : false;
    const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;

    this.showScrollTop$.next(heroHasPassed);
    this.scrollProgress = scrollableHeight > 0
      ? Math.min(100, Math.max(0, (scrollY / scrollableHeight) * 100))
      : 0;
  }

  scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  formatEventDate(value: string): string {
    const date = this.parseEventDate(value);
    return date
      ? new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(date)
      : 'Date à confirmer';
  }

  formatActivityDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? 'Date à confirmer'
      : new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
  }

  formatEventYear(value: string): string {
    return this.parseEventDate(value)?.getFullYear().toString() ?? '—';
  }

  subscribeToNewsletter(): void {
    if (this.newsletterSubmitting || this.newsletterSubmitted) {
      return;
    }

    const email = this.newsletterForm['email']?.trim() ?? '';
    if (!email) {
      this.newsletterError = 'Veuillez renseigner une adresse e-mail valide.';
      return;
    }

    const firstName = (this.newsletterForm['firstName'] ?? this.newsletterForm['name'] ?? '').trim();
    this.newsletterSubmitting = true;
    this.newsletterError = '';
    this.api.post<ApiResponse<unknown>>(API_ROUTES.public.newsletter, {
      email,
      ...(firstName ? { firstName } : {}),
      consent: true
    })
      .pipe(finalize(() => {
        this.newsletterSubmitting = false;
        this.changeDetectorRef.markForCheck();
      }))
      .subscribe({
        next: () => {
          this.newsletterSubmittedEmail = email;
          this.newsletterSubmitted = true;
          this.changeDetectorRef.markForCheck();
        },
        error: (error: { error?: { message?: string | string[] } }) => {
          const message = error.error?.message;
          this.newsletterError = Array.isArray(message)
            ? message.join(' ')
            : message ?? 'Impossible de confirmer votre inscription. Veuillez réessayer.';
          this.changeDetectorRef.markForCheck();
        }
      });
  }

  formatEventDay(value: string): string {
    const date = this.parseEventDate(value);
    return date
      ? new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(date)
      : 'À confirmer';
  }

  /** Charge les 3 prochains événements depuis l'API pour la section home. */
  private loadEvents(): void {
    this.api.get<ApiResponse<EventListData>>(API_ROUTES.public.events)
      .pipe(finalize(() => {
        this.isLoadingEvents = false;
        this.changeDetectorRef.markForCheck();
      }))
      .subscribe({
        next: (response) => {
          this.events = response.data?.items?.slice(0, 3) ?? [];
          this.changeDetectorRef.markForCheck();
        },
        error: () => {
          this.hasEventsError = true;
          this.changeDetectorRef.markForCheck();
        }
      });
  }

  private loadPartners(): void {
    this.api.get<ApiResponse<{ items: Partner[] } | Partner[]>>(API_ROUTES.public.partners)
      .pipe(finalize(() => {
        this.isLoadingPartners = false;
        this.changeDetectorRef.markForCheck();
      }))
      .subscribe({
        next: (response) => {
          const data = response.data;
          this.partners = Array.isArray(data) ? data : data.items ?? [];
          this.partnerLogoColumns = this.createPartnerLogoColumns(this.partners);
          this.changeDetectorRef.markForCheck();
        },
        error: () => {
          this.hasPartnersError = true;
          this.changeDetectorRef.markForCheck();
        }
      });
  }

  private createPartnerLogoColumns(partners: Partner[]): Partner[][] {
    const columns: Partner[][] = [[], [], []];
    partners
      .filter((partner) => partner.logoUrl)
      .forEach((partner, index) => columns[index % columns.length].push(partner));
    return columns.filter((column) => column.length > 0);
  }

  trackByPartner(_index: number, partner: Partner): string {
    return partner.id;
  }

  partnerInitial(name: string): string {
    return name.trim().slice(0, 2).toUpperCase();
  }

  /** Parse une date ISO et retourne null si invalide. */
  private parseEventDate(value: string): Date | null {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
}