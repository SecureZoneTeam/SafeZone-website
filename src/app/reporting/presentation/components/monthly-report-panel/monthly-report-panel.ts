import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { TranslatePipe } from '@ngx-translate/core';

import { IamStore } from '../../../../iam/application/iam.store';
import { Permissions } from '../../../../iam/domain/model/permission';
import { LanguageService } from '../../../../shared/infrastructure/language.service';
import { WarehouseStore } from '../../../../warehouse-management/application/warehouse.store';
import { IncidentReportStore } from '../../../application/incident-report.store';
import { IncidentReport } from '../../../domain/model/incident-report.entity';

/** Current month as YYYY-MM (value format of <input type="month">). */
function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Traceability > Monthly report (T31): generates the incident report of a warehouse for a month
 * from the traceability log and downloads it as CSV (Excel). Previous reports can be downloaded again.
 */
@Component({
  selector: 'app-monthly-report-panel',
  imports: [TranslatePipe, DatePipe],
  templateUrl: './monthly-report-panel.html',
  styleUrl: './monthly-report-panel.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MonthlyReportPanel implements OnInit {
  private readonly iamStore = inject(IamStore);
  protected readonly warehouseStore = inject(WarehouseStore);
  protected readonly reportStore = inject(IncidentReportStore);
  protected readonly language = inject(LanguageService);

  protected readonly maxMonth = currentMonth();
  protected readonly selectedWarehouse = signal<string>('');
  protected readonly selectedMonth = signal<string>(currentMonth());
  protected readonly busy = signal(false);
  protected readonly errorKey = signal<string | null>(null);
  protected readonly lastReport = signal<IncidentReport | null>(null);

  ngOnInit(): void {
    if (this.warehouseStore.warehouses().length === 0) {
      this.warehouseStore.loadWarehouses();
    }
    if (this.canView()) {
      this.reportStore.load();
    }
  }

  protected canView(): boolean {
    return this.iamStore.hasPermission(Permissions.ReportsView);
  }

  protected canGenerate(): boolean {
    return this.iamStore.hasPermission(Permissions.ReportsCreate);
  }

  /** Generates the report of the selected warehouse/month and downloads its CSV. */
  protected async generateAndDownload(): Promise<void> {
    const warehouseId = Number(this.selectedWarehouse());
    const [year, month] = this.selectedMonth().split('-').map(Number);
    if (!warehouseId || !year || !month) {
      this.errorKey.set('traceability.reports.errors.required');
      return;
    }
    this.busy.set(true);
    this.errorKey.set(null);
    try {
      const report = await this.reportStore.generate(warehouseId, year, month);
      this.lastReport.set(report);
      if (this.canView()) {
        await this.reportStore.download(report);
      }
    } catch (error: unknown) {
      this.errorKey.set(this.toErrorKey(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected async download(report: IncidentReport): Promise<void> {
    this.errorKey.set(null);
    try {
      await this.reportStore.download(report);
    } catch (error: unknown) {
      this.errorKey.set(this.toErrorKey(error));
    }
  }

  /** 400 = future month or invalid data, 403/404 = warehouse outside of my scope. */
  private toErrorKey(error: unknown): string {
    const status = error instanceof HttpErrorResponse ? error.status : -1;
    if (status === 400) return 'traceability.reports.errors.invalid';
    if (status === 403 || status === 404) return 'traceability.reports.errors.warehouse';
    if (status === 0) return 'shared.http.unreachable';
    return 'shared.http.serverError';
  }
}
