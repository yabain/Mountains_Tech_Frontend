import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ConsentService } from '../../../core/services/consent.service';

/**
 * Bandeau de consentement aux cookies de mesure d'audience.
 * Affiché tant que l'utilisateur n'a pas choisi. Le refus est aussi simple que l'acceptation.
 */
@Component({
  selector: 'app-cookie-banner',
  standalone: true,
  imports: [RouterLink],
  template: `
    @if (consent.needsChoice()) {
      <aside class="cookie-banner" role="dialog" aria-modal="false" aria-labelledby="cookie-banner-title">
        <div class="cookie-banner__content">
          <h2 id="cookie-banner-title">Votre vie privée</h2>
          <p>
            Nous utilisons une mesure d'audience interne pour comprendre l'utilisation du site.
            Aucune donnée n'est envoyée avant votre accord. Vous pouvez refuser sans perdre l'accès au site.
            <a routerLink="/politique-confidentialite">En savoir plus</a>
          </p>
        </div>
        <div class="cookie-banner__actions">
          <button type="button" class="cookie-banner__refuse" (click)="consent.refuse()">Refuser</button>
          <button type="button" class="cookie-banner__accept" (click)="consent.accept()">Accepter</button>
        </div>
      </aside>
    }
  `,
  styles: [`
    .cookie-banner {
      position: fixed;
      z-index: 1100;
      right: 1rem;
      bottom: 1rem;
      left: 1rem;
      display: flex;
      gap: 1rem;
      align-items: flex-end;
      justify-content: space-between;
      flex-wrap: wrap;
      max-width: 960px;
      margin: 0 auto;
      padding: 1rem 1.25rem;
      border: 1px solid #d8e1e9;
      border-radius: 14px;
      background: #fff;
      color: #172838;
      box-shadow: 0 18px 40px rgba(15, 23, 42, 0.18);
    }
    .cookie-banner__content { flex: 1 1 420px; }
    .cookie-banner h2 { margin: 0 0 .35rem; font-size: 1rem; color: #00447e; }
    .cookie-banner p { margin: 0; font-size: .85rem; line-height: 1.55; color: #475569; }
    .cookie-banner a { color: #00447e; font-weight: 700; }
    .cookie-banner__actions { display: flex; gap: .5rem; }
    .cookie-banner button {
      min-height: 40px;
      padding: 0 .95rem;
      border-radius: 999px;
      border: 1px solid #00447e;
      font: inherit;
      font-size: .85rem;
      font-weight: 700;
      cursor: pointer;
    }
    .cookie-banner__refuse { background: #fff; color: #00447e; }
    .cookie-banner__accept { background: #00447e; color: #fff; }
    .cookie-banner button:focus-visible { outline: 3px solid #f5b301; outline-offset: 2px; }
    @media (max-width: 640px) {
      .cookie-banner { align-items: stretch; }
      .cookie-banner__actions { justify-content: flex-end; }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CookieBannerComponent {
  readonly consent = inject(ConsentService);
}
