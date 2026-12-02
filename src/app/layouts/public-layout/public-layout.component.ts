import { ChangeDetectionStrategy, Component } from '@angular/core';
import { pageTransitionAnimation } from '../../core/animations/scroll-reveal.animation';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from '../../shared/components/header/header.component';
import { FooterComponent } from '../../shared/components/footer/footer.component';

/**
 * Layout public de l'application.
 * Enveloppe toutes les pages publiques avec le header et le footer.
 * Déclenche une animation de transition (fondu + glissement) à chaque changement de page.
 */
/**
 * Layout public de l'application.
 * Enveloppe toutes les pages publiques avec le header et le footer.
 * Déclenche une animation de transition (fondu + glissement) à chaque changement de page.
 */
@Component({
  selector: 'app-public-layout',
  standalone: true,
  imports: [RouterOutlet, HeaderComponent, FooterComponent],
  templateUrl: './public-layout.component.html',
  styleUrl: './public-layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [pageTransitionAnimation]
})
export class PublicLayoutComponent {}
