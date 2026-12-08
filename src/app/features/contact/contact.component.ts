import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { ApiService } from '../../core/http/api.service';
import { API_ROUTES } from '../../core/constants/api-routes';
import { ContactSubmission } from '../../core/models/contact.interface';
import { ApiResponse } from '../../core/models/api-response.interface';
import { NotificationService } from '../../core/services/notification.service';
import { apiErrorMessage } from '../../core/utils/api-error';

/**
 * Page de contact public.
 * Envoie un message à l'association via l'API. Affiche une confirmation ou une erreur.
 * Le consentement est recueilli explicitement via une case à cocher obligatoire.
 */
@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './contact.component.html',
  styleUrl: './contact.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ContactComponent {
  private readonly api = inject(ApiService);
  private readonly notification = inject(NotificationService);

  firstName = '';
  lastName = '';
  email = '';
  subject = '';
  message = '';
  consent = false;
  sent = false;
  sending = false;
  error = '';

  send(): void {
    if (this.sending) return;

    this.error = '';
    const name = `${this.firstName.trim()} ${this.lastName.trim()}`.trim();
    const email = this.email.trim();
    const subject = this.subject.trim();
    const message = this.message.trim();
    if (!name || !email || !subject || !message) {
      this.error = 'Renseignez votre nom, votre e-mail, le sujet et le message.';
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.error = 'Saisissez une adresse e-mail valide.';
      return;
    }
    if (!this.consent) {
      this.error = 'Vous devez accepter la politique de confidentialité pour envoyer votre message.';
      return;
    }

    const payload: ContactSubmission = {
      name,
      email,
      subject,
      message,
      consent: this.consent
    };

    this.sending = true;
    this.api.post<ApiResponse<{ messageId: string }>>(API_ROUTES.public.contact, payload)
      .pipe(finalize(() => this.sending = false))
      .subscribe({
        next: (response) => {
          if (response?.success !== true || !response.data?.messageId) {
            this.error = "Le serveur n'a pas confirmé la réception du message. Veuillez réessayer.";
            return;
          }
          this.sent = true;
          this.notification.success('Message envoyé avec succès.');
        },
        error: (error: unknown) => {
          this.error = apiErrorMessage(error, "Votre message n'a pas pu être envoyé. Veuillez réessayer.");
        }
      });
  }

  reset(): void {
    this.firstName = '';
    this.lastName = '';
    this.email = '';
    this.subject = '';
    this.message = '';
    this.consent = false;
    this.error = '';
    this.sent = false;
  }
}