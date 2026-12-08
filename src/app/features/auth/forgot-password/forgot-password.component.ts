import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { API_ROUTES } from '../../../core/constants/api-routes';
import { ApiService } from '../../../core/http/api.service';
import { apiErrorMessage } from '../../../core/utils/api-error';

/**
 * Demande de réinitialisation du mot de passe.
 * La réponse est volontairement générique pour ne pas révéler si un compte existe.
 */
@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './forgot-password.component.html',
  styleUrl: '../auth-pages.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ForgotPasswordComponent {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ApiService);

  readonly submitting = signal(false);
  readonly sent = signal(false);
  readonly error = signal('');

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]]
  });

  submit(): void {
    if (this.submitting()) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.submitting.set(true);
    this.error.set('');

    this.api.post<unknown>(API_ROUTES.auth.forgotPassword, {
      email: this.form.getRawValue().email.trim()
    }).subscribe({
      next: () => {
        this.submitting.set(false);
        this.sent.set(true);
      },
      error: (err) => {
        this.submitting.set(false);
        // On affiche tout de même un message générique pour éviter l'énumération de comptes.
        this.sent.set(true);
        this.error.set(apiErrorMessage(err, 'La demande n’a pas pu être envoyée. Réessayez plus tard.'));
      }
    });
  }
}
