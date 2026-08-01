import { ExecutionStatus } from "../types";
import { clientLogger } from "../utils/logger.js";
import { randomUUID } from "crypto";

export interface StructuredLog {
  timestamp: string;
  executionId: string;
  tool: string;
  parameters: Record<string, any>;
  durationMs: number;
  result: any;
  status: ExecutionStatus;
}

export class AuditLogger {
  static async log(
    executionId: string,
    tool: string,
    parameters: Record<string, any>,
    durationMs: number,
    result: any,
    status: ExecutionStatus
  ): Promise<void> {
    try {
      // @ts-ignore - cross workspace boundary
      const { DatabaseService } = await import('../../../apps/backend/src/services/db.js');
      
      const eventPayload = {
        tool,
        parameters,
        durationMs,
        result,
        status
      };

      await DatabaseService.saveAuditEvent({
        id: `evt_${randomUUID()}`,
        executionId,
        type: 'EXECUTION_LOG',
        sourceModule: 'KeeperHub-Core',
        payload: eventPayload,
        timestamp: new Date().toISOString()
      });

      clientLogger.info(`[AUDIT] Logged structured execution trace for [${executionId}] to DB`);
    } catch (e: any) {
      clientLogger.error(`[AUDIT] Failed to save log to DB: ${e.message}`);
    }
  }

  static async getHistory(): Promise<StructuredLog[]> {
    try {
      // @ts-ignore
      const { DatabaseService } = await import('../../../apps/backend/src/services/db.js');
      const events = await DatabaseService.getAllAuditEvents();
      
      // Map Prisma AuditEvents back to StructuredLog format for legacy compatibility
      return events.map((e: any) => ({
        timestamp: e.timestamp,
        executionId: e.executionId,
        tool: e.payload.tool,
        parameters: e.payload.parameters,
        durationMs: e.payload.durationMs,
        result: e.payload.result,
        status: e.payload.status
      })).sort((a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    } catch (e: any) {
      clientLogger.error(`[AUDIT] Failed to fetch history from DB: ${e.message}`);
      return [];
    }
  }
}
