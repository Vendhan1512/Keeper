import type { AuditEvent, AIReasoningLog, ExecutionLog, RetryLog, GasMetrics } from './types.js';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  datasourceUrl: process.env.DATABASE_URL || 'postgresql://user:password@localhost:5432/keeperhub'
} as any);

export class AuditRepository {
  async appendEvent(event: AuditEvent): Promise<void> {
    const data: any = {
      id: event.id,
      type: event.type,
      sourceModule: event.sourceModule,
      payload: event.payload as object,
      timestamp: new Date(event.timestamp)
    };
    if (event.executionId) {
      data.executionId = event.executionId;
    }
    
    await prisma.auditEvent.create({ data });
  }

  async saveReasoningLog(executionId: string, log: AIReasoningLog): Promise<void> {
    await prisma.auditEvent.create({
      data: {
        executionId,
        type: 'REASONING',
        sourceModule: 'AI',
        payload: log as any
      }
    });
  }

  async saveExecutionLog(executionId: string, log: ExecutionLog): Promise<void> {
    await prisma.execution.update({
      where: { id: executionId },
      data: {
        status: log.status,
        action: log.action,
        transactionHash: log.transactionHash || null,
      }
    }).catch(e => console.error(`[AuditRepository] Failed to update execution log: ${e.message}`));
  }

  async getEventsByExecutionId(executionId: string): Promise<AuditEvent[]> {
    const events = await prisma.auditEvent.findMany({
      where: { executionId },
      orderBy: { timestamp: 'asc' }
    });
    return events as any[];
  }

  async getAllEvents(): Promise<AuditEvent[]> {
    const events = await prisma.auditEvent.findMany({
      orderBy: { timestamp: 'asc' }
    });
    return events as any[];
  }

  async getExecutionLog(executionId: string): Promise<ExecutionLog | undefined> {
    const ex = await prisma.execution.findUnique({ where: { id: executionId } });
    if (!ex) return undefined;
    return {
      executionId: ex.id,
      wallet: ex.walletId,
      action: ex.action,
      status: ex.status as any,
      chain: "mainnet",
      transactionHash: ex.transactionHash || undefined,
      parameters: ex.parameters as any,
      retryCount: ex.retryCount,
      gasEstimate: ex.gasEstimate || undefined,
      gasUsed: ex.gasUsed || undefined,
      explorerUrl: ex.explorerUrl || undefined
    };
  }

  async getReasoningLog(executionId: string): Promise<AIReasoningLog | undefined> {
    const event = await prisma.auditEvent.findFirst({
      where: { executionId, type: 'REASONING' }
    });
    return event ? (event.payload as any) : undefined;
  }

  async appendRetryLog(log: RetryLog): Promise<void> {
    await prisma.retryHistory.create({
      data: {
        executionId: log.executionId,
        attempt: log.attempt,
        reason: log.reason,
        previousStatus: log.previousStatus,
        nextStatus: log.nextStatus,
        timestamp: new Date(log.timestamp)
      }
    });
  }

  async saveGasMetrics(executionId: string, metrics: GasMetrics): Promise<void> {
    await prisma.execution.update({
      where: { id: executionId },
      data: {
        gasEstimate: metrics.estimatedGas,
        gasUsed: metrics.actualGas
      }
    }).catch(e => console.error(`[AuditRepository] Failed to save gas metrics: ${e.message}`));
  }

  async getRetryLogs(executionId?: string): Promise<RetryLog[]> {
    const whereArg = executionId ? { executionId } : {};
    const logs = await prisma.retryHistory.findMany({
      where: whereArg,
      orderBy: { timestamp: 'asc' }
    });
    return logs.map(l => ({
      ...l,
      timestamp: l.timestamp.toISOString()
    })) as any[];
  }

  async getGasMetrics(executionId: string): Promise<GasMetrics | undefined> {
    const ex = await prisma.execution.findUnique({ where: { id: executionId } });
    if (!ex || !ex.gasUsed) return undefined;
    return {
      executionId: ex.id,
      chain: "mainnet",
      estimatedGas: ex.gasEstimate || "0",
      actualGas: ex.gasUsed,
      gasDifference: "0",
      cost: "0"
    };
  }

  async getAllExecutionLogs(): Promise<ExecutionLog[]> {
    const executions = await prisma.execution.findMany();
    return executions.map(ex => ({
      executionId: ex.id,
      wallet: ex.walletId,
      action: ex.action,
      status: ex.status as any,
      chain: "mainnet",
      transactionHash: ex.transactionHash || undefined,
      parameters: ex.parameters as any,
      retryCount: ex.retryCount,
      gasEstimate: ex.gasEstimate || undefined,
      gasUsed: ex.gasUsed || undefined,
      explorerUrl: ex.explorerUrl || undefined
    }));
  }

  async getAllGasMetrics(): Promise<GasMetrics[]> {
    const executions = await prisma.execution.findMany({
      where: { gasUsed: { not: null } }
    });
    return executions.map(ex => ({
      executionId: ex.id,
      chain: "mainnet",
      estimatedGas: ex.gasEstimate || "0",
      actualGas: ex.gasUsed!,
      gasDifference: "0",
      cost: "0"
    }));
  }

  async searchExecutions(filters: any): Promise<ExecutionLog[]> {
    // simplified filter mapping
    const where: any = {};
    if (filters.wallet) where.walletId = filters.wallet;
    if (filters.executionId) where.id = filters.executionId;
    if (filters.transactionHash) where.transactionHash = filters.transactionHash;
    if (filters.status) where.status = filters.status;
    if (filters.action) where.action = filters.action;

    const executions = await prisma.execution.findMany({ where });
    return executions.map(ex => ({
      executionId: ex.id,
      wallet: ex.walletId,
      action: ex.action,
      status: ex.status as any,
      chain: "mainnet",
      transactionHash: ex.transactionHash || undefined,
      parameters: ex.parameters as any,
      retryCount: ex.retryCount,
      gasEstimate: ex.gasEstimate || undefined,
      gasUsed: ex.gasUsed || undefined,
      explorerUrl: ex.explorerUrl || undefined
    }));
  }
}

export const auditRepository = new AuditRepository();
