import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/http/api.service';
import { apiErrorMessage } from '../../../core/utils/api-error';
import { inject } from '@angular/core';

/**
 * Page d'abonnement à la newsletter.
 * Utilise des signals Angular pour gérer l'état (soumission, chargement, erreur).
 * Valide l'email et le consentement avant d'envoyer la requête.
 */
@Component({
  selector: 'app-newsletter-subscription',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './newsletter-subscription.component.html',
  styleUrl: './newsletter-subscription.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class NewsletterSubscriptionComponent {
  private readonly api = inject(ApiService);
  readonly submitted = signal(false);
  readonly submitting = signal(false);
  readonly error = signal('');
  readonly detailsOpen = signal(false);
  readonly form = { email: '', firstName: '', consent: false };

  toggleDetails(): void {
    this.detailsOpen.update((open) => !open);
  }

  subscribe(): void {
    if (this.submitting() || this.submitted()) return;
    this.error.set('');
    const email = this.form.email.trim();
    if (!email || !this.form.consent) {
      this.error.set('Renseignez une adresse e-mail et acceptez de recevoir la newsletter.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      this.error.set('Saisissez une adresse e-mail valide (254 caractères maximum).');
      return;
    }

    this.submitting.set(true);
    this.api.post('/public/newsletter/subscriptions', {
      email,
      firstName: this.form.firstName.trim() || undefined,
      consent: this.form.consent
    }).subscribe({
      next: () => {
        this.submitting.set(false);
        this.submitted.set(true);
      },
      error: (error: unknown) => {
        this.submitting.set(false);
        this.error.set(apiErrorMessage(error, 'Impossible de traiter votre inscription. Veuillez réessayer.'));
      }
    });
  }
}
