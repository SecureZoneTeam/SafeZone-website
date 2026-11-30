import { Injectable, inject, signal } from '@angular/core';

import { Invoice } from '../domain/model/invoice.entity';
import { InvoicesApiEndpoint } from '../infrastructure/invoices-api.endpoint';

/** Application state of the invoices of my organization (T28). */
@Injectable({ providedIn: 'root' })
export class InvoiceStore {
  private readonly api = inject(InvoicesApiEndpoint);

  private readonly invoicesSignal = signal<Invoice[]>([]);
  private readonly loadingSignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);

  readonly invoices = this.invoicesSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();

  load(): void {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);
    this.api.getAll().subscribe({
      next: (invoices) => {
        this.invoicesSignal.set(invoices);
        this.loadingSignal.set(false);
      },
      error: () => {
        this.errorSignal.set('settings.invoices.errors.load');
        this.loadingSignal.set(false);
      }
    });
  }
}
