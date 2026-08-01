import { auditRepository } from './AuditRepository';
import { SystemMetrics, FailureCategory, ExecutionLog } from './types';

export class MetricsService {
  static getSystemMetrics(): SystemMetrics {
    const executions = auditRepository.getAllExecutionLogs();
    const totalExecutions = executions.length;
    
    let successful = 0;
    let failed = 0;
    let totalRetryCount = 0;

    // Time calculations
    let completedCount = 0;
    let totalExecutionTimeMs = 0;
    let totalConfirmationTimeMs = 0;

    const gasLogs = auditRepository.getAllGasMetrics();
    let totalGasConsumption = 0;

    for (const log of gasLogs) {
      if (log.actualGas && !isNaN(Number(log.actualGas))) {
        totalGasConsumption += Number(log.actualGas);
      }
    }

    for (const exec of executions) {
      totalRetryCount += exec.retryCount;
      if (exec.status === 'completed' || exec.status === 'success') {
        successful++;
      } else if (exec.status === 'failed') {
        failed++;
      }
    }

    // Attempt to calculate execution and confirmation times from events
    // This requires cross-referencing events to get start/end times per execution
    for (const exec of executions) {
        const events = auditRepository.getEventsByExecutionId(exec.executionId);
        if (!events || events.length === 0) continue;
        
        events.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
        
        const startTime = new Date(events[0].timestamp).getTime();
        
        // Find confirmation
        const confirmedEvent = events.find(e => e.type === 'TransactionConfirmed');
        const submitEvent = events.find(e => e.type === 'TransactionSubmitted');
        
        if (confirmedEvent && submitEvent) {
            totalConfirmationTimeMs += new Date(confirmedEvent.timestamp).getTime() - new Date(submitEvent.timestamp).getTime();
            completedCount++;
        }
        
        const endEvent = events.find(e => e.type === 'ExecutionCompleted' || e.type === 'ExecutionFailed');
        if (endEvent) {
             totalExecutionTimeMs += new Date(endEvent.timestamp).getTime() - startTime;
        }
    }

    const successRate = totalExecutions > 0 ? (successful / totalExecutions) * 100 : 0;
    const failureRate = totalExecutions > 0 ? (failed / totalExecutions) * 100 : 0;
    const averageRetryCount = totalExecutions > 0 ? totalRetryCount / totalExecutions : 0;
    
    const averageExecutionTimeMs = totalExecutions > 0 ? totalExecutionTimeMs / totalExecutions : 0;
    const averageConfirmationTimeMs = completedCount > 0 ? totalConfirmationTimeMs / completedCount : 0;

    return {
      totalExecutions,
      successRate,
      failureRate,
      averageConfirmationTimeMs,
      averageExecutionTimeMs,
      averageRetryCount,
      totalGasConsumption
    };
  }

  static getFailureAnalytics(): Record<string, number> {
    const events = auditRepository.getAllEvents();
    const failureEvents = events.filter(e => e.type === 'ExecutionFailed');

    const counts: Record<string, number> = {
      [FailureCategory.RPC_NETWORK]: 0,
      [FailureCategory.GAS_PRICING]: 0,
      [FailureCategory.CONTRACT_REVERT]: 0,
      [FailureCategory.WALLET_PERMISSION]: 0,
      [FailureCategory.UNKNOWN]: 0
    };

    for (const failure of failureEvents) {
      const msg = failure.payload?.message?.toLowerCase() || '';
      if (msg.includes('rpc') || msg.includes('network') || msg.includes('timeout')) {
        counts[FailureCategory.RPC_NETWORK]++;
      } else if (msg.includes('gas') || msg.includes('underpriced') || msg.includes('fee')) {
        counts[FailureCategory.GAS_PRICING]++;
      } else if (msg.includes('revert') || msg.includes('contract')) {
        counts[FailureCategory.CONTRACT_REVERT]++;
      } else if (msg.includes('permission') || msg.includes('unauthorized') || msg.includes('signer')) {
        counts[FailureCategory.WALLET_PERMISSION]++;
      } else {
        counts[FailureCategory.UNKNOWN]++;
      }
    }

    return counts;
  }
}
