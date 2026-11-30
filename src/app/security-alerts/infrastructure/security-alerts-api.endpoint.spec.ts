import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';

import { environment } from '../../../environments/environment';
import {
  SecurityAlert,
  SecurityAlertFilters
} from '../domain/model/security-alert.entity';
import { SecurityAlertsApiEndpoint } from './security-alerts-api.endpoint';

const alertsUrl = `${environment.serverBaseUrl}/security-alerts`;

const sampleAlert: SecurityAlert = {
  id: 15,
  warehouseId: 3,
  zoneId: 2,
  physicalEventId: 41,
  alertType: 'DISCREPANCY',
  severity: 'CRITICAL',
  status: 'OPEN',
  message: 'Unusual access detected',
  raisedAt: '2026-11-30T10:00:00Z',
  justification: null,
  resolvedAt: null,
  resolvedBy: null
};

describe('SecurityAlertsApiEndpoint', () => {
  let endpoint: SecurityAlertsApiEndpoint;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    endpoint = TestBed.inject(SecurityAlertsApiEndpoint);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('loads alerts without filters', () => {
    let result: SecurityAlert[] | undefined;

    endpoint.getAll().subscribe(alerts => result = alerts);

    const request = http.expectOne(alertsUrl);

    expect(request.request.method).toBe('GET');
    expect(request.request.params.keys()).toEqual([]);

    request.flush([sampleAlert]);

    expect(result).toEqual([sampleAlert]);
  });

  it('sends status, severity and warehouse filters', () => {
    const filters: SecurityAlertFilters = {
      status: 'OPEN',
      severity: 'CRITICAL',
      warehouseId: 3
    };

    endpoint.getAll(filters).subscribe();

    const request = http.expectOne(
      candidate => candidate.url === alertsUrl
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('status')).toBe('OPEN');
    expect(request.request.params.get('severity')).toBe('CRITICAL');
    expect(request.request.params.get('warehouseId')).toBe('3');

    request.flush([sampleAlert]);
  });

  it('reconciles an alert with an optional justification', () => {
    endpoint.reconcile(15, '').subscribe();

    const request = http.expectOne(`${alertsUrl}/15/reconciliation`);

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({});

    request.flush({
      ...sampleAlert,
      status: 'RECONCILED'
    });
  });

  it('sends a justification when reconciling an alert', () => {
    endpoint.reconcile(15, 'Inventory verified').subscribe();

    const request = http.expectOne(`${alertsUrl}/15/reconciliation`);

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      justification: 'Inventory verified'
    });

    request.flush({
      ...sampleAlert,
      status: 'RECONCILED'
    });
  });

  it('marks an alert as a false alarm with its justification', () => {
    endpoint.markFalseAlarm(15, 'Sensor inspection completed').subscribe();

    const request = http.expectOne(`${alertsUrl}/15/false-alarm`);

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      justification: 'Sensor inspection completed'
    });

    request.flush({
      ...sampleAlert,
      status: 'FALSE_ALARM',
      justification: 'Sensor inspection completed'
    });
  });
});