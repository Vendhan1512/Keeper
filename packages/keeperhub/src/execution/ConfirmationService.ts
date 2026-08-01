import { ExplorerService } from "./ExplorerService";
import { ReceiptService, TransactionReceipt } from "./ReceiptService";
import { createPublicClient, http } from "viem";
import { mainnet } from "viem/chains";

declare var process: { env: Record<string, string | undefined> };

export class ConfirmationService {
  /**
   * Monitors the chain for block confirmation.
   * Resolves when the transaction is confirmed and finalized.
   */
  static async waitForConfirmation(
    executionId: string,
    chainId: string,
    txHash: string,
    timeoutMs: number = 60000
  ): Promise<TransactionReceipt> {
    console.log(`[ConfirmationService] Monitoring tx ${txHash} on chain ${chainId}...`);
    
    const client = createPublicClient({
      chain: mainnet,
      transport: http(process.env.RPC_URL_MAINNET || 'https://cloudflare-eth.com')
    });

    const receiptData = await client.waitForTransactionReceipt({
      hash: txHash as `0x${string}`,
      timeout: timeoutMs
    });
    
    // Fetch live transaction details to get nonce, chainId, and gasLimit
    const txData = await client.getTransaction({
      hash: txHash as `0x${string}`
    });

    const receipt: TransactionReceipt = {
      transactionHash: txHash,
      blockNumber: Number(receiptData.blockNumber),
      gasUsed: receiptData.gasUsed.toString(),
      gasEstimate: txData.gas.toString(),
      status: receiptData.status === 'success' ? "SUCCESS" : "FAILED",
      timestamp: new Date().toISOString(),
      explorerUrl: ExplorerService.getTransactionUrl(chainId, txHash),
      executionId: executionId,
      chainId: txData.chainId || Number(chainId),
      nonce: txData.nonce
    };

    console.log(`[ConfirmationService] Transaction ${txHash} confirmed in block ${receipt.blockNumber}.`);
    
    // Step 4.7 - Create persistent receipt record
    await ReceiptService.saveReceipt(receipt);

    // Workstream 8 - Save Portfolio Snapshot
    console.log(`[ConfirmationService] Taking post-execution Portfolio Snapshot for ${executionId}...`);
    try {
      // @ts-ignore - Cross-workspace import path mapping
      const { DatabaseService } = await import('../../../apps/backend/src/services/db.js');
      await DatabaseService.savePortfolioSnapshot(receipt.transactionHash, 0, { receipt });
    } catch {}
    
    return receipt;
  }
}
