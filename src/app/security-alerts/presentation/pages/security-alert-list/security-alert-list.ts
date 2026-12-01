import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { TranslatePipe } from '@ngx-translate/core';

import { CanDirective } from '../../../../iam/presentation/directives/can.directive';
import { LanguageService } from '../../../../shared/infrastructure/language.service';
import { SecurityAlertsStore } from '../../../application/security-alerts.store';
import {
  SecurityAlert,
  SecurityAlertFilters,
  SecurityAlertSeverity,
  SecurityAlertStatus
} from '../../../domain/model/security-alert.entity';

type AlertActionKind = 'reconcile' | 'falseAlarm';

interface ActiveAlertAction {
  alert: SecurityAlert;
  kind: AlertActionKind;
}

@Component({
  selector: 'app-security-alert-list',
  imports: [DatePipe, TranslatePipe, CanDirective],
  templateUrl: './security-alert-list.html',
  styleUrl: './security-alert-list.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SecurityAlertList implements OnInit {
  protected readonly store = inject(SecurityAlertsStore);
  protected readonly language = inject(LanguageService);

  protected readonly search = signal('');
  protected readonly status = signal<'' | SecurityAlertStatus>('');
  protected readonly severity = signal<'' | SecurityAlertSeverity>('');
  protected readonly warehouseId = signal('');

  protected readonly activeAction = signal<ActiveAlertAction | null>(null);
  protected readonly justification = signal('');
  protected readonly actionLoading = signal(false);
  protected readonly formError = signal<string | null>(null);
  /** Confirmation shown after an alert is closed (translation key). */
  protected readonly successMessage = signal<string | null>(null);

  protected readonly visibleAlerts = computed(() => {
    const term = this.search().trim().toLowerCase();

    return this.store.alerts().filter(alert => {
      if (!term) {
        return true;
      }

      return [
        alert.message,
        alert.alertType,
        String(alert.id),
        String(alert.warehouseId)
      ].some(value => value.toLowerCase().includes(term));
    });
  });

  ngOnInit(): void {
    this.applyFilters();
  }

  protected applyFilters(): void {
    const filters: SecurityAlertFilters = {};
    const selectedStatus = this.status();
    const selectedSeverity = this.severity();
    const warehouse = Number(this.warehouseId());

    if (selectedStatus) {
      filters.status = selectedStatus;
    }

    if (selectedSeverity) {
      filters.severity = selectedSeverity;
    }

    if (this.warehouseId().trim() && Number.isInteger(warehouse) && warehouse > 0) {
      filters.warehouseId = warehouse;
    }

    this.store.load(filters);
  }

  protected clearFilters(): void {
    this.search.set('');
    this.status.set('');
    this.severity.set('');
    this.warehouseId.set('');
    this.applyFilters();
  }

  protected openAction(alert: SecurityAlert, kind: AlertActionKind): void {
    this.activeAction.set({ alert, kind });
    this.justification.set('');
    this.formError.set(null);
    this.successMessage.set(null);
  }

  protected closeAction(): void {
    if (this.actionLoading()) {
      return;
    }

    this.activeAction.set(null);
    this.justification.set('');
    this.formError.set(null);
  }

  protected submitAction(): void {
    const action = this.activeAction();
    if (!action || this.actionLoading()) {
      return;
    }

    const reason = this.justification().trim();

    if (action.kind === 'falseAlarm' && !reason) {
      this.formError.set('securityAlerts.validation.justificationRequired');
      return;
    }

    if (reason.length > 300) {
      this.formError.set('securityAlerts.validation.justificationTooLong');
      return;
    }

    this.formError.set(null);
    this.actionLoading.set(true);

    const request = action.kind === 'reconcile'
      ? this.store.reconcile(action.alert.id, reason)
      : this.store.markFalseAlarm(action.alert.id, reason);

    request
      .pipe(finalize(() => this.actionLoading.set(false)))
      .subscribe({
        next: () => {
          this.activeAction.set(null);
          this.justification.set('');
          this.successMessage.set(action.kind === 'reconcile'
            ? 'securityAlerts.success.reconcile'
            : 'securityAlerts.success.falseAlarm');
          this.applyFilters();
        },
        error: (error: unknown) => {
          this.formError.set(this.actionErrorKey(error));
          // 404/409: the alert changed or is no longer visible; refresh so the list shows its real state.
          const status = error instanceof HttpErrorResponse ? error.status : -1;
          if (status === 404 || status === 409) {
            this.applyFilters();
          }
        }
      });
  }

  /** Message for each HTTP status of the close actions; only 403 is a permission problem. */
  private actionErrorKey(error: unknown): string {
    const status = error instanceof HttpErrorResponse ? error.status : -1;
    switch (status) {
      case 400: return 'securityAlerts.errors.invalid';
      case 401:
      case 403: return 'securityAlerts.errors.forbidden';
      case 404: return 'securityAlerts.errors.notFound';
      case 409: return 'securityAlerts.errors.alreadyResolved';
      case 0: return 'securityAlerts.errors.unreachable';
      default: return 'securityAlerts.errors.action';
    }
  }
}