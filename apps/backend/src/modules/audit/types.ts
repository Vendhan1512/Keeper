export enum AuditEventType {
  AGENT_STARTED = "AgentStarted",
  INTENT_RECOGNIZED = "IntentRecognized",
  PORTFOLIO_FETCHED = "PortfolioFetched",
  RISK_CALCULATED = "RiskCalculated",
  DECISION_GENERATED = "DecisionGenerated",
  EXECUTION_QUEUED = "ExecutionQueued",
  KEEPERHUB_INVOKED = "KeeperHubInvoked",
  TRANSACTION_SUBMITTED = "TransactionSubmitted",
  TRANSACTION_CONFIRMED = "TransactionConfirmed",
  EXECUTION_COMPLETED = "ExecutionCompleted",
  EXECUTION_FAILED = "ExecutionFailed",
}

export interface AuditEvent {
  id: string;
  executionId?: string; // Optional, to group events into a timeline
  type: AuditEventType | string;
  timestamp: string;
  sourceModule: string; // e.g., 'Agent', 'Execution', 'Wallet'
  payload: any;
}

export interface AIReasoningLog {
  goal: string;
  portfolioSummary: string;
  detectedRisks: string[];
  chosenStrategy: string;
  confidence: number;
  selectedTool: string;
  expectedOutcome: string;
}

export interface ExecutionLog {
  executionId: string;
  wallet: string;
  chain: string;
  action: string;
  parameters: Record<string, any>;
  status: string;
  gasEstimate?: string;
  gasUsed?: string;
  retryCount: number;
  transactionHash?: string;
  explorerUrl?: string;
  confirmationTime?: string;
}

export enum FailureCategory {
  RPC_NETWORK = 'RPC_NETWORK',
  GAS_PRICING = 'GAS_PRICING',
  CONTRACT_REVERT = 'CONTRACT_REVERT',
  WALLET_PERMISSION = 'WALLET_PERMISSION',
  UNKNOWN = 'UNKNOWN'
}

export interface RetryLog {
  executionId: string;
  reason: string;
  attempt: number;
  delayMs: number;
  previousStatus: string;
  nextStatus: string;
  timestamp: string;
}

export interface GasMetrics {
  executionId: string;
  chain: string;
  estimatedGas: string;
  actualGas: string;
  gasDifference: string;
  cost: string;
}

export interface SystemMetrics {
  totalExecutions: number;
  successRate: number;
  failureRate: number;
  averageConfirmationTimeMs: number;
  averageExecutionTimeMs: number;
  averageRetryCount: number;
  totalGasConsumption: number;
}
