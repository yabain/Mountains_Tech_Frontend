import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, input, output } from '@angular/core';
import { animate, style, transition, trigger } from '@angular/animations';

export type AlertVariant = 'info' | 'success' | 'warning' | 'error';
export type AlertSize = 'small' | 'medium' | 'large';

/**
 * Composant alerte réutilisable (info, success, warning, error).
 * Supporte la fermeture manuelle (dismissed) et la fermeture automatique après un délai (autoClosed).
 * Utilise les signals Angular (input/output) et effect pour gérer le timer d'auto-fermeture.
 */
@Component({
  selector: 'app-alert',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './alert.component.html',
  styleUrl: './alert.component.scss',
  animations: [
    trigger('alertAnimation', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateX(32px) scale(0.96)' }),
        animate('240ms cubic-bezier(0.22, 1, 0.36, 1)', style({ opacity: 1, transform: 'translateX(0) scale(1)' }))
      ]),
      transition(':leave', [
        animate('180ms ease-in', style({
          opacity: 0,
          transform: 'translateX(32px) scale(0.96)',
          height: '0',
          marginTop: '0',
          marginBottom: '0'
        }))
      ])
    ])
  ],
  host: {
    '[@alertAnimation]': ''
  },
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AlertComponent {
  /** Variant of the alert (info, success, warning, error) */
  variant = input<AlertVariant>('info');

  /** Size of the alert */
  size = input<AlertSize>('medium');

  /** Automatically hide after specified milliseconds */
  autoHide = input<number | null>(null);

  /** Title of the alert */
  title = input<string>('');

  /** Message/content of the alert */
  message = input<string>('');

  /** Whether the alert is dismissible */
  dismissible = input<boolean>(true);

  /** Emitted when the user dismisses the alert */
  dismissed = output<void>();

  /** Emitted when the alert is auto-hidden */
  autoClosed = output<void>();

  private hideTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    effect((onCleanup) => {
      const duration = this.autoHide();
      if (duration === null || duration <= 0) {
        return;
      }

      this.hideTimeout = setTimeout(() => {
        this.autoClosed.emit();
        this.hideTimeout = null;
      }, duration);

      onCleanup(() => this.clearHideTimeout());
    });
  }

  /** Dismiss the alert */
  dismiss(): void {
    this.dismissed.emit();
    this.clearHideTimeout();
  }

  /** Clear any pending auto-hide timeout */
  private clearHideTimeout(): void {
    if (this.hideTimeout !== null) {
      clearTimeout(this.hideTimeout);
      this.hideTimeout = null;
    }
  }
}

