import { BaseEntity } from '../../../shared/domain/model/base-entity';

/** Invoice issued by a subscription activation or a plan change (T28). Read only. */
export class Invoice implements BaseEntity {
  id: number | string;
  subscriptionId: number | null;
  planId: number | null;
  /** ACTIVATION | PLAN_CHANGE */
  concept: string;
  amount: number;
  currency: string;
  /** ISSUED */
  status: string;
  issuedAt: Date | null;
  periodStart: Date | null;
  periodEnd: Date | null;

  constructor(invoice: {
    id?: number | string;
    subscriptionId?: number | null;
    planId?: number | null;
    concept?: string;
    amount?: number;
    currency?: string;
    status?: string;
    issuedAt?: Date | null;
    periodStart?: Date | null;
    periodEnd?: Date | null;
  }) {
    this.id = invoice.id ?? 0;
    this.subscriptionId = invoice.subscriptionId ?? null;
    this.planId = invoice.planId ?? null;
    this.concept = invoice.concept ?? '';
    this.amount = invoice.amount ?? 0;
    this.currency = invoice.currency ?? 'USD';
    this.status = invoice.status ?? 'ISSUED';
    this.issuedAt = invoice.issuedAt ?? null;
    this.periodStart = invoice.periodStart ?? null;
    this.periodEnd = invoice.periodEnd ?? null;
  }
}
