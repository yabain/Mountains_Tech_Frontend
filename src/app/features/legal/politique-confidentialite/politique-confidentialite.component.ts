import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ConsentService } from '../../../core/services/consent.service';

@Component({
  selector: 'app-politique-confidentialite',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './politique-confidentialite.component.html',
  styleUrl: './politique-confidentialite.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PolitiqueConfidentialiteComponent {
  private readonly consent = inject(ConsentService);

  /** Réaffiche le bandeau de consentement pour permettre de changer d'avis. */
  resetConsent(): void {
    this.consent.reset();
  }
}