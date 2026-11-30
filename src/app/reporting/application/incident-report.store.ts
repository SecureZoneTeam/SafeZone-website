import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { IncidentReport } from '../domain/model/incident-report.entity';
import { IncidentReportsApiEndpoint } from '../infrastructure/incident-reports-api.endpoint';

/** Application state of the monthly incident reports (T31). */
@Injectable({ providedIn: 'root' })
export class IncidentReportStore {
  private readonly api = inject(IncidentReportsApiEndpoint);

  private readonly reportsSignal = signal<IncidentReport[]>([]);
  private readonly loadingSignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);

  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();
  /** Reports generated from the traceability log, newest period first. */
  readonly generatedReports = computed(() =>
    this.reportsSignal()
      .filter((report) => report.generated)
      .sort((a, b) => (b.periodStart?.getTime() ?? 0) - (a.periodStart?.getTime() ?? 0))
  );

  load(): void {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);
    this.api.getAll().subscribe({
      next: (reports) => {
        this.reportsSignal.set(reports);
        this.loadingSignal.set(false);
      },
      error: () => {
        this.errorSignal.set('traceability.reports.errors.load');
        this.loadingSignal.set(false);
      }
    });
  }

  /** Generates the report and keeps the list up to date; rejects with the HttpErrorResponse. */
  async generate(warehouseId: number, year: number, month: number): Promise<IncidentReport> {
    const report = await firstValueFrom(this.api.generateMonthly(warehouseId, year, month));
    this.reportsSignal.update((current) => [report, ...current.filter((item) => item.id !== report.id)]);
    return report;
  }

  /** Downloads the CSV of a report as a file. */
  async download(report: IncidentReport): Promise<void> {
    const blob = await firstValueFrom(this.api.exportCsv(report.id));
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = this.fileName(report);
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  private fileName(report: IncidentReport): string {
    const start = report.periodStart;
    const period = start
      ? `${start.getUTCFullYear()}-${String(start.getUTCMonth() + 1).padStart(2, '0')}`
      : String(report.id);
    const warehouse = (report.warehouseName || 'almacen').replace(/[^\w-]+/g, '_');
    return `reporte-incidentes-${warehouse}-${period}.csv`;
  }
}
