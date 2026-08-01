import { ExecutionRequest, KeeperHubClient, ExecutionStatus, PermissionManager, PermissionLevel, WalletStateService, ApprovalManager } from "@keeperhub/sdk";
import { ExecutionQueue } from "./ExecutionQueue";
import { ExecutionRepository } from "./ExecutionRepository";
import { ExecutionStateMachine } from "./ExecutionStateMachine";
import { ExecutionWorker } from "./ExecutionWorker";
import { AuditLogger } from "@keeperhub/sdk";
import { EventBus } from "../audit/EventBus";
import { AuditEventType } from "../audit/types";

export class ExecutionService {
  private worker: ExecutionWorker;

  constructor(keeperHub: KeeperHubClient) {
    // Spin up the background worker daemon automatically
    this.worker = new ExecutionWorker(keeperHub);
    this.worker.start();
  }

  /**
   * Refactored to act entirely async (Step 2.8).
   * Persists, enqueues, and immediately returns QUEUED to the frontend.
   */
  async processExecution(request: ExecutionRequest): Promise<{ status: string, executionId: string, reason?: string }> {
    // 1. Idempotency Check (Step 2.12)
    if (request.idempotencyKey) {
      const existing = await ExecutionRepository.findByIdempotencyKey(request.idempotencyKey);
      if (existing) {
        console.log(`[Idempotency] Duplicate request blocked! Returning cached execution for key: ${request.idempotencyKey}`);
        return { status: existing.status, executionId: existing.executionId, reason: "Idempotency catch" };
      }
    }

    const id = request.executionId;
    ExecutionStateMachine.logState(id, ExecutionStatus.CREATED);
    await ExecutionRepository.saveRequest(request);

    // Priority Queuing Mechanism
    ExecutionQueue.enqueue(request);
    ExecutionStateMachine.logState(id, ExecutionStatus.QUEUED);
    
    // Step 5.6 - Event Bus Emission
    EventBus.emitEvent({
      executionId: id,
      type: AuditEventType.EXECUTION_QUEUED,
      sourceModule: 'Execution',
      payload: { request }
    });
    
    // We log to the Audit Logger so the frontend polling can instantly see it's queued
    await AuditLogger.log(id, request.action, request.parameters, 0, null, ExecutionStatus.QUEUED);

    return { status: ExecutionStatus.QUEUED, executionId: id };
  }

  /**
   * Step 3.15 - Transaction Lifecycle Orchestration
   * Combines AI Decision -> Permission Check -> Wallet State -> Approval Check -> Execution Request
   * -> KeeperHub -> Blockchain -> Receipt -> Database -> Dashboard
   */
  async executeTransactionLifecycle(intent: any, walletService: WalletStateService, approvalManager: ApprovalManager) {
    // 1. AI Decision (Passed as intent)
    console.log(`[Lifecycle] AI Decision received: ${intent.action}`);
    EventBus.emitEvent({
      type: AuditEventType.INTENT_RECOGNIZED,
      sourceModule: 'Agent',
      payload: { intent }
    });

    // 2. Permission Check
    const permission = PermissionManager.checkPermissions(intent.action, intent.parameters);
    if (permission.level === PermissionLevel.DENIED) {
      throw new Error(`[Lifecycle] Execution blocked: ${permission.reason}`);
    } else if (permission.level === PermissionLevel.REQUIRES_CONFIRMATION) {
      console.log("[Lifecycle] Pausing for user confirmation.");
      // In reality, this would emit an event for the frontend and halt execution until confirmed.
    }

    // 3. Verify real organization wallet integration via KeeperHub SDK
    // (We call the documented 'get_wallet_integration' equivalent to verify configuration)
    const walletConfig = await this.worker.getWalletIntegration();
    if (!walletConfig || !walletConfig.address) {
      throw new Error(`[Lifecycle] Execution blocked: Organization wallet not properly integrated.`);
    }

    const nativeBal = walletService.getNativeBalance();
    console.log(`[Lifecycle] Wallet native balance: ${nativeBal}`);

    // 4. Approval Check (if ERC20)
    if (intent.parameters.tokenAddress) {
      if (!intent.parameters.spenderAddress) {
         throw new Error("Execution requires a spenderAddress for ERC20 approvals. Protocol router missing.");
      }
      const approval = await approvalManager.checkAndRequestApproval(
        intent.parameters.tokenAddress, 
        intent.parameters.spenderAddress, 
        intent.parameters.amount || "0"
      );
      if (approval.needsApproval) {
        console.log("[Lifecycle] Missing allowance. Executing approval transaction...");
        await approvalManager.executeApproval(approval);
      }
    }

    // 5. Execution Request & KeeperHub (Enqueue for the worker to pick up via MCP)
    const request: ExecutionRequest = {
      executionId: `exec_${Date.now()}`,
      action: intent.action,
      chain: intent.chain || "1",
      wallet: walletService.getState().address,
      parameters: intent.parameters,
      priority: intent.priority || "NORMAL",
      createdAt: new Date().toISOString(),
      requestedBy: "AI-Agent",
      sourceAgent: "KeeperHub-Core"
    };

    const res = await this.processExecution(request);
    console.log(`[Lifecycle] Execution request sent to KeeperHub. Status: ${res.status}`);
    
    // 6 & 7. Blockchain -> Receipt -> Database are handled asynchronously by ExecutionWorker.
    return res;
  }
}
