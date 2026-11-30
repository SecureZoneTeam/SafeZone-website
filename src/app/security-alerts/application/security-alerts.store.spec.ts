import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import {
  SecurityAlert,
  SecurityAlertFilters
} from '../domain/model/security-alert.entity';
import { SecurityAlertsApiEndpoint } from '../infrastructure/security-alerts-api.endpoint';
import { SecurityAlertsStore } from './security-alerts.store';

const sampleAlerts: SecurityAlert[] = [
  {
    id: 1,
    warehouseId: 1,
    zoneId: 2,
    physicalEventId: 10,
    alertType: 'UNAUTHORIZED_ACCESS',
    severity: 'CRITICAL',
    status: 'OPEN',
    message: 'Unauthorized access detected',
    raisedAt: '2026-11-30T10:00:00Z',
    justification: null,
    resolvedAt: null,
    resolvedBy: null
  },
  {
    id: 2,
    warehouseId: 1,
    zoneId: null,
    physicalEventId: 11,
    alertType: 'DISCREPANCY',
    severity: 'MAJOR',
    status: 'OPEN',
    message: 'Inventory discrepancy detected',
    raisedAt: '2026-11-30T10:05:00Z',
    justification: null,
    resolvedAt: null,
    resolvedBy: null
  },
  {
    id: 3,
    warehouseId: 2,
    zoneId: 1,
    physicalEventId: 12,
    alertType: 'NODE_DISCONNECTION',
    severity: 'MINOR',
    status: 'RECONCILED',
    message: 'Node reconnected',
    raisedAt: '2026-11-30T09:00:00Z',
    justification: 'Device inspected',
    resolvedAt: '2026-11-30T09:10:00Z',
    resolvedBy: 'operator'
  },
  {
    id: 4,
    warehouseId: 2,
    zoneId: null,
    physicalEventId: null,
    alertType: 'DISCREPANCY',
    severity: 'MAJOR',
    status: 'FALSE_ALARM',
    message: 'Incorrect discrepancy notification',
    raisedAt: '2026-11-30T08:00:00Z',
    justification: 'Sensor inspection completed',
    resolvedAt: '2026-11-30T08:10:00Z',
    resolvedBy: 'operator'
  }
];

describe('SecurityAlertsStore', () => {
  let store: SecurityAlertsStore;
  let api: jasmine.SpyObj<SecurityAlertsApiEndpoint>;

  beforeEach(() => {
    api = jasmine.createSpyObj<SecurityAlertsApiEndpoint>(
      'SecurityAlertsApiEndpoint',
      ['getAll', 'reconcile', 'markFalseAlarm']
    );

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        SecurityAlertsStore,
        {
          provide: SecurityAlertsApiEndpoint,
          useValue: api
        }
      ]
    });

    store = TestBed.inject(SecurityAlertsStore);
  });

  it('loads alerts and updates the summary counters', () => {
    api.getAll.and.returnValue(of(sampleAlerts));

    store.load();

    expect(api.getAll).toHaveBeenCalledWith({});
    expect(store.alerts()).toEqual(sampleAlerts);
    expect(store.openCount()).toBe(2);
    expect(store.criticalCount()).toBe(1);
    expect(store.attendedCount()).toBe(2);
    expect(store.loading()).toBeFalse();
    expect(store.error()).toBeNull();
  });

  it('passes filters to the API', () => {
    const filters: SecurityAlertFilters = {
      status: 'OPEN',
      severity: 'MAJOR',
      warehouseId: 1
    };

    api.getAll.and.returnValue(of([sampleAlerts[1]]));

    store.load(filters);

    expect(api.getAll).toHaveBeenCalledWith(filters);
    expect(store.alerts()).toEqual([sampleAlerts[1]]);
  });

  it('exposes a load error and finishes loading when the API fails', () => {
    api.getAll.and.returnValue(
      throwError(() => new Error('Network error'))
    );

    store.load();

    expect(store.error()).toBe('securityAlerts.errors.load');
    expect(store.loading()).toBeFalse();
  });

  it('updates the alert after successful reconciliation', () => {
    const reconciled: SecurityAlert = {
      ...sampleAlerts[0],
      status: 'RECONCILED',
      justification: 'Access reviewed',
      resolvedAt: '2026-11-30T10:30:00Z',
      resolvedBy: 'operator'
    };

    api.getAll.and.returnValue(of(sampleAlerts));
    api.reconcile.and.returnValue(of(reconciled));

    store.load();
    store.reconcile(1, 'Access reviewed').subscribe();

    expect(api.reconcile).toHaveBeenCalledWith(1, 'Access reviewed');
    expect(store.alerts().find(alert => alert.id === 1)).toEqual(reconciled);
    expect(store.openCount()).toBe(1);
    expect(store.criticalCount()).toBe(0);
    expect(store.attendedCount()).toBe(3);
  });

  it('updates the alert after successfully marking a false alarm', () => {
    const falseAlarm: SecurityAlert = {
      ...sampleAlerts[0],
      status: 'FALSE_ALARM',
      justification: 'Sensor inspection completed',
      resolvedAt: '2026-11-30T10:40:00Z',
      resolvedBy: 'operator'
    };

    api.getAll.and.returnValue(of(sampleAlerts));
    api.markFalseAlarm.and.returnValue(of(falseAlarm));

    store.load();
    store.markFalseAlarm(1, 'Sensor inspection completed').subscribe();

    expect(api.markFalseAlarm).toHaveBeenCalledWith(
      1,
      'Sensor inspection completed'
    );
    expect(store.alerts().find(alert => alert.id === 1)).toEqual(falseAlarm);
    expect(store.openCount()).toBe(1);
    expect(store.criticalCount()).toBe(0);
    expect(store.attendedCount()).toBe(3);
  });

  it('keeps the previous alerts when an action fails', () => {
    api.getAll.and.returnValue(of(sampleAlerts));
    api.reconcile.and.returnValue(
      throwError(() => new Error('Forbidden'))
    );

    store.load();

    let receivedError = false;

    store.reconcile(1, '').subscribe({
      error: () => receivedError = true
    });

    expect(receivedError).toBeTrue();
    expect(store.alerts()).toEqual(sampleAlerts);
    expect(store.openCount()).toBe(2);
  });
});