import { ExecutionStatus, ErrorCategory, ExecutionError } from "../types";
import { clientLogger } from "../utils/logger";

export class ExecutionTracker {
  private status: ExecutionStatus = ExecutionStatus.CREATED;
  private error: ExecutionError | null = null;
  private transactionHash: string | null = null;
  private timestamps: Record<string, number> = {};
  
  constructor(public readonly executionId: string) {
    this.timestamps[ExecutionStatus.CREATED] = Date.now();
  }

  transition(newStatus: ExecutionStatus, error?: ExecutionError, txHash?: string) {
    clientLogger.info(`[${this.executionId}] Transition: ${this.status} -> ${newStatus}`);
    this.status = newStatus;
    this.timestamps[newStatus] = Date.now();
    
    if (error) {
      this.error = error;
      clientLogger.error(`[${this.executionId}] Error logged: [${error.category}] ${error.message}`);
    }

    if (txHash) {
      this.transactionHash = txHash;
    }
  }

  getStatus(): ExecutionStatus {
    return this.status;
  }
  
  getError(): ExecutionError | null {
    return this.error;
  }

  getTransactionHash(): string | null {
    return this.transactionHash;
  }

  getTimestamps(): Record<string, number> {
    return this.timestamps;
  }
}
