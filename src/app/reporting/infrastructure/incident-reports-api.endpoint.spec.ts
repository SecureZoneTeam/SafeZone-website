import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';

import { environment } from '../../../environments/environment';
import { IncidentReport } from '../domain/model/incident-report.entity';
import { IncidentReportsApiEndpoint } from './incident-reports-api.endpoint';

const reportingUrl = `${environment.serverBaseUrl}/reporting`;

describe('IncidentReportsApiEndpoint (T31)', () => {
  let endpoint: IncidentReportsApiEndpoint;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting()]
    });
    endpoint = TestBed.inject(IncidentReportsApiEndpoint);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('generates the monthly report of a warehouse', () => {
    let report: IncidentReport | undefined;
    endpoint.generateMonthly(3, 2026, 11).subscribe((result) => (report = result));

    const request = http.expectOne(`${reportingUrl}/incident-reports`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ warehouseId: 3, year: 2026, month: 11 });
    request.flush({
      id: 12, companyId: 1, warehouseName: 'Central', eventType: 'MONTHLY_SUMMARY', timestamp: null,
      status: 'GENERATED', description: 'Cero Incidentes Registrados', warehouseId: 3,
      periodStart: '2026-11-01T00:00:00Z', periodEnd: '2026-12-01T00:00:00Z', incidentCount: 0,
      discrepancyCount: 0, disconnectionCount: 0, securityAlertCount: 0, source: 'TRACEABILITY', generatedBy: 'owner'
    });

    expect(report?.generated).toBeTrue();
    expect(report?.description).toBe('Cero Incidentes Registrados');
  });

  it('downloads the CSV export as a blob', () => {
    let blob: Blob | undefined;
    endpoint.exportCsv(12).subscribe((result) => (blob = result));

    const request = http.expectOne(`${reportingUrl}/12/export`);
    expect(request.request.responseType).toBe('blob');
    request.flush(new Blob(['"a","b"'], { type: 'text/csv' }));

    expect(blob?.size).toBeGreaterThan(0);
  });
});
