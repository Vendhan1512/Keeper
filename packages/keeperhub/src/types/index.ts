export interface KeeperHubConfig {
  baseUrl: string;
  apiKey: string;
  network: string;
  mcpServerUrl: string;
  timeoutMs: number;
  retryLimit: number;
  environment: 'development' | 'production' | 'test';
  submissionTimeoutMs?: number;
  confirmationTimeoutMs?: number;
  finalizationTimeoutMs?: number;
  demoMode?: boolean;
  demoMaxValueEth?: string;
}

export enum SupportedAction {
  NATIVE_TRANSFER = "NATIVE_TRANSFER",
  ERC20_TRANSFER = "ERC20_TRANSFER",
  ERC20_APPROVAL = "ERC20_APPROVAL",
  TOKEN_SWAP = "TOKEN_SWAP",
  STAKING = "STAKING",
  UNSTAKING = "UNSTAKING",
  REWARD_CLAIM = "REWARD_CLAIM",
  BRIDGE_REQUEST = "BRIDGE_REQUEST",
  GENERIC_CALL = "GENERIC_CALL"
}

export enum ExecutionStatus {
  CREATED = "CREATED",
  QUEUED = "QUEUED",
  VALIDATING = "VALIDATING",
  READY = "READY",
  SUBMITTING = "SUBMITTING",
  SUBMITTED = "SUBMITTED",
  MEMPOOL = "MEMPOOL",
  MINED = "MINED",
  PENDING = "PENDING",
  CONFIRMED = "CONFIRMED",
  FINALIZED = "FINALIZED",
  FAILED = "FAILED",
  RETRYING = "RETRYING",
  CANCELLED = "CANCELLED",
  TIMEOUT = "TIMEOUT",
  PENDING_CONFIRMATION = "PENDING_CONFIRMATION",
  BLOCKED = "BLOCKED",
  COMPLETED = "COMPLETED"
}

export enum ExecutionPriority {
  LOW = "LOW",
  NORMAL = "NORMAL",
  HIGH = "HIGH",
  CRITICAL = "CRITICAL"
}

export enum ErrorCategory {
  NETWORK = "NETWORK",
  GAS = "GAS",
  RPC = "RPC",
  SIMULATION = "SIMULATION",
  WALLET = "WALLET",
  PERMISSION = "PERMISSION",
  TIMEOUT = "TIMEOUT",
  VALIDATION = "VALIDATION",
  UNKNOWN = "UNKNOWN"
}

export interface ExecutionError {
  category: ErrorCategory;
  message: string;
  code?: string;
}

export interface ExecutionResponse {
  success: boolean;
  transactionHash?: string;
  error?: string | ExecutionError;
}

export interface ExecutionRequest {
  executionId: string;
  wallet: string;
  chain: string;
  action: SupportedAction | string;
  parameters: Record<string, any>;
  priority: ExecutionPriority;
  createdAt: string;
  requestedBy: string;
  sourceAgent: string;
  idempotencyKey?: string;
  dependsOn?: string[];
}

export interface ExecutionRecord {
  executionId: string;
  status: ExecutionStatus;
  wallet: string;
  chain: string;
  action: SupportedAction | string;
  parameters: Record<string, any>;
  gasEstimate?: string;
  transactionHash?: string;
  createdAt: string;
  updatedAt: string;
  error?: string;
  retryCount: number;
  idempotencyKey?: string;
}
