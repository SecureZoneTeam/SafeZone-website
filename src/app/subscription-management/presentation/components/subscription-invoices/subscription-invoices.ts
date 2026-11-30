import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { TranslatePipe } from '@ngx-translate/core';

import { LanguageService } from '../../../../shared/infrastructure/language.service';
import { InvoiceStore } from '../../../application/invoice.store';

/** Settings > Subscription > Invoices (T28): table of the invoices of my organization. */
@Component({
  selector: 'app-subscription-invoices',
  imports: [MatProgressBarModule, TranslatePipe, DatePipe, CurrencyPipe],
  templateUrl: './subscription-invoices.html',
  styleUrl: './subscription-invoices.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SubscriptionInvoices implements OnInit {
  protected readonly invoiceStore = inject(InvoiceStore);
  /** Gives the date and currency pipes the locale of the selected language. */
  protected readonly language = inject(LanguageService);

  ngOnInit(): void {
    this.invoiceStore.load();
  }
}
