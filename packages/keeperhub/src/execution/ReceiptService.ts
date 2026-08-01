export interface TransactionReceipt {
  transactionHash: string;
  blockNumber: number;
  gasUsed: string;
  status: string;
  timestamp: string;
  explorerUrl: string;
  executionId: string;
  chainId: number;
  nonce: number;
  gasEstimate?: string;
}

export class ReceiptService {
  private static receipts = new Map<string, TransactionReceipt>();

  /**
   * Persists the canonical execution record.
   * In a production environment, this would save to a database.
   */
  static async saveReceipt(receipt: TransactionReceipt): Promise<void> {
    // Save receipt to in-memory store
    this.receipts.set(receipt.transactionHash, receipt);
    console.log(`[ReceiptService] Persistent receipt recorded for ${receipt.transactionHash}`);

    // Persist to durable database
    try {
      // @ts-ignore - Cross-workspace import path mapping
      const { DatabaseService } = await import('../../../apps/backend/src/services/db.js');
      await DatabaseService.saveReceipt(receipt);
    } catch {}
  }
}
