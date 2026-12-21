import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

export type ContentSkeletonVariant = 'cards' | 'table' | 'media' | 'chart' | 'form';

@Component({
  selector: 'app-content-skeleton',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="content-skeleton"
      [ngClass]="'content-skeleton--' + variant"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Chargement du contenu"
    >
      <span class="content-skeleton__sr-only">Chargement du contenu…</span>

      @if (variant === 'cards') {
        <div class="content-skeleton__card-grid" aria-hidden="true">
          @for (item of items; track item) {
            <article class="content-skeleton__card">
              <span class="content-skeleton__block content-skeleton__media"></span>
              <span class="content-skeleton__block content-skeleton__line content-skeleton__line--short"></span>
              <span class="content-skeleton__block content-skeleton__line content-skeleton__line--title"></span>
              <span class="content-skeleton__block content-skeleton__line"></span>
              <span class="content-skeleton__block content-skeleton__line content-skeleton__line--medium"></span>
            </article>
          }
        </div>
      } @else if (variant === 'table') {
        <div class="content-skeleton__table-wrap" aria-hidden="true">
          <table>
            <thead>
              <tr>
                @for (column of columnItems; track column) {
                  <th><span class="content-skeleton__block content-skeleton__line"></span></th>
                }
              </tr>
            </thead>
            <tbody>
              @for (item of items; track item) {
                <tr>
                  @for (column of columnItems; track column) {
                    <td>
                      @if (mediaColumn && column === 0) {
                        <span class="content-skeleton__block content-skeleton__table-cell content-skeleton__table-cell--media"></span>
                      } @else {
                        <span class="content-skeleton__block content-skeleton__table-cell"></span>
                      }
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else if (variant === 'media') {
        <div class="content-skeleton__media-grid" aria-hidden="true">
          @for (item of items; track item) {
            <span class="content-skeleton__block content-skeleton__media-tile"></span>
          }
        </div>
      } @else if (variant === 'chart') {
        <div class="content-skeleton__chart" aria-hidden="true">
          <div class="content-skeleton__chart-summary">
            <span class="content-skeleton__block content-skeleton__chart-value"></span>
            <span class="content-skeleton__block content-skeleton__chart-caption"></span>
          </div>
          <div class="content-skeleton__chart-plot">
            @for (item of items; track item) {
              <span class="content-skeleton__block content-skeleton__chart-bar"></span>
            }
          </div>
        </div>
      } @else {
        <div class="content-skeleton__form" aria-hidden="true">
          @for (item of items; track item) {
            <div class="content-skeleton__form-field">
              <span class="content-skeleton__block content-skeleton__form-label"></span>
              <span class="content-skeleton__block content-skeleton__form-control"></span>
            </div>
          }
        </div>
      }
    </div>
  `,
  styleUrl: './content-skeleton.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ContentSkeletonComponent {
  @Input() variant: ContentSkeletonVariant = 'cards';
  @Input() count = 6;
  @Input() columns = 5;
  @Input() mediaColumn = false;

  get items(): number[] {
    return Array.from({ length: Math.max(1, Math.min(12, this.count)) }, (_, index) => index);
  }

  get columnItems(): number[] {
    return Array.from({ length: Math.max(2, Math.min(8, this.columns)) }, (_, index) => index);
  }
}
