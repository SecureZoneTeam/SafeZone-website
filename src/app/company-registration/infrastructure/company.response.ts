import { BaseResponse } from '../../shared/infrastructure/base-response';

/** Resource exposed by the NodeSecure RESTful API for the Company aggregate (GET /api/v1/companies). */
export interface CompanyResponse extends BaseResponse {
  organizationId?: number | null;
  legalName: string;
  taxId: string;
  contactEmail: string;
  country: string;
  subscriptionId: number | string | null;
  createdAt?: string | null;
}

/** Body of POST /api/v1/companies (backend CreateCompanyResource). */
export interface RegisterCompanyRequest {
  legalName: string;
  taxId: string;
  contactEmail: string;
  country: string;
}
