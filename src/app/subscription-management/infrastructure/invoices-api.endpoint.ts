import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { Invoice } from '../domain/model/invoice.entity';

/** Resource returned by GET /api/v1/invoices (backend InvoiceResource). */
export interface InvoiceResponse {
  id: number;
  companyId: number;
  subscriptionId: number | null;
  planId: number | null;
  concept: string;
  amount: number;
  currency: string;
  status: string;
  issuedAt: string | null;
  periodStart: string | null;
  periodEnd: string | null;
}

const toDate = (value: string | null): Date | null => (value ? new Date(value) : null);

/** Maps an invoice resource into the Invoice entity. */
export function toInvoice(resource: InvoiceResponse): Invoice {
  return new Invoice({
    id: resource.id,
    subscriptionId: resource.subscriptionId,
    planId: resource.planId,
    concept: resource.concept,
    amount: Number(resource.amount),
    currency: resource.currency,
    status: resource.status,
    issuedAt: toDate(resource.issuedAt),
    periodStart: toDate(resource.periodStart),
    periodEnd: toDate(resource.periodEnd)
  });
}

/** Read-only API of the invoices of my organization (T28). */
@Injectable({ providedIn: 'root' })
export class InvoicesApiEndpoint {
  private readonly http = inject(HttpClient);
  private readonly endpointUrl = `${environment.serverBaseUrl}/invoices`;

  /** Invoices of my organization, newest first. */
  getAll(): Observable<Invoice[]> {
    return this.http.get<InvoiceResponse[]>(this.endpointUrl).pipe(
      map((response) => response.map(toInvoice))
    );
  }
}
