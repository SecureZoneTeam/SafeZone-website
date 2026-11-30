import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, retry, timer } from 'rxjs';

import { BaseApiEndpoint } from '../../shared/infrastructure/base-api.endpoint';
import { TraceabilityRecord } from '../domain/model/traceability-record.entity';
import {
  TraceabilityRecordPageResponse,
  TraceabilityRecordResponse
} from './traceability-record.response';
import { TraceabilityRecordAssembler } from './traceability-record.assembler';
import { environment } from '../../../environments/environment';

/** Traceability log is backed by the traceability records API (backend: GET /api/v1/traceability-records). */
const traceabilityRecordsResourceEndpointPath = '/traceability-records';

/** Largest page the backend accepts (TraceabilityQueryService.MAX_PAGE_SIZE). */
const traceabilityPageSize = 100;

/** API endpoint for the TraceabilityRecord aggregate. */
@Injectable({ providedIn: 'root' })
export class TraceabilityRecordsApiEndpoint extends BaseApiEndpoint<
  TraceabilityRecord,
  TraceabilityRecordResponse,
  TraceabilityRecordAssembler
> {
  constructor() {
    super(
      inject(HttpClient),
      `${environment.serverBaseUrl}${traceabilityRecordsResourceEndpointPath}`,
      new TraceabilityRecordAssembler()
    );
  }

  /** The search endpoint is paginated: loads the newest page of records. */
  override getAll(): Observable<TraceabilityRecord[]> {
    const params = new HttpParams().set('page', 0).set('size', traceabilityPageSize);
    return this.http.get<TraceabilityRecordPageResponse>(this.endpointUrl, { params }).pipe(
      map((page) => this.assembler.toEntitiesFromResponse(page.content ?? [])),
      retry({ count: 2, delay: () => timer(500) }),
      catchError((error: HttpErrorResponse) => this.handleError(error))
    );
  }
}
