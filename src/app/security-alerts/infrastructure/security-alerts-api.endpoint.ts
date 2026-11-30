import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  SecurityAlert,
  SecurityAlertFilters
} from '../domain/model/security-alert.entity';

const securityAlertsEndpointPath = '/security-alerts';

/** HTTP integration for the Security Alerts bounded context. */
@Injectable({ providedIn: 'root' })
export class SecurityAlertsApiEndpoint {
  private readonly http = inject(HttpClient);

  private readonly endpointUrl =
    `${environment.serverBaseUrl}${securityAlertsEndpointPath}`;

  getAll(filters: SecurityAlertFilters = {}): Observable<SecurityAlert[]> {
    let params = new HttpParams();

    if (filters.status) {
      params = params.set('status', filters.status);
    }

    if (filters.severity) {
      params = params.set('severity', filters.severity);
    }

    if (filters.warehouseId) {
      params = params.set('warehouseId', filters.warehouseId);
    }

    return this.http.get<SecurityAlert[]>(this.endpointUrl, { params });
  }

  reconcile(id: number, justification: string): Observable<SecurityAlert> {
    const body = justification
      ? { justification }
      : {};

    return this.http.post<SecurityAlert>(
      `${this.endpointUrl}/${id}/reconciliation`,
      body
    );
  }

  markFalseAlarm(id: number, justification: string): Observable<SecurityAlert> {
    return this.http.post<SecurityAlert>(
      `${this.endpointUrl}/${id}/false-alarm`,
      { justification }
    );
  }
}