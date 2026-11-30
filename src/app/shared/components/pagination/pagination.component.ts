import { ChangeDetectionStrategy, Component, Input, Output, EventEmitter } from '@angular/core';

/**
 * Composant de pagination réutilisable.
 * Reçoit la page courante, le nombre total de pages et les options de taille de page.
 * Émet des événements vers le composant parent pour changer de page ou de taille.
 */
@Component({
  selector: 'app-pagination',
  standalone: true,
  templateUrl: './pagination.component.html',
  styleUrl: './pagination.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PaginationComponent {
  @Input() currentPage = 1;
  @Input() totalPages = 1;
  @Input() pageSizeOptions: number[] = [10, 25, 50, 100];
  @Output() pageSizeChange = new EventEmitter<number>();
  @Output() prevPageClick = new EventEmitter<void>();
  @Output() nextPageClick = new EventEmitter<void>();

  onPageSizeChange(value: string): void {
    this.pageSizeChange.emit(Number(value));
  }

  prevPage(): void {
    this.prevPageClick.emit();
  }

  nextPage(): void {
    this.nextPageClick.emit();
  }
}