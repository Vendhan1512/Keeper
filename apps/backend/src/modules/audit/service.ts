import { EventBus } from './EventBus';
import { auditRepository } from './AuditRepository';
import { AuditEvent, AIReasoningLog, ExecutionLog, RetryLog, GasMetrics } from './types';
import { AlertService } from './AlertService';

export class AuditService {
  /**
   * Initializes the audit service, subscribing to the global EventBus
   */
  static initialize() {
    console.log('[AuditService] Initializing and subscribing to EventBus...');
    AlertService.initialize();
    
    // Subscribe to all generic audit events
    EventBus.on('audit_event', (event: AuditEvent) => {
      // Step 5.2 - Append only
      auditRepository.appendEvent(event);
      console.log(`[AuditService] Logged event: ${event.type} from ${event.sourceModule}`);
    });
  }

  // Step 5.4 - AI Reasoning Log
  static recordReasoning(executionId: string, log: AIReasoningLog) {
    auditRepository.saveReasoningLog(executionId, log);
    EventBus.emitEvent({
      executionId,
      type: 'DecisionGenerated',
      sourceModule: 'AI-Agent',
      payload: { strategy: log.chosenStrategy }
    });
  }

  // Step 5.5 - Execution Log
  static recordExecutionLog(executionId: string, log: ExecutionLog) {
    auditRepository.saveExecutionLog(executionId, log);
    // Emitting a status update event
    EventBus.emitEvent({
      executionId,
      type: 'ExecutionStatusUpdated',
      sourceModule: 'Execution',
      payload: { status: log.status }
    });
  }

  // Step 5.9 - Retry Analytics
  static recordRetry(log: RetryLog) {
    auditRepository.appendRetryLog(log);
    EventBus.emitEvent({
      executionId: log.executionId,
      type: 'ExecutionRetry',
      sourceModule: 'Execution',
      payload: { ...log }
    });
  }

  // Step 5.10 - Gas Analytics
  static recordGasMetrics(executionId: string, metrics: GasMetrics) {
    auditRepository.saveGasMetrics(executionId, metrics);
    EventBus.emitEvent({
      executionId,
      type: 'GasMetricsRecorded',
      sourceModule: 'Execution',
      payload: { ...metrics }
    });
  }
}
