import { Request, Response } from 'express';
import { KeeperHubClient, ExecutionRequest, AuditLogger, MetricsRegistry, ExecutionPriority, ExecutionStatus } from '@keeperhub/sdk';
import { buildAgentGraph } from '@keeperhub/ai';
import { ExecutionService } from './ExecutionService';
import { executionEmitter } from './ExecutionEventEmitter';
import { ExecutionRepository } from './ExecutionRepository';
import { ExecutionQueue } from './ExecutionQueue';
import { ExecutionStateMachine } from './ExecutionStateMachine';

const keeperHub = new KeeperHubClient();
let isConnected = false;
let executionService: ExecutionService;

const ensureConnected = async () => {
  if (!isConnected) {
    await keeperHub.authenticate();
    await keeperHub.connectMCP();
    executionService = new ExecutionService(keeperHub);
    isConnected = true;
  }
};

export const planExecution = async (req: Request, res: Response) => {
  try {
    const { walletAddress, userRequest } = req.body;
    if (!walletAddress) {
      return res.status(400).json({ error: "Missing walletAddress" });
    }
    
    // Leverage LangGraph for planning (AI Package)
    const graph = buildAgentGraph();
    const result = await graph.invoke({ walletAddress, userRequest: userRequest || "Analyze portfolio" });
    
    res.json({
      success: true,
      plan: result.executionPlan
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const runExecution = async (req: Request, res: Response) => {
  try {
    const { action, parameters, wallet, userId, chainId } = req.body;
    
    await ensureConnected();

    // Map external payload to Universal Execution Schema (Step 2.3)
    const authenticatedUser = (req as any).user;
    if (!authenticatedUser || !authenticatedUser.userId || !authenticatedUser.wallet) {
      throw new Error("Authentication required: missing valid user session or wallet context.");
    }

    const executionRequest: ExecutionRequest = keeperHub.execution.buildRequest(
      authenticatedUser.userId,
      authenticatedUser.wallet,
      chainId || 'ethereum',
      action,
      parameters || {},
      ExecutionPriority.HIGH, // Automatically flags UI-based requests as HIGH priority
      'Dashboard' 
    );

    // Pass through the strict Backend Pipeline Service (Step 2.2)
    // Now executes asynchronously via Queue
    const result = await executionService.processExecution(executionRequest);
    
    res.json({
      success: true,
      executionId: result.executionId,
      status: result.status,
      reason: result.reason
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getExecution = async (req: Request, res: Response) => {
  const { id } = req.params;
  
  // Checking in-memory Audit logs for the execution state
  const history = await AuditLogger.getHistory();
  const log = history.find(h => h.executionId === id);
  
  if (log) {
    return res.json({ success: true, status: log.status, log });
  }

  res.json({ success: true, status: "PENDING", executionId: id });
};

export const streamExecution = async (req: Request, res: Response) => {
  const { id } = req.params;
  
  // Step 2.15 - Setup Server-Sent Events (SSE)
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const onTransition = (data: any) => {
    if (data.executionId === id) {
      res.write(`data: ${JSON.stringify(data)}\n\n`);
      
      const terminalStates = [
        ExecutionStatus.COMPLETED, 
        ExecutionStatus.FINALIZED, 
        ExecutionStatus.FAILED, 
        ExecutionStatus.CANCELLED, 
        ExecutionStatus.TIMEOUT, 
        ExecutionStatus.BLOCKED
      ];
      
      if (terminalStates.includes(data.state)) {
        res.write(`event: end\ndata: ${JSON.stringify({ message: "Terminal state reached" })}\n\n`);
      }
    }
  };

  executionEmitter.on('transition', onTransition);
  
  req.on('close', () => {
    executionEmitter.off('transition', onTransition);
  });
};

export const cancelExecution = async (req: Request, res: Response) => {
  const { id } = req.params;
  const record = await ExecutionRepository.findById(id);
  
  if (!record) return res.status(404).json({ error: "Not found" });
  
  const terminalStates = [
    ExecutionStatus.COMPLETED, 
    ExecutionStatus.FINALIZED, 
    ExecutionStatus.FAILED, 
    ExecutionStatus.CANCELLED
  ];
  
  if (terminalStates.includes(record.status)) {
    return res.status(400).json({ error: "Cannot cancel a terminal execution" });
  }

  // Remove from queue if it hasn't been picked up by the worker yet
  ExecutionQueue.removeFromQueue(id);

  ExecutionStateMachine.logState(id, ExecutionStatus.CANCELLED, { reason: "User triggered cancellation" });
  await ExecutionRepository.updateStatus(id, ExecutionStatus.CANCELLED);
  
  res.json({ success: true, status: ExecutionStatus.CANCELLED });
};

export const getExecutionHistory = async (req: Request, res: Response) => {
  try {
    const history = await AuditLogger.getHistory();
    res.json({ success: true, history });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getExecutionMetrics = async (req: Request, res: Response) => {
  try {
    const metrics = MetricsRegistry.getMetrics();
    res.json({ success: true, metrics });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};
