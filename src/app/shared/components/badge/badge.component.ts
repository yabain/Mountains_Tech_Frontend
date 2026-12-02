import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

/**
 * Composant badge réutilisable pour afficher un statut ou une étiquette colorée.
 * Variantes disponibles : neutral, success, warning, danger.
 */
@Component({
  selector: 'app-badge',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './badge.component.html',
  styleUrl: './badge.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BadgeComponent {
  @Input() text = 'Badge';
  @Input() tone: 'neutral' | 'success' | 'warning' | 'danger' = 'neutral';
}
