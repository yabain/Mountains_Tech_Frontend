import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, HostListener, inject, PLATFORM_ID, signal } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs/operators';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

/**
 * Header de navigation principal du site public.
 * Gère l'effet de scroll (transparent sur la home, opaque ailleurs),
 * l'ouverture/fermeture du menu mobile et la fermeture via la touche Escape.
 * Compatible SSR : les accès à window sont protégés par isPlatformBrowser.
 */
@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, TranslatePipe],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HeaderComponent {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly translate = inject(TranslateService);
  readonly isScrolled$ = new BehaviorSubject(false);
  readonly isHomePage$ = new BehaviorSubject(false);
  readonly isMenuOpen$ = new BehaviorSubject(false);
  readonly currentLang = signal<'fr' | 'en'>('fr');

  constructor(private router: Router) {
    this.updateHomePageState(this.router.url);

    if (isPlatformBrowser(this.platformId)) {
      const stored = localStorage.getItem('mt_lang');
      if (stored === 'en') {
        this.currentLang.set('en');
        this.translate.use('en');
      }
    }

    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event: NavigationEnd) => {
        this.updateHomePageState(event.urlAfterRedirects);
        this.isMenuOpen$.next(false);
      });
  }

  toggleLanguage(): void {
    const next = this.currentLang() === 'fr' ? 'en' : 'fr';
    this.currentLang.set(next);
    this.translate.use(next);
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem('mt_lang', next);
    }
  }

  @HostListener('window:scroll')
  onWindowScroll(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.isScrolled$.next(this.isHomePage$.value && window.scrollY > 10);
    }
  }

  toggleMenu(): void {
    this.isMenuOpen$.next(!this.isMenuOpen$.value);
  }

  @HostListener('document:keydown.escape')
  closeMenu(): void {
    this.isMenuOpen$.next(false);
  }

  private updateHomePageState(url: string): void {
    const isHomePage = url === '/' || url === '/home';
    this.isHomePage$.next(isHomePage);

    if (!isHomePage) {
      this.isScrolled$.next(false);
      return;
    }

    this.isScrolled$.next(isPlatformBrowser(this.platformId) && window.scrollY > 10);
  }
}
