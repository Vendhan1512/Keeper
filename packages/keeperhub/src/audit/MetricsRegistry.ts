import { AuditLogger } from "./AuditLogger";
import { ExecutionStatus } from "../types";

export interface DashboardMetrics {
  totalExecutions: number;
  successRate: number; // percentage 0-100
  averageDurationMs: number;
  toolUsage: Record<string, number>;
  retryCount: number;
  failureReasons: Record<string, number>;
}

export class MetricsRegistry {
  static getMetrics(): DashboardMetrics {
    const history = AuditLogger.getHistory();
    const total = history.length;
    
    if (total === 0) {
      return {
        totalExecutions: 0,
        successRate: 0,
        averageDurationMs: 0,
        toolUsage: {},
        retryCount: 0,
        failureReasons: {}
      };
    }

    const completed = history.filter(h => h.status === ExecutionStatus.COMPLETED || h.status === ExecutionStatus.FINALIZED);
    const successRate = Math.round((completed.length / total) * 100);
    
    const totalDuration = completed.reduce((sum, h) => sum + h.durationMs, 0);
    const averageDurationMs = completed.length > 0 ? Math.round(totalDuration / completed.length) : 0;
    
    // Calculate Tool Usage
    const toolUsage: Record<string, number> = {};
    const failureReasons: Record<string, number> = {};

    history.forEach(h => {
      if (!toolUsage[h.tool]) toolUsage[h.tool] = 0;
      toolUsage[h.tool]++;

      if ([ExecutionStatus.FAILED, ExecutionStatus.BLOCKED, ExecutionStatus.CANCELLED].includes(h.status)) {
        const reason = h.parameters?.error || h.result?.error || "Unknown Error";
        if (!failureReasons[reason]) failureReasons[reason] = 0;
        failureReasons[reason]++;
      }
    });

    // Mock retry count based on failures encountered historically
    const failedCount = history.filter(h => h.status === ExecutionStatus.FAILED).length;
    const retryCount = failedCount * 2; // Assuming we tried twice per failure

    return {
      totalExecutions: total,
      successRate,
      averageDurationMs,
      toolUsage,
      retryCount,
      failureReasons
    };
  }
}
