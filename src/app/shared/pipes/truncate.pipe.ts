import { Pipe, PipeTransform } from '@angular/core';

/**
 * Pipe qui tronque un texte à une longueur maximale.
 * @param limit Nombre de caractères maximum (défaut : 50)
 * @param suffix Suffixe ajouté après la coupure (défaut : '...')
 */
@Pipe({
  name: 'truncate'
})
export class TruncatePipe implements PipeTransform {
  transform(value: string, limit = 50, suffix = '...'): string {
    if (!value) {
      return '';
    }

    return value.length > limit ? `${value.slice(0, limit)}${suffix}` : value;
  }
}
