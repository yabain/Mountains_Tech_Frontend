import { ErrorHandler, Injectable, inject } from '@angular/core';
import { MonitoringService } from '../services/monitoring.service';

/**
 * Gestionnaire global des erreurs Angular non capturées.
 * Délègue la remontée au MonitoringService (console en dev, endpoint en prod).
 */
@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private readonly monitoring = inject(MonitoringService);

  handleError(error: unknown): void {
    this.monitoring.captureException(error, { source: 'angular-error-handler' });
  }
}
