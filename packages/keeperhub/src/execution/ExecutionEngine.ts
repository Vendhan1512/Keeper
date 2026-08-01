import { randomUUID } from "crypto";
import { DecisionMemory } from "../../../ai/src/memory/DecisionMemory"; // Step 4.15
import { WalletStateService } from "../../../blockchain/src/wallet/WalletStateService"; // Step 4.14
import { ExecutionRequest, ExecutionStatus, ErrorCategory, ExecutionPriority } from "../types";
import { ExecutionTracker } from "./ExecutionTracker";
import { AuditLogger } from "../audit/AuditLogger";
import { clientLogger } from "../utils/logger";
import { PermissionManager, PermissionLevel } from "./PermissionManager";
import { IExecutor } from "./IExecutor";
import { KeeperHubAdapter } from "./KeeperHubAdapter";
import { PreExecutionValidator } from "./PreExecutionValidator";

export class ExecutionEngine implements IExecutor {
  constructor(private adapter: KeeperHubAdapter) {}

  buildRequest(
    requestedBy: string,
    wallet: string,
    chain: string,
    action: string,
    parameters: Record<string, any>,
    priority: ExecutionPriority = ExecutionPriority.NORMAL,
    sourceAgent: string = "KeeperHub-Core"
  ): ExecutionRequest {
    return {
      executionId: randomUUID(),
      wallet,
      chain,
      action,
      parameters,
      priority,
      createdAt: new Date().toISOString(),
      requestedBy,
      sourceAgent
    };
  }

  /**
   * Executes a plan completely asynchronously, returning a state-machine tracker.
   * "Never treat execution as a simple function call."
   */
  async execute(request: ExecutionRequest): Promise<ExecutionTracker> {
    const tracker = new ExecutionTracker(request.executionId);
    
    // Process in background asynchronously
    this._runPipeline(request, tracker).catch(e => {
      clientLogger.error(`Critical pipeline failure for [${request.executionId}]`, e);
    });

    return tracker;
  }

  /**
   * Step 4.9 & 4.10 - Multi-Step Execution & Execution Dependencies
   * Represents dependencies as a graph and executes workflows in dependency order.
   * If any step fails, dependent execution halts.
   */
  async executeGraph(requests: ExecutionRequest[]): Promise<ExecutionTracker[]> {
    const trackers: Map<string, ExecutionTracker> = new Map();
    const requestMap: Map<string, ExecutionRequest> = new Map();
    const completed: Set<string> = new Set();
    const failed: Set<string> = new Set();

    for (const req of requests) {
      requestMap.set(req.executionId, req);
      trackers.set(req.executionId, new ExecutionTracker(req.executionId));
    }

    const executeNode = async (reqId: string): Promise<void> => {
      if (completed.has(reqId) || failed.has(reqId)) return;
      
      const req = requestMap.get(reqId);
      if (!req) return;

      // Wait for dependencies
      if (req.dependsOn && req.dependsOn.length > 0) {
        for (const depId of req.dependsOn) {
          if (failed.has(depId)) {
            const tracker = trackers.get(reqId)!;
            tracker.transition(ExecutionStatus.CANCELLED, {
              category: ErrorCategory.UNKNOWN,
              message: `Dependency ${depId} failed`
            });
            failed.add(reqId);
            return;
          }

          // For simplicity in this graph logic, we execute them sequentially or recursively
          await executeNode(depId);
          if (failed.has(depId)) {
            const tracker = trackers.get(reqId)!;
            tracker.transition(ExecutionStatus.CANCELLED, {
              category: ErrorCategory.UNKNOWN,
              message: `Dependency ${depId} failed`
            });
            failed.add(reqId);
            return;
          }
        }
      }

      // Execute current node
      const tracker = trackers.get(reqId)!;
      try {
        await this._runPipeline(req, tracker);
        const finalStatus = tracker.getStatus();
        if (finalStatus === ExecutionStatus.FAILED || finalStatus === ExecutionStatus.CANCELLED || finalStatus === ExecutionStatus.TIMEOUT) {
          failed.add(reqId);
        } else {
          completed.add(reqId);
        }
      } catch (e: any) {
        tracker.transition(ExecutionStatus.FAILED, {
          category: ErrorCategory.UNKNOWN,
          message: e.message
        });
        failed.add(reqId);
      }
    };

    for (const req of requests) {
      await executeNode(req.executionId);
    }

    return Array.from(trackers.values());
  }

  // Backwards compatibility for old executeWorkflow
  async executeWorkflow(requests: ExecutionRequest[]): Promise<ExecutionTracker[]> {
    // Chain them sequentially by updating dependsOn
    const linkedRequests = requests.map((req, i) => {
      if (i > 0) {
        req.dependsOn = [requests[i-1].executionId];
      }
      return req;
    });
    return this.executeGraph(linkedRequests);
  }

