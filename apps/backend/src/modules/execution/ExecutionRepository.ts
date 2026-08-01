import { ExecutionRecord, ExecutionRequest, ExecutionStatus } from "@keeperhub/sdk";
import { redisClient } from "../../services/redis";
import { DatabaseService } from "../../services/db";

export class ExecutionRepository {
  private static readonly HASH_KEY = "keeperhub:execution_records";

  static async saveRequest(req: ExecutionRequest): Promise<ExecutionRecord> {
    const record: ExecutionRecord = {
      executionId: req.executionId,
      status: ExecutionStatus.CREATED,
      wallet: req.wallet,
      chain: req.chain,
      action: req.action,
      parameters: req.parameters,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      retryCount: 0,
      idempotencyKey: req.idempotencyKey
    };
    
    await redisClient.hset(this.HASH_KEY, req.executionId, JSON.stringify(record));
    await DatabaseService.saveExecution({
      id: req.executionId,
      walletId: req.wallet,
      action: req.action,
      parameters: req.parameters,
      status: ExecutionStatus.CREATED,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt
    });
    console.log(`[Repository] Persisted new ExecutionRecord [${req.executionId}] to Redis and PostgreSQL Store`);
    return record;
  }

  static async updateStatus(executionId: string, status: ExecutionStatus, updates: Partial<ExecutionRecord> = {}) {
    const recordJson = await redisClient.hget(this.HASH_KEY, executionId);
    if (recordJson) {
      const record: ExecutionRecord = JSON.parse(recordJson);
      record.status = status;
      record.updatedAt = new Date().toISOString();
      Object.assign(record, updates);
      await redisClient.hset(this.HASH_KEY, executionId, JSON.stringify(record));
      await DatabaseService.updateExecutionStatus(executionId, status, updates);
    }
  }

  static async findById(executionId: string): Promise<ExecutionRecord | undefined> {
    const recordJson = await redisClient.hget(this.HASH_KEY, executionId);
    return recordJson ? JSON.parse(recordJson) : undefined;
  }

  /**
   * Idempotency Check Mechanism (Step 2.12)
   */
  static async findByIdempotencyKey(key: string): Promise<ExecutionRecord | undefined> {
    const allRecords = await redisClient.hgetall(this.HASH_KEY);
    for (const recordJson of Object.values(allRecords)) {
      const record: ExecutionRecord = JSON.parse(recordJson);
      if (record.idempotencyKey === key) return record;
    }
    return undefined;
  }
}
