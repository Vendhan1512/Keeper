import { AuditTimeline } from './AuditTimeline';
import { auditRepository } from './AuditRepository';

export class AuditExporter {
  static exportToJson(executionId: string): string {
    const trace = AuditTimeline.getFullTrace(executionId);
    return JSON.stringify(trace, null, 2);
  }

  static exportAllToJson(): string {
    const events = auditRepository.getAllEvents();
    return JSON.stringify(events, null, 2);
  }
}
