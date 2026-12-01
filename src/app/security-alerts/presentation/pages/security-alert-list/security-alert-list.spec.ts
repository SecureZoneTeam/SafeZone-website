import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { TranslateModule } from '@ngx-translate/core';
import { of, throwError } from 'rxjs';

import { IamStore } from '../../../../iam/application/iam.store';
import { SecurityAlertsStore } from '../../../application/security-alerts.store';
import { SecurityAlert } from '../../../domain/model/security-alert.entity';
import { SecurityAlertList } from './security-alert-list';

const openAlert: SecurityAlert = {
  id: 5,
  warehouseId: 3,
  zoneId: null,
  physicalEventId: 41,
  alertType: 'UNAUTHORIZED_ACCESS',
  severity: 'CRITICAL',
  status: 'OPEN',
  message: 'Door opened outside the shift',
  raisedAt: '2026-11-30T10:00:00Z',
  justification: null,
  resolvedAt: null,
  resolvedBy: null
};

/** Exposes the protected members the template uses. */
type ListUnderTest = SecurityAlertList & {
  openAction(alert: SecurityAlert, kind: 'reconcile' | 'falseAlarm'): void;
  submitAction(): void;
  justification: ReturnType<typeof signal<string>>;
  formError: ReturnType<typeof signal<string | null>>;
  successMessage: ReturnType<typeof signal<string | null>>;
  activeAction: ReturnType<typeof signal<unknown>>;
};

describe('SecurityAlertList (reconcile action)', () => {
  let store: jasmine.SpyObj<SecurityAlertsStore>;
  let list: ListUnderTest;

  beforeEach(() => {
    store = jasmine.createSpyObj<SecurityAlertsStore>(
      'SecurityAlertsStore',
      ['load', 'reconcile', 'markFalseAlarm'],
      {
        alerts: signal([openAlert]).asReadonly(),
        loading: signal(false).asReadonly(),
        error: signal<string | null>(null).asReadonly(),
        openCount: signal(1).asReadonly(),
        criticalCount: signal(1).asReadonly(),
        attendedCount: signal(0).asReadonly()
      }
    );

    TestBed.configureTestingModule({
      imports: [SecurityAlertList, TranslateModule.forRoot()],
      providers: [
        provideZonelessChangeDetection(),
        { provide: SecurityAlertsStore, useValue: store },
        { provide: IamStore, useValue: { hasPermission: () => true } }
      ]
    });

    list = TestBed.createComponent(SecurityAlertList).componentInstance as ListUnderTest;
  });

  it('reconciles with an empty justification, closes the dialog and shows a success message', () => {
    store.reconcile.and.returnValue(of({ ...openAlert, status: 'RECONCILED' }));

    list.openAction(openAlert, 'reconcile');
    list.submitAction();

    expect(store.reconcile).toHaveBeenCalledWith(5, '');
    expect(list.activeAction()).toBeNull();
    expect(list.successMessage()).toBe('securityAlerts.success.reconcile');
    expect(store.load).toHaveBeenCalled();
  });

  it('explains a 404 as a missing alert instead of a permission problem and refreshes the list', () => {
    store.reconcile.and.returnValue(throwError(() => new HttpErrorResponse({ status: 404 })));
    store.load.calls.reset();

    list.openAction(openAlert, 'reconcile');
    list.submitAction();

    expect(list.formError()).toBe('securityAlerts.errors.notFound');
    expect(list.successMessage()).toBeNull();
    expect(store.load).toHaveBeenCalled();
  });

  it('only reports permissions for 403 and a conflict for 409', () => {
    list.openAction(openAlert, 'reconcile');

    store.reconcile.and.returnValue(throwError(() => new HttpErrorResponse({ status: 403 })));
    list.submitAction();
    expect(list.formError()).toBe('securityAlerts.errors.forbidden');

    store.reconcile.and.returnValue(throwError(() => new HttpErrorResponse({ status: 409 })));
    list.submitAction();
    expect(list.formError()).toBe('securityAlerts.errors.alreadyResolved');
  });
});