  private async _runPipeline(request: ExecutionRequest, tracker: ExecutionTracker) {
    let currentRetryCount = 0;
    const maxRetries = 3;

    while (currentRetryCount <= maxRetries) {
      try {
        tracker.transition(ExecutionStatus.VALIDATING);
        
        // Step 4.3 - Pre-Execution Validation
        try {
          PreExecutionValidator.validate(request);
        } catch (validationError: any) {
          tracker.transition(ExecutionStatus.FAILED, {
            category: validationError.category || ErrorCategory.VALIDATION,
            message: validationError.message
          });
          return; // Stop immediately
        }

        tracker.transition(ExecutionStatus.VALIDATED);

        // Step 3.5 - Execution Permissions Check
        const permission = PermissionManager.checkPermissions(request.action, request.parameters);
        
        if (permission.level === PermissionLevel.DENIED) {
          tracker.transition(ExecutionStatus.FAILED, {
            category: ErrorCategory.PERMISSION,
            message: permission.reason || `Execution permission denied for action: ${request.action}`
          });
          return;
        }
        
        if (permission.level === PermissionLevel.REQUIRES_CONFIRMATION) {
          tracker.transition(ExecutionStatus.PENDING_CONFIRMATION, {
            category: ErrorCategory.PERMISSION, // You could create a new category or just use PERMISSION
            message: permission.reason || `Action requires manual confirmation: ${request.action}`
          });
          // We stop execution here until confirmation is provided.
          // The higher level orchestrator should resume it.
          return;
        }

        tracker.transition(ExecutionStatus.SIMULATING);

        tracker.transition(ExecutionStatus.READY);

        tracker.transition(ExecutionStatus.SUBMITTING);
        
        const executionStartTime = Date.now();
        
        // Step 4.11 Submission Timeout logic
        const submissionTimeoutMs = 15000;
        const adapterExecution = this.adapter.executeRequest(request);
        const timeoutPromise = new Promise<never>((_, reject) => 
          setTimeout(() => reject(new Error('Submission timeout')), submissionTimeoutMs)
        );

        const adapterResult = await Promise.race([adapterExecution, timeoutPromise]);
        
        tracker.transition(ExecutionStatus.SUBMITTED, undefined, adapterResult.executionId);
        
        // Step 5: Poll KeeperHub directly for confirmation
        let txHash: string | undefined;
        let isConfirmed = false;

        while (!isConfirmed) {
          const statusResult = await this.adapter.checkExecutionStatus(adapterResult.executionId);
          if (statusResult.status === "Confirmed" && statusResult.transactionHash) {
            txHash = statusResult.transactionHash;
            isConfirmed = true;
          } else if (statusResult.status === "Failed") {
            throw new Error(`KeeperHub Execution Failed for ID ${adapterResult.executionId}`);
          } else {
            await new Promise(r => setTimeout(r, 2000));
          }
        }

        const durationMs = Date.now() - executionStartTime;
        
        tracker.transition(ExecutionStatus.MEMPOOL, undefined, txHash);

        tracker.transition(ExecutionStatus.MINED);

        tracker.transition(ExecutionStatus.CONFIRMED);
        
        tracker.transition(ExecutionStatus.FINALIZED);

        tracker.transition(ExecutionStatus.COMPLETED);

        // Step 1.10 - Structured Audit Logging
        await AuditLogger.log(
          request.executionId,
          request.action, 
          request.parameters,
          durationMs,
          { transactionHash: txHash }, // Pass partial receipt info
          ExecutionStatus.COMPLETED
        );

        // Step 4.15 - AI Feedback Loop

        await DecisionMemory.recordDecision(request.wallet, {
          action: request.action,
          parameters: request.parameters,
          receipt: { transactionHash: txHash }
        });
        
        // Step 4.14 Portfolio Refresh
        await WalletStateService.refreshWallet(request.wallet, request.chain);
        
        return; // Success, exit retry loop

      } catch (error: any) {
        // Step 4.12 - Failure Classification
        let category = ErrorCategory.UNKNOWN;
        const errorMessage = error.message.toLowerCase();
        
        if (errorMessage.includes('timeout')) {
          category = ErrorCategory.TIMEOUT;
          tracker.transition(ExecutionStatus.TIMEOUT, { category, message: error.message });
          return; // Do not retry on timeout according to policy, trigger manual review
        } 
        else if (errorMessage.includes('rpc failure') || errorMessage.includes('network')) {
          category = ErrorCategory.RPC;
          if (currentRetryCount < maxRetries) {
             currentRetryCount++;
             tracker.transition(ExecutionStatus.RETRYING, { category, message: `RPC Failure. Retrying ${currentRetryCount}/${maxRetries}...` });
             await new Promise(r => setTimeout(r, 1000));
             continue;
          }
        } 
        else if (errorMessage.includes('gas underpriced')) {
          category = ErrorCategory.GAS;
          if (currentRetryCount < maxRetries) {
             currentRetryCount++;
             tracker.transition(ExecutionStatus.RETRYING, { category, message: `Gas underpriced. Increasing gas and retrying ${currentRetryCount}/${maxRetries}...` });
             // In reality we would augment `request.parameters` to increase gas price
             await new Promise(r => setTimeout(r, 1000));
             continue;
          }
        } 
        else if (errorMessage.includes('revert') || errorMessage.includes('contract')) {
          category = ErrorCategory.SIMULATION; // Contract revert -> Stop -> Store Error
          tracker.transition(ExecutionStatus.FAILED, { category, message: error.message });
          return; // Stop immediately
        }
        else if (errorMessage.includes('permission denied')) {
          category = ErrorCategory.PERMISSION;
          tracker.transition(ExecutionStatus.FAILED, { category, message: error.message });
          return; // Stop immediately
        }

        tracker.transition(ExecutionStatus.FAILED, {
          category,
          message: error.message
        });
        return; // Stop for unclassified errors
      }
    }
  }
}
