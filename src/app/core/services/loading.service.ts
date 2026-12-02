import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

/**
 * Service global de gestion de l'état de chargement.
 * Utilisé par le LoadingInterceptor pour signaler qu'une requête HTTP est en cours.
 * Les composants peuvent s'abonner à isLoading$ pour afficher un indicateur.
 */
@Injectable({
  providedIn: 'root'
})
export class LoadingService {
  /** Émet true quand au moins une requête est en cours, false sinon. */
  readonly isLoading$ = new BehaviorSubject(false);

  show(): void {
    this.isLoading$.next(true);
  }

  hide(): void {
    this.isLoading$.next(false);
  }

  toggle(value: boolean): void {
    this.isLoading$.next(value);
  }
}
