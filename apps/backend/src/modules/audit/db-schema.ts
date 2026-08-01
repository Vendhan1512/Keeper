/**
 * Phase 3 - Step 5.16: Database Tables
 * 
 * This file serves as architectural documentation for the upcoming Database schema implementation.
 * Currently, KEEPER2 relies on in-memory representations via `AuditRepository`.
 * When migrating to a relational database (e.g., PostgreSQL with Prisma/TypeORM), these
 * structures will act as the canonical entity definitions.
 */

export interface AuditEventEntity {
  id: string; // Primary Key (UUID)
  executionId: string | null; // Foreign Key to Execution (Nullable for generic events)
  type: string; // Varchar
  timestamp: Date; // Timestamp
  sourceModule: string; // Varchar
  payload: Record<string, any>; // JSONB
}

export interface MetricsSnapshotEntity {
  id: number; // Primary Key, Auto Increment
  metricName: string; // Varchar (e.g., 'SuccessRate', 'AverageGas')
  metricValue: number; // Decimal/Float
  recordedAt: Date; // Timestamp
}

export interface RetryHistoryEntity {
  id: number; // Primary Key, Auto Increment
  executionId: string; // Foreign Key to Execution
  attempt: number; // Integer
  reason: string; // Text
  previousStatus: string; // Varchar
  nextStatus: string; // Varchar
  timestamp: Date; // Timestamp
}

export interface ExecutionLogEntity {
  executionId: string; // Primary Key (UUID)
  wallet: string; // Varchar (Indexed)
  chain: string; // Varchar
  action: string; // Varchar
  parameters: Record<string, any>; // JSONB
  status: string; // Varchar
  gasEstimate: string | null; // Varchar
  gasUsed: string | null; // Varchar
  retryCount: number; // Integer, Default 0
  transactionHash: string | null; // Varchar (Indexed)
  explorerUrl: string | null; // Varchar
  confirmationTime: Date | null; // Timestamp
}
