import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { environment } from '../../../environments/environment';

interface PageMeta {
  title: string;
  description: string;
  noindex?: boolean;
}

const DEFAULT_META: PageMeta = {
  title: 'Communauté tech de Bangangté',
  description: 'Découvrez les activités, projets, événements et hackathons de MountainsTech, la communauté tech de Bangangté.'
};

const PAGE_META: { pattern: RegExp; meta: PageMeta }[] = [
  { pattern: /^\/$/, meta: { title: 'Communauté tech de Bangangté', description: DEFAULT_META.description } },
  { pattern: /^\/about$/, meta: { title: 'À propos', description: 'Découvrez la mission, les valeurs et l’équipe de MountainsTech.' } },
  { pattern: /^\/membres$/, meta: { title: 'Membres', description: 'Rencontrez les membres et partenaires de la communauté MountainsTech.' } },
  { pattern: /^\/membres\/[^/]+$/, meta: { title: 'Profil membre', description: 'Profil d’un membre de la communauté MountainsTech.' } },
  { pattern: /^\/activites$/, meta: { title: 'Activités', description: 'Ateliers, formations et rencontres organisés par MountainsTech.' } },
  { pattern: /^\/activites\/[^/]+$/, meta: { title: 'Activité', description: 'Détail d’une activité MountainsTech.' } },
  { pattern: /^\/evenements$/, meta: { title: 'Événements', description: 'Agenda des événements tech de MountainsTech à Bangangté.' } },
  { pattern: /^\/evenements\/[^/]+$/, meta: { title: 'Événement', description: 'Détail d’un événement MountainsTech et inscription en ligne.' } },
  { pattern: /^\/projets$/, meta: { title: 'Projets', description: 'Les projets portés par les membres de MountainsTech.' } },
  { pattern: /^\/projets\/[^/]+$/, meta: { title: 'Projet', description: 'Découvrez un projet de la communauté MountainsTech.' } },
  { pattern: /^\/hackathons$/, meta: { title: 'Hackathons', description: 'Hackathons et compétitions organisés par MountainsTech.' } },
  { pattern: /^\/hackathons\/[^/]+$/, meta: { title: 'Hackathon', description: 'Détail d’un hackathon MountainsTech et inscription des équipes.' } },
  { pattern: /^\/partenaires$/, meta: { title: 'Partenaires', description: 'Les partenaires qui soutiennent MountainsTech.' } },
  { pattern: /^\/contact$/, meta: { title: 'Contact', description: 'Contactez l’équipe MountainsTech pour toute question ou collaboration.' } },
  { pattern: /^\/newsletter$/, meta: { title: 'Newsletter', description: 'Abonnez-vous à la newsletter de MountainsTech.' } },
  { pattern: /^\/mentions-legales$/, meta: { title: 'Mentions légales', description: 'Mentions légales du site MountainsTech.' } },
  { pattern: /^\/politique-confidentialite$/, meta: { title: 'Politique de confidentialité', description: 'Comment MountainsTech protège vos données personnelles.' } },
  { pattern: /^\/(login|dashboard|mot-de-passe-oublie|reinitialiser-mot-de-passe)/, meta: { title: 'Espace privé', description: 'Accès réservé.', noindex: true } }
];

/**
 * Met à jour le titre, la meta description, les balises Open Graph/Twitter
 * et l'URL canonique à chaque navigation. Fonctionne côté navigateur et SSR.
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);

  constructor() {
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => this.apply(event.urlAfterRedirects));

    this.apply(this.router.url);
  }

  private apply(url: string): void {
    const path = (url.split(/[?#]/, 1)[0] || '/').replace(/\/+$/, '') || '/';
    const meta = this.resolve(path);
    const fullTitle = `MountainsTech — ${meta.title}`;

    this.title.setTitle(fullTitle);
    this.setMeta('description', meta.description);
    this.setMeta('robots', meta.noindex ? 'noindex, nofollow' : 'index, follow');

    this.setProperty('og:title', fullTitle);
    this.setProperty('og:description', meta.description);
    this.setProperty('og:type', 'website');
    this.setProperty('og:site_name', 'MountainsTech');
    this.setProperty('og:locale', 'fr_FR');
    this.setProperty('og:url', this.canonicalUrl(path));
    this.setProperty('og:image', `${environment.siteUrl}/logoMountainsTech/android-chrome-512x512.png`);

    this.setMeta('twitter:card', 'summary_large_image');
    this.setMeta('twitter:title', fullTitle);
    this.setMeta('twitter:description', meta.description);
    this.setMeta('twitter:image', `${environment.siteUrl}/logoMountainsTech/android-chrome-512x512.png`);

    this.setCanonical(this.canonicalUrl(path));
  }

  private resolve(path: string): PageMeta {
    const match = PAGE_META.find((entry) => entry.pattern.test(path));
    if (match) return match.meta;
    return { title: 'Page introuvable', description: DEFAULT_META.description, noindex: true };
  }

  private canonicalUrl(path: string): string {
    const base = (environment.siteUrl || (isPlatformBrowser(this.platformId) ? this.document.location?.origin : '') || '').replace(/\/+$/, '');
    return `${base}${path === '/' ? '' : path}` || '/';
  }

  private setMeta(name: string, content: string): void {
    this.meta.updateTag({ name, content });
  }

  private setProperty(property: string, content: string): void {
    this.meta.updateTag({ property, content });
  }

  private setCanonical(href: string): void {
    let link = this.document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', href);
  }
}
