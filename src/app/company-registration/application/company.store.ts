import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { Company } from '../domain/model/company.entity';
import { CompaniesApiEndpoint } from '../infrastructure/companies-api.endpoint';
import { RegisterCompanyRequest } from '../infrastructure/company.response';

/** Application state management for the Company Registration bounded context. */
@Injectable({ providedIn: 'root' })
export class CompanyStore {
  private readonly companiesApi = inject(CompaniesApiEndpoint);

  private readonly companiesSignal = signal<Company[]>([]);
  private readonly errorSignal = signal<string | null>(null);
  private readonly myCompanySignal = signal<Company | null>(null);
  private readonly loadingSignal = signal(false);
  private readonly loadedSignal = signal(false);

  readonly companies = this.companiesSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();
  /** Company (legal data / RUC) of the signed-in user's organization, null when not registered. */
  readonly myCompany = this.myCompanySignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly loaded = this.loadedSignal.asReadonly();

  loadCompanies(): void {
    this.companiesApi.getAll().subscribe({
      next: (companies) => this.companiesSignal.set(companies),
      error: (error: Error) => this.errorSignal.set(error.message)
    });
  }

  registerCompany(company: Company): void {
    this.companiesApi.create(company).subscribe({
      next: (created) => this.companiesSignal.update((current) => [...current, created]),
      error: (error: Error) => this.errorSignal.set(error.message)
    });
  }

  /** Loads the company of my organization (T25). */
  loadMyCompany(): void {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);
    this.companiesApi.getMine().subscribe({
      next: (company) => {
        this.myCompanySignal.set(company);
        this.loadingSignal.set(false);
        this.loadedSignal.set(true);
      },
      error: () => {
        this.errorSignal.set('settings.company.errors.load');
        this.loadingSignal.set(false);
        this.loadedSignal.set(true);
      }
    });
  }

  /** Registers the RUC of my organization; rejects with the HttpErrorResponse so the page can explain it. */
  async registerMyCompany(request: RegisterCompanyRequest): Promise<Company> {
    const company = await firstValueFrom(this.companiesApi.register(request));
    this.myCompanySignal.set(company);
    return company;
  }
}
