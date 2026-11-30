import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';

import { environment } from '../../../environments/environment';
import { Invoice } from '../domain/model/invoice.entity';
import { InvoicesApiEndpoint } from './invoices-api.endpoint';

describe('InvoicesApiEndpoint (T28)', () => {
  let endpoint: InvoicesApiEndpoint;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting()]
    });
    endpoint = TestBed.inject(InvoicesApiEndpoint);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('maps the invoices of my organization', () => {
    let invoices: Invoice[] = [];
    endpoint.getAll().subscribe((result) => (invoices = result));

    http.expectOne(`${environment.serverBaseUrl}/invoices`).flush([
      {
        id: 7, companyId: 1, subscriptionId: 3, planId: 2, concept: 'PLAN_CHANGE', amount: 49.9,
        currency: 'USD', status: 'ISSUED', issuedAt: '2026-11-28T12:00:00Z',
        periodStart: '2026-11-28T00:00:00Z', periodEnd: '2026-12-28T00:00:00Z'
      }
    ]);

    expect(invoices.length).toBe(1);
    expect(invoices[0].concept).toBe('PLAN_CHANGE');
    expect(invoices[0].amount).toBe(49.9);
    expect(invoices[0].issuedAt?.toISOString()).toBe('2026-11-28T12:00:00.000Z');
  });
});
