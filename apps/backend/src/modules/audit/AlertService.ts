import { EventBus } from './EventBus';
import { AuditEvent, AuditEventType } from './types';
import { logger } from '../../utils/Logger';

export class AlertService {
  /**
   * Initializes the alert service, subscribing to the EventBus to trigger notifications on anomalies.
   */
  static initialize() {
    logger.info('[AlertService] Initializing and subscribing to EventBus...');

    EventBus.on('audit_event', (event: AuditEvent) => {
      // 1. Alert on Execution Failed
      if (event.type === AuditEventType.EXECUTION_FAILED) {
        this.triggerAlert('EXECUTION_FAILED', `Execution ${event.executionId} failed. Reason: ${event.payload?.message}`);
      }
    });

    EventBus.on('ExecutionRetry', (retryLog: any) => {
      // 2. Alert on High Retry Count (e.g. > 3)
      if (retryLog.attempt > 3) {
        this.triggerAlert('HIGH_RETRY_COUNT', `Execution ${retryLog.executionId} has retried ${retryLog.attempt} times.`);
      }
      
      // 3. Alert on Repeated Timeout
      if (retryLog.reason && retryLog.reason.toLowerCase().includes('timeout')) {
        this.triggerAlert('TIMEOUT_WARNING', `Execution ${retryLog.executionId} experienced a timeout.`);
      }
    });

    EventBus.on('GasMetricsRecorded', (gasMetrics: any) => {
      // 4. Alert on Gas Spike
      // If actual gas is significantly higher than estimated gas (e.g., > 50% spike)
      if (gasMetrics.estimatedGas && gasMetrics.actualGas) {
        const est = Number(gasMetrics.estimatedGas);
        const actual = Number(gasMetrics.actualGas);
        if (est > 0 && actual > est * 1.5) {
          this.triggerAlert('GAS_SPIKE', `Execution ${gasMetrics.executionId} had a gas spike! Estimated: ${est}, Actual: ${actual}`);
        }
      }
    });
  }

  private static triggerAlert(alertType: string, message: string) {
    // In the future, this would integrate with Email/Discord/Telegram services
    logger.warn(`[ALERT] [${alertType}] ${message}`);
  }
}
