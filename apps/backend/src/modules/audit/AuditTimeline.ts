import { auditRepository } from './AuditRepository';
import { AuditEvent, AIReasoningLog, ExecutionLog } from './types';

export interface TimelineEntry {
  timestamp: string;
  type: string;
  source: string;
  description: string;
  details?: any;
}

export class AuditTimeline {
  /**
   * Reconstructs the chronological flow of an execution
   */
  static generateTimeline(executionId: string): TimelineEntry[] {
    const events = auditRepository.getEventsByExecutionId(executionId);
    
    // Sort chronologically just in case
    const sorted = events.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    
    return sorted.map(e => ({
      timestamp: e.timestamp,
      type: e.type,
      source: e.sourceModule,
      description: this.generateDescription(e),
      details: e.payload
    }));
  }

  private static generateDescription(event: AuditEvent): string {
    switch (event.type) {
      case 'AgentStarted': return 'AI Agent process initialized';
      case 'IntentRecognized': return `Intent matched: ${event.payload?.action || 'Unknown'}`;
      case 'PortfolioFetched': return 'Wallet portfolio and state loaded';
      case 'RiskCalculated': return 'Risk analysis completed';
      case 'DecisionGenerated': return 'Execution strategy selected';
      case 'ExecutionQueued': return 'Transaction pushed to Execution Engine';
      case 'KeeperHubInvoked': return 'MCP tool invoked via KeeperHub Adapter';
      case 'TransactionSubmitted': return `Transaction submitted to mempool (Hash: ${event.payload?.txHash || 'N/A'})`;
      case 'TransactionConfirmed': return 'Block confirmed by network';
      case 'ExecutionCompleted': return 'Pipeline execution marked successfully completed';
      case 'ExecutionFailed': return `Pipeline execution failed: ${event.payload?.message || 'Unknown error'}`;
      default: return `Event ${event.type} recorded`;
    }
  }

  static getFullTrace(executionId: string) {
    return {
      executionId,
      timeline: this.generateTimeline(executionId),
      reasoning: auditRepository.getReasoningLog(executionId) || null,
      executionData: auditRepository.getExecutionLog(executionId) || null
    };
  }
}
