export type SecurityAlertType =
  | 'DISCREPANCY'
  | 'UNAUTHORIZED_ACCESS'
  | 'NODE_DISCONNECTION';

export type SecurityAlertSeverity = 'MINOR' | 'MAJOR' | 'CRITICAL';

export type SecurityAlertStatus =
  | 'OPEN'
  | 'RECONCILED'
  | 'FALSE_ALARM';

export interface SecurityAlert {
  id: number;
  warehouseId: number;
  zoneId: number | null;
  physicalEventId: number | null;
  alertType: SecurityAlertType;
  severity: SecurityAlertSeverity;
  status: SecurityAlertStatus;
  message: string;
  raisedAt: string;
  justification: string | null;
  resolvedAt: string | null;
  resolvedBy: string | null;
}

export interface SecurityAlertFilters {
  status?: SecurityAlertStatus;
  severity?: SecurityAlertSeverity;
  warehouseId?: number;
}