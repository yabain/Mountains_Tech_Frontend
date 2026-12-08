import { footerRevealAnimation } from '../../../core/animations/scroll-reveal.animation';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

/**
 * Footer du site public.
 * Déclenche une animation d'apparition (stagger) quand il entre dans le viewport,
 * via un IntersectionObserver. L'animation est désactivée si l'utilisateur
 * préfère les mouvements réduits (prefers-reduced-motion).
 */
/**
 * Footer du site public.
 * Déclenche une animation d'apparition (stagger) quand il entre dans le viewport,
 * via un IntersectionObserver. L'animation est désactivée si l'utilisateur
 * préfère les mouvements réduits (prefers-reduced-motion).
 */
@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.scss',
  animations: [footerRevealAnimation],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class FooterComponent implements OnDestroy {
  footerVisible = false;
  readonly prefersReducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private footerObserver?: IntersectionObserver;

  /** Observe l'élément footer pour déclencher l'animation au scroll. Se déconnecte après la première intersection. */
  @ViewChild('footerElement')
  set footerElement(element: ElementRef<HTMLElement> | undefined) {
    this.footerObserver?.disconnect();
    if (!element) {
      return;
    }

    if (this.prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
      this.footerVisible = true;
      return;
    }

    this.footerObserver = new IntersectionObserver((entries, observer) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        this.footerVisible = true;
        observer.disconnect();
        this.changeDetectorRef.markForCheck();
      }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    this.footerObserver.observe(element.nativeElement);
  }

  constructor(private changeDetectorRef: ChangeDetectorRef) {}

  ngOnDestroy(): void {
    this.footerObserver?.disconnect();
  }
}
