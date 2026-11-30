import { Pipe, PipeTransform } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

/**
 * Pipe qui contourne la sanitisation HTML d'Angular.
 * À utiliser UNIQUEMENT pour du contenu HTML de confiance provenant du backend
 * (ex: contenu rédigé par un éditeur admin). Ne jamais l'utiliser sur des entrées utilisateur.
 */
@Pipe({
  name: 'safeHtml'
})
export class SafeHtmlPipe implements PipeTransform {
  constructor(private readonly sanitizer: DomSanitizer) {}

  transform(value: string): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(value);
  }
}
