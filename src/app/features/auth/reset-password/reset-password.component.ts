import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { API_ROUTES } from '../../../core/constants/api-routes';
import { ApiService } from '../../../core/http/api.service';
import { apiErrorMessage } from '../../../core/utils/api-error';

function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const confirmation = group.get('confirmation')?.value;
  return password && confirmation && password !== confirmation ? { mismatch: true } : null;
}

/**
 * Réinitialisation du mot de passe à partir du token reçu par e-mail.
 * Le token est lu dans le query param `token` (ou le fragment `#token=...`).
 */
@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './reset-password.component.html',
  styleUrl: '../auth-pages.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ResetPasswordComponent {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);

  readonly submitting = signal(false);
  readonly success = signal(false);
  readonly error = signal('');
  readonly token = this.readToken();

  readonly form = this.fb.nonNullable.group({
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(128)]],
    confirmation: ['', [Validators.required]]
  }, { validators: passwordsMatch });

  submit(): void {
    if (this.submitting()) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    if (!this.token) {
      this.error.set('Lien de réinitialisation invalide ou incomplet. Demandez un nouveau lien.');
      return;
    }

    this.submitting.set(true);
    this.error.set('');

    this.api.post<unknown>(API_ROUTES.auth.resetPassword, {
      token: this.token,
      password: this.form.getRawValue().password
    }).subscribe({
      next: () => {
        this.submitting.set(false);
        this.success.set(true);
      },
      error: (err) => {
        this.submitting.set(false);
        this.error.set(apiErrorMessage(err, 'Le lien est invalide ou expiré. Demandez un nouveau lien.'));
      }
    });
  }

  private readToken(): string {
    const queryToken = this.route.snapshot.queryParamMap.get('token');
    if (queryToken) return queryToken;
    const fragment = this.route.snapshot.fragment ?? '';
    const match = /(?:^|&)token=([^&]+)/.exec(fragment);
    return match ? decodeURIComponent(match[1]) : '';
  }
}
