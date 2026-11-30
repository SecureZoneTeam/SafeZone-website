import { BaseAssembler } from '../../shared/infrastructure/base-assembler';
import {
  TraceabilityRecord,
  TraceabilityRecordType
} from '../domain/model/traceability-record.entity';
import { TraceabilityRecordResponse } from './traceability-record.response';

const knownRecordTypes = new Set<string>(Object.values(TraceabilityRecordType));

/** Normalizes the backend record type; unknown values fall back to a physical access entry. */
function toRecordType(recordType: string): TraceabilityRecordType {
  const normalized = (recordType ?? '').toUpperCase();
  return knownRecordTypes.has(normalized)
    ? (normalized as TraceabilityRecordType)
    : TraceabilityRecordType.PhysicalAccess;
}

/** Translates traceability-record resources into TraceabilityRecord entities (read-only log). */
export class TraceabilityRecordAssembler
  implements BaseAssembler<TraceabilityRecord, TraceabilityRecordResponse>
{
  toEntityFromResource(resource: TraceabilityRecordResponse): TraceabilityRecord {
    return new TraceabilityRecord({
      id: resource.id,
      warehouseId: resource.warehouseId ?? '-',
      zoneId: resource.zoneId ?? '-',
      recordType: toRecordType(resource.recordType),
      actor: resource.actor || 'SYSTEM',
      description: resource.description,
      occurredAt: new Date(resource.occurredAt)
    });
  }

  toEntitiesFromResponse(response: TraceabilityRecordResponse[]): TraceabilityRecord[] {
    return response.map((resource) => this.toEntityFromResource(resource));
  }

  /** The traceability log is read-only; kept only to satisfy BaseAssembler. */
  toResourceFromEntity(entity: TraceabilityRecord): TraceabilityRecordResponse {
    const toNumberOrNull = (value: number | string) =>
      typeof value === 'number' ? value : Number.isNaN(Number(value)) ? null : Number(value);
    return {
      id: entity.id,
      companyId: 0,
      warehouseId: toNumberOrNull(entity.warehouseId),
      zoneId: toNumberOrNull(entity.zoneId),
      recordType: entity.recordType,
      eventType: entity.recordType,
      entityType: null,
      entityId: null,
      actor: entity.actor,
      description: entity.description,
      occurredAt: entity.occurredAt.toISOString(),
      recordedAt: entity.occurredAt.toISOString()
    };
  }
}
