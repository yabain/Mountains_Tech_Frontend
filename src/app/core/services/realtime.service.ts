import { Injectable, isDevMode, signal } from '@angular/core';
import { environment } from '../../../environments/environment';

export type RealtimeStatus = 'disabled' | 'connecting' | 'open' | 'closed';

/**
 * Client WebSocket temps réel, activé uniquement si `environment.wsUrl` est renseigné.
 *
 * Contrat backend attendu :
 * - endpoint: `environment.wsUrl` (ex: wss://api.exemple.com/ws)
 * - authentification: premier message `{ "type": "auth", "token": "<jwt>" }`
 *   ou cookie de session selon l'implémentation serveur.
 * - messages serveur: JSON libre, exposés via `messages`.
 *
 * Le service gère la reconnexion avec backoff exponentiel (max 30 s) et ne
 * tente jamais de se connecter côté SSR.
 */
@Injectable({ providedIn: 'root' })
export class RealtimeService {
  readonly status = signal<RealtimeStatus>('disabled');
  readonly messages = signal<readonly unknown[]>([]);

  private socket: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempt = 0;
  private manuallyClosed = false;

  get enabled(): boolean {
    return Boolean(environment.wsUrl) && typeof window !== 'undefined';
  }

  connect(): void {
    if (!this.enabled || this.socket) return;
    this.manuallyClosed = false;
    this.open();
  }

  disconnect(): void {
    this.manuallyClosed = true;
    this.clearReconnect();
    this.socket?.close();
    this.socket = null;
    this.status.set('closed');
  }

  send(payload: unknown): boolean {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) return false;
    this.socket.send(JSON.stringify(payload));
    return true;
  }

  private open(): void {
    this.status.set('connecting');
    try {
      const socket = new WebSocket(environment.wsUrl);
      this.socket = socket;

      socket.addEventListener('open', () => {
        this.reconnectAttempt = 0;
        this.status.set('open');
      });

      socket.addEventListener('message', (event) => {
        try {
          const parsed = JSON.parse(String(event.data)) as unknown;
          this.messages.update((messages) => [...messages.slice(-49), parsed]);
        } catch {
          this.messages.update((messages) => [...messages.slice(-49), event.data]);
        }
      });

      socket.addEventListener('close', () => {
        this.socket = null;
        this.status.set('closed');
        if (!this.manuallyClosed) this.scheduleReconnect();
      });

      socket.addEventListener('error', () => {
        if (isDevMode()) {
          console.warn('WebSocket error.');
        }
      });
    } catch (error) {
      this.socket = null;
      if (isDevMode()) console.warn('WebSocket connection failed.', error);
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect(): void {
    this.clearReconnect();
    const delay = Math.min(30_000, 1_000 * 2 ** this.reconnectAttempt);
    this.reconnectAttempt += 1;
    this.reconnectTimer = setTimeout(() => this.open(), delay);
  }

  private clearReconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }
}
