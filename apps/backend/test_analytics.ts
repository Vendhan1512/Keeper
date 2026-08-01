import { auditRepository } from './src/modules/audit/AuditRepository';
import { MetricsService } from './src/modules/audit/MetricsService';
import { AuditService } from './src/modules/audit/service';
import { AuditEventType, FailureCategory } from './src/modules/audit/types';

// Mock some executions
AuditService.recordExecutionLog('exec-1', {
  executionId: 'exec-1',
  wallet: '0x123',
  chain: 'ethereum',
  action: 'swap',
  parameters: {},
  status: 'completed',
  retryCount: 0
});

AuditService.recordExecutionLog('exec-2', {
  executionId: 'exec-2',
  wallet: '0x123',
  chain: 'ethereum',
  action: 'swap',
  parameters: {},
  status: 'failed',
  retryCount: 2
});

AuditService.recordGasMetrics('exec-1', {
  executionId: 'exec-1',
  chain: 'ethereum',
  estimatedGas: '100000',
  actualGas: '95000',
  gasDifference: '5000',
  cost: '0.005'
});

AuditService.recordRetry({
  executionId: 'exec-2',
  reason: 'nonce too low',
  attempt: 1,
  delayMs: 1000,
  previousStatus: 'pending',
  nextStatus: 'pending',
  timestamp: new Date().toISOString()
});

AuditService.recordRetry({
  executionId: 'exec-2',
  reason: 'RPC timeout',
  attempt: 2,
  delayMs: 2000,
  previousStatus: 'pending',
  nextStatus: 'failed',
  timestamp: new Date().toISOString()
});

auditRepository.appendEvent({
  id: 'evt-1',
  executionId: 'exec-2',
  type: AuditEventType.EXECUTION_FAILED,
  timestamp: new Date().toISOString(),
  sourceModule: 'Execution',
  payload: { message: 'RPC Timeout occurred while submitting transaction' }
});

const metrics = MetricsService.getSystemMetrics();
console.log('System Metrics:', metrics);

const failures = MetricsService.getFailureAnalytics();
console.log('Failure Analytics:', failures);
