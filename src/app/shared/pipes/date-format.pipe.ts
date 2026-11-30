import { Pipe, PipeTransform } from '@angular/core';

/**
 * Pipe de formatage de date en français (fr-FR par défaut).
 * Accepte une chaîne ISO, un objet Date ou null/undefined.
 * Retourne une chaîne vide si la valeur est absente.
 */
@Pipe({
  name: 'dateFormat'
})
export class DateFormatPipe implements PipeTransform {
  transform(value: string | Date | null | undefined, locale = 'fr-FR'): string {
    if (!value) {
      return '';
    }

    return new Date(value).toLocaleDateString(locale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }
}
