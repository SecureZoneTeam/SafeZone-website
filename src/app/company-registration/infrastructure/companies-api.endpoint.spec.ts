import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';

import { environment } from '../../../environments/environment';
import { CompaniesApiEndpoint } from './companies-api.endpoint';
import { CompanyResponse } from './company.response';

const companiesUrl = `${environment.serverBaseUrl}/companies`;

const sampleCompany: CompanyResponse = {
  id: 4,
  organizationId: 1,
  legalName: 'Distribuidora Andina S.A.C.',
  taxId: '20131312955',
  contactEmail: 'contacto@andina.pe',
  country: 'PE',
  subscriptionId: 9,
  createdAt: '2026-11-20T10:00:00Z'
};

describe('CompaniesApiEndpoint (T25)', () => {
  let endpoint: CompaniesApiEndpoint;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting()]
    });
    endpoint = TestBed.inject(CompaniesApiEndpoint);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('returns the company of my organization', () => {
    let result: unknown;
    endpoint.getMine().subscribe((company) => (result = company));

    http.expectOne(companiesUrl).flush([sampleCompany]);

    expect(result).toEqual(jasmine.objectContaining({ taxId: '20131312955', legalName: 'Distribuidora Andina S.A.C.' }));
  });

  it('returns null while the company is not registered', () => {
    let result: unknown = 'pending';
    endpoint.getMine().subscribe((company) => (result = company));

    http.expectOne(companiesUrl).flush([]);

    expect(result).toBeNull();
  });

  it('posts the registration and keeps the HTTP status of a rejected RUC', () => {
    let status = -1;
    endpoint
      .register({ legalName: 'X', taxId: '20131312955', contactEmail: 'a@b.pe', country: 'PE' })
      .subscribe({ error: (error: HttpErrorResponse) => (status = error.status) });

    const request = http.expectOne(companiesUrl);
    expect(request.request.method).toBe('POST');
    expect(request.request.body.taxId).toBe('20131312955');
    request.flush({ detail: 'duplicated' }, { status: 409, statusText: 'Conflict' });

    expect(status).toBe(409);
  });
});
