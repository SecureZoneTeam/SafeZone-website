import { BaseEntity } from '../../../shared/domain/model/base-entity';

/** Monthly incident report of a warehouse generated from the traceability log (T31). */
export class IncidentReport implements BaseEntity {
  id: number | string;
  warehouseId: number | null;
  warehouseName: string;
  description: string;
  periodStart: Date | null;
  periodEnd: Date | null;
  incidentCount: number;
  discrepancyCount: number;
  disconnectionCount: number;
  securityAlertCount: number;
  /** TRACEABILITY for generated reports; null/other for manual ones. */
  source: string | null;
  generatedBy: string | null;

  constructor(report: {
    id?: number | string;
    warehouseId?: number | null;
    warehouseName?: string;
    description?: string;
    periodStart?: Date | null;
    periodEnd?: Date | null;
    incidentCount?: number;
    discrepancyCount?: number;
    disconnectionCount?: number;
    securityAlertCount?: number;
    source?: string | null;
    generatedBy?: string | null;
  }) {
    this.id = report.id ?? 0;
    this.warehouseId = report.warehouseId ?? null;
    this.warehouseName = report.warehouseName ?? '';
    this.description = report.description ?? '';
    this.periodStart = report.periodStart ?? null;
    this.periodEnd = report.periodEnd ?? null;
    this.incidentCount = report.incidentCount ?? 0;
    this.discrepancyCount = report.discrepancyCount ?? 0;
    this.disconnectionCount = report.disconnectionCount ?? 0;
    this.securityAlertCount = report.securityAlertCount ?? 0;
    this.source = report.source ?? null;
    this.generatedBy = report.generatedBy ?? null;
  }

  /** True for reports generated from the traceability log (the ones that can be exported). */
  get generated(): boolean {
    return this.source === 'TRACEABILITY';
  }
}
