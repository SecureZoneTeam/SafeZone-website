
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { LanguageService } from '../../../../shared/infrastructure/language.service';

import { ReportingStore } from '../../../application/reporting.store';
import { MonthlyReportPanel } from '../../components/monthly-report-panel/monthly-report-panel';
import { IamStore } from '../../../../iam/application/iam.store';
import { Permissions } from '../../../../iam/domain/model/permission';

@Component({
  selector: 'app-traceability-log',
  imports: [DatePipe, MatProgressBarModule, TranslatePipe, MonthlyReportPanel],
  templateUrl: './traceability-log.html',
  styleUrl: './traceability-log.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TraceabilityLog implements OnInit {
  protected readonly reportingStore = inject(ReportingStore);
  private readonly router = inject(Router);
  private readonly iamStore = inject(IamStore);
  /** Gives the DatePipe the locale of the selected language. */
  protected readonly language = inject(LanguageService);

  /** Options of the date filter (days); labels in public/i18n -> traceability.list.range.* */
  protected readonly dateRanges = ['0', '7', '30', '90'];

  protected readonly searchText = signal('');
  protected readonly selectedTypes = signal<string[]>([]);
  protected readonly dateRange = signal('0');
  protected readonly menuRecord = signal<any | null>(null);

  protected readonly eventTypes = [
    { value: 'PHYSICAL_ACCESS', labelKey: 'traceability.types.PHYSICAL_ACCESS' },
    { value: 'NODE_DISCONNECTION', labelKey: 'traceability.types.NODE_DISCONNECTION' },
    { value: 'INVENTORY_MOVEMENT', labelKey: 'traceability.types.INVENTORY_MOVEMENT' },
    { value: 'DISCREPANCY', labelKey: 'traceability.types.DISCREPANCY' },
    { value: 'SECURITY_ALERT', labelKey: 'traceability.types.SECURITY_ALERT' },
    { value: 'PRODUCT_CATALOG', labelKey: 'traceability.types.PRODUCT_CATALOG' },
    { value: 'USER_MANAGEMENT', labelKey: 'traceability.types.USER_MANAGEMENT' },
    { value: 'SENSOR_MANAGEMENT', labelKey: 'traceability.types.SENSOR_MANAGEMENT' }
  ];

  protected readonly filteredRecords = computed(() => {
    const records = this.reportingStore.records();
    const search = this.searchText().trim().toLowerCase();
    const types = this.selectedTypes();
    const days = Number(this.dateRange());
    const now = new Date();

    return records.filter(record => {
      const matchesSearch =
        !search ||
        record.description.toLowerCase().includes(search) ||
        record.actor.toLowerCase().includes(search) ||
        record.recordType.toLowerCase().includes(search);

      const matchesType =
        types.length === 0 || types.includes(record.recordType);

      const occurredAt = new Date(record.occurredAt).getTime();
      const matchesDate =
        !days ||
        (
          !Number.isNaN(occurredAt) &&
          occurredAt >= now.getTime() - days * 24 * 60 * 60 * 1000 &&
          occurredAt <= now.getTime()
        );

      return matchesSearch && matchesType && matchesDate;
    });
  });

  ngOnInit(): void {
    this.reportingStore.loadRecords();
  }

  /** The monthly report panel (T31) is shown to users who can view or generate reports. */
  protected canSeeReports(): boolean {
    return this.iamStore.hasPermission(Permissions.ReportsView)
      || this.iamStore.hasPermission(Permissions.ReportsCreate);
  }

  protected toggleType(type: string, checked: boolean): void {
    this.selectedTypes.update(current =>
      checked
        ? [...current, type]
        : current.filter(item => item !== type)
    );
  }

  protected isTypeSelected(type: string): boolean {
    return this.selectedTypes().includes(type);
  }

  protected clearFilters(): void {
    this.searchText.set('');
    this.selectedTypes.set([]);
    this.dateRange.set('7');
  }

  protected openEvent(record: any): void {
    this.menuRecord.set(null);
    this.router.navigate(['/traceability', record.id]);
  }

  protected toggleEventMenu(record: any): void {
    this.menuRecord.update(current =>
      current?.id === record.id ? null : record
    );
  }
}
