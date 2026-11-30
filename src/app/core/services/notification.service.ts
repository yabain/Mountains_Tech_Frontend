import { Injectable, signal } from '@angular/core';

export type NotificationVariant = 'success' | 'error' | 'info' | 'warning';

export interface AppNotification {
  id: number;
  variant: NotificationVariant;
  message: string;
  duration: number;
}

/**
 * Service global de notifications toast.
 * Expose un signal Angular (notifications) que les composants écoutent pour afficher les messages.
 * Chaque notification a un identifiant unique, un type et une durée d'affichage.
 */
@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  /** Liste réactive des notifications actives. */
  readonly notifications = signal<readonly AppNotification[]>([]);
  /** Compteur auto-incrémenté pour générer des IDs uniques. */
  private nextId = 0;

  success(message: string): void {
    this.add('success', message, 5000);
  }

  error(message: string): void {
    this.add('error', message, 7000);
  }

  info(message: string): void {
    this.add('info', message, 5000);
  }

  warning(message: string): void {
    this.add('warning', message, 6000);
  }

  /** Supprime une notification par son identifiant. */
  dismiss(id: number): void {
    this.notifications.update((notifications) => notifications.filter((notification) => notification.id !== id));
  }

  /** Crée et ajoute une notification à la liste. */
  private add(variant: NotificationVariant, message: string, duration: number): void {
    this.notifications.update((notifications) => [
      ...notifications,
      { id: this.nextId++, variant, message, duration }
    ]);
  }
}
