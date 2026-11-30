import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { IncidentReport } from '../domain/model/incident-report.entity';

/** Resource returned by /api/v1/reporting (backend IncidentReportResource). */
export interface IncidentReportResponse {
  id: number;
  companyId: number;
  warehouseName: string;
  eventType: string;
  timestamp: string | null;
  status: string;
  description: string | null;
  warehouseId: number | null;
  periodStart: string | null;
  periodEnd: string | null;
  incidentCount: number | null;
  discrepancyCount: number | null;
  disconnectionCount: number | null;
  securityAlertCount: number | null;
  source: string | null;
  generatedBy: string | null;
}

const toDate = (value: string | null): Date | null => (value ? new Date(value) : null);

/** Maps an incident report resource into the IncidentReport entity. */
export function toIncidentReport(resource: IncidentReportResponse): IncidentReport {
  return new IncidentReport({
    id: resource.id,
    warehouseId: resource.warehouseId,
    warehouseName: resource.warehouseName,
    description: resource.description ?? '',
    periodStart: toDate(resource.periodStart),
    periodEnd: toDate(resource.periodEnd),
    incidentCount: resource.incidentCount ?? 0,
    discrepancyCount: resource.discrepancyCount ?? 0,
    disconnectionCount: resource.disconnectionCount ?? 0,
    securityAlertCount: resource.securityAlertCount ?? 0,
    source: resource.source,
    generatedBy: resource.generatedBy
  });
}

/** API of the monthly incident reports (T31): generation, lookup and CSV export. */
@Injectable({ providedIn: 'root' })
export class IncidentReportsApiEndpoint {
  private readonly http = inject(HttpClient);
  private readonly endpointUrl = `${environment.serverBaseUrl}/reporting`;

  /** Reports of my organization (manual and generated). */
  getAll(): Observable<IncidentReport[]> {
    return this.http.get<IncidentReportResponse[]>(this.endpointUrl).pipe(
      map((response) => response.map(toIncidentReport))
    );
  }

  /** Generates (or refreshes) the monthly report of a warehouse. Errors keep their HTTP status. */
  generateMonthly(warehouseId: number, year: number, month: number): Observable<IncidentReport> {
    return this.http
      .post<IncidentReportResponse>(`${this.endpointUrl}/incident-reports`, { warehouseId, year, month })
      .pipe(map(toIncidentReport));
  }

  /** CSV file of a report (opens in Excel). */
  exportCsv(id: number | string): Observable<Blob> {
    return this.http.get(`${this.endpointUrl}/${id}/export`, { responseType: 'blob' });
  }
}
