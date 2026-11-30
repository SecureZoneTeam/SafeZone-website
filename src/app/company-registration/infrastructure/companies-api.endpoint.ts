import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { BaseApiEndpoint } from '../../shared/infrastructure/base-api.endpoint';
import { Company } from '../domain/model/company.entity';
import { CompanyResponse, RegisterCompanyRequest } from './company.response';
import { CompanyAssembler } from './company.assembler';
import { environment } from '../../../environments/environment';

const companiesResourceEndpointPath = '/companies';

/** API endpoint for the Company aggregate (T25: legal data / RUC of my organization). */
@Injectable({ providedIn: 'root' })
export class CompaniesApiEndpoint extends BaseApiEndpoint<
  Company,
  CompanyResponse,
  CompanyAssembler
> {
  constructor() {
    super(
      inject(HttpClient),
      `${environment.serverBaseUrl}${companiesResourceEndpointPath}`,
      new CompanyAssembler()
    );
  }

  /** Company of my organization; null while it has not been registered. */
  getMine(): Observable<Company | null> {
    return this.http.get<CompanyResponse[]>(this.endpointUrl).pipe(
      map((response) => (response.length > 0 ? this.assembler.toEntityFromResource(response[0]) : null))
    );
  }

  /**
   * Registers the company of my organization. HTTP errors are not wrapped so the caller can
   * tell an invalid RUC (400) from a duplicated RUC or an already registered company (409).
   */
  register(request: RegisterCompanyRequest): Observable<Company> {
    return this.http.post<CompanyResponse>(this.endpointUrl, request).pipe(
      map((resource) => this.assembler.toEntityFromResource(resource))
    );
  }
}
