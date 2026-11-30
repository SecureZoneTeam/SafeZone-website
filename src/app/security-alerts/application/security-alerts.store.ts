import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, finalize, tap } from 'rxjs';

import {
  SecurityAlert,
  SecurityAlertFilters
} from '../domain/model/security-alert.entity';
import { SecurityAlertsApiEndpoint } from '../infrastructure/security-alerts-api.endpoint';

/** Application state and operations for security alerts. */
@Injectable({ providedIn: 'root' })
export class SecurityAlertsStore {
  private readonly api = inject(SecurityAlertsApiEndpoint);

  private readonly alertsSignal = signal<SecurityAlert[]>([]);
  private readonly loadingSignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);

  readonly alerts = this.alertsSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();

  readonly openCount = computed(() =>
    this.alertsSignal().filter(alert => alert.status === 'OPEN').length
  );

  readonly criticalCount = computed(() =>
    this.alertsSignal().filter(
      alert => alert.status === 'OPEN' && alert.severity === 'CRITICAL'
    ).length
  );

  readonly attendedCount = computed(() =>
    this.alertsSignal().filter(alert => alert.status !== 'OPEN').length
  );

  load(filters: SecurityAlertFilters = {}): void {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    this.api.getAll(filters)
      .pipe(finalize(() => this.loadingSignal.set(false)))
      .subscribe({
        next: alerts => this.alertsSignal.set(alerts),
        error: () => this.errorSignal.set('securityAlerts.errors.load')
      });
  }

  reconcile(id: number, justification: string): Observable<SecurityAlert> {
    return this.api.reconcile(id, justification).pipe(
      tap(updated => this.replaceAlert(updated))
    );
  }

  markFalseAlarm(id: number, justification: string): Observable<SecurityAlert> {
    return this.api.markFalseAlarm(id, justification).pipe(
      tap(updated => this.replaceAlert(updated))
    );
  }

  private replaceAlert(updated: SecurityAlert): void {
    this.alertsSignal.update(current =>
      current.map(alert => alert.id === updated.id ? updated : alert)
    );
  }
}