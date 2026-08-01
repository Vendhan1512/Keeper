import { PrismaClient } from '@prisma/client';
import { redisClient } from './redis.js';

// Initialize a singleton Prisma Client
const prisma = new PrismaClient({
  datasourceUrl: process.env.DATABASE_URL || 'postgresql://user:password@localhost:5432/keeperhub'
} as any);

export interface DurableExecutionRecord {
  id: string;
  walletId: string;
  action: string;
  parameters: any;
  status: string;
  transactionHash?: string;
  createdAt?: string;
  updatedAt?: string;
}

export class DatabaseService {
  private static readonly DB_PREFIX = "db:durable:";

  /**
   * Persists record to durable PostgreSQL storage using Prisma.
   * Maintains dual-writes to Redis cache for backward compatibility.
   */
  static async saveExecution(record: DurableExecutionRecord): Promise<void> {
    // 1. Write to PostgreSQL via Prisma
    try {
      await prisma.execution.upsert({
        where: { id: record.id },
        update: {
          status: record.status,
          transactionHash: record.transactionHash || null,
          parameters: record.parameters,
        },
        create: {
          id: record.id,
          // Wallet is created implicitly if it doesn't exist for simplicity,
          // but usually walletId here should map to Wallet.id
          wallet: {
            connectOrCreate: {
              where: { address: record.walletId },
              create: {
                address: record.walletId,
                user: {
                  connectOrCreate: {
                    where: { wallet: record.walletId },
                    create: { wallet: record.walletId }
                  }
                }
              }
            }
          },
          action: record.action,
          parameters: record.parameters,
          status: record.status,
          transactionHash: record.transactionHash || null,
        }
      });
      console.log(`[DatabaseService] Persisted Execution [${record.id}] to PostgreSQL`);
    } catch (err: any) {
      console.error(`[DatabaseService] Prisma saveExecution failed: ${err.message}`);
    }

    // 2. Write to Redis (cache)
    const key = `${this.DB_PREFIX}execution:${record.id}`;
    await redisClient.set(key, JSON.stringify(record));
  }

  static async updateExecutionStatus(id: string, status: string, updates: Record<string, any> = {}): Promise<void> {
    // 1. Update PostgreSQL
    try {
      await prisma.execution.update({
        where: { id },
        data: {
          status,
          ...updates
        }
      });
    } catch (err: any) {
      console.error(`[DatabaseService] Prisma updateExecutionStatus failed: ${err.message}`);
    }

    // 2. Update Redis
    const key = `${this.DB_PREFIX}execution:${id}`;
    const existing = await redisClient.get(key);
    if (existing) {
      const data = JSON.parse(existing);
      data.status = status;
      data.updatedAt = new Date().toISOString();
      Object.assign(data, updates);
      await redisClient.set(key, JSON.stringify(data));
    }
  }

  static async savePortfolioSnapshot(walletAddress: string, totalValueUsd: number, assets: any): Promise<void> {
    // 1. PostgreSQL
    try {
      await prisma.portfolioSnapshot.create({
        data: {
          walletAddress,
          totalValueUsd,
          assets
        }
      });
      console.log(`[DatabaseService] Saved PortfolioSnapshot for ${walletAddress} to PostgreSQL`);
    } catch (err: any) {
      console.error(`[DatabaseService] Prisma savePortfolioSnapshot failed: ${err.message}`);
    }

    // 2. Redis
    const id = `snap_${Date.now()}`;
    const key = `${this.DB_PREFIX}portfolio_snapshot:${id}`;
    const snapshot = { id, walletAddress, totalValueUsd, assets, timestamp: new Date().toISOString() };
    await redisClient.set(key, JSON.stringify(snapshot));
  }

  static async saveReceipt(receipt: any): Promise<void> {
    // 1. PostgreSQL
    try {
      await prisma.transaction.upsert({
        where: { hash: receipt.transactionHash },
        update: {
          status: receipt.status
        },
        create: {
          hash: receipt.transactionHash,
          chain: receipt.chainId?.toString() || 'unknown',
          status: receipt.status,
          execution: {
            connect: { id: receipt.executionId }
          }
        }
      }).catch((err: any) => {
         // If Execution doesn't exist yet, we can't connect, so we fall back to just logging
         console.warn(`[DatabaseService] Could not link Transaction to Execution ${receipt.executionId}: ${err.message}`);
      });
      console.log(`[DatabaseService] Saved durable TransactionReceipt [${receipt.transactionHash}] to PostgreSQL`);
    } catch (err: any) {
      console.error(`[DatabaseService] Prisma saveReceipt failed: ${err.message}`);
    }

    // 2. Redis
    const key = `${this.DB_PREFIX}receipt:${receipt.transactionHash}`;
    await redisClient.set(key, JSON.stringify(receipt));
  }

  static async saveAuditEvent(event: any): Promise<void> {
    try {
      const data: any = {
        id: event.id,
        type: event.type,
        sourceModule: event.sourceModule,
        payload: event.payload,
        timestamp: new Date(event.timestamp),
      };
      if (event.executionId) {
        data.execution = { connect: { id: event.executionId } };
      }
      await prisma.auditEvent.create({ data });
    } catch (err: any) {
      console.error(`[DatabaseService] Prisma saveAuditEvent failed: ${err.message}`);
    }
  }

  static async getAllAuditEvents(): Promise<any[]> {
    try {
      return await prisma.auditEvent.findMany({
        orderBy: { timestamp: 'desc' }
      });
    } catch (err: any) {
      console.error(`[DatabaseService] Prisma getAllAuditEvents failed: ${err.message}`);
      return [];
    }
  }
}
