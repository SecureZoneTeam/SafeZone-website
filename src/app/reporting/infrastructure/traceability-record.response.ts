import { BaseResponse } from '../../shared/infrastructure/base-response';

/**
 * Resource exposed by the NodeSecure RESTful API for the tamper-proof traceability log:
 * the TraceabilityRecordResource returned by GET /api/v1/traceability-records.
 */
export interface TraceabilityRecordResponse extends BaseResponse {
  companyId: number;
  warehouseId: number | null;
  zoneId: number | null;
  /** PHYSICAL_ACCESS | NODE_DISCONNECTION | INVENTORY_MOVEMENT | DISCREPANCY | SECURITY_ALERT | ... */
  recordType: string;
  eventType: string;
  entityType: string | null;
  entityId: string | null;
  actor: string | null;
  description: string;
  occurredAt: string;
  recordedAt: string;
}

/** Page wrapper returned by the traceability search endpoint. */
export interface TraceabilityRecordPageResponse {
  content: TraceabilityRecordResponse[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
