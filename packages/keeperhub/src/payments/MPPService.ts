import { clientLogger } from "../utils/logger.js";
import { MCPClient } from "../mcp/MCPClient.js";
import { loadConfig } from "../config/index.js";
import { ReceiptService } from "../execution/ReceiptService.js";
import type { TransactionReceipt } from "../execution/ReceiptService.js";

export interface PremiumDataRequest {
  providerId: string;
  endpoint: string;
}

export interface PremiumDataResponse {
  data: any;
  receipt: string;
}

export class MPPService {
  private mcpClient: MCPClient;

  constructor() {
    // Require a real kh_ key — no dummy fallback
    const apiKey = process.env.KEEPERHUB_ORG_API_KEY;
    if (!apiKey || apiKey.trim() === '') {
      throw new Error(
        'FATAL: KEEPERHUB_ORG_API_KEY is not set. ' +
        'MPPService cannot initiate KeeperHub-managed premium data payments.'
      );
    }

    this.mcpClient = new MCPClient(loadConfig());
    this.mcpClient.initialize().catch((err: any) => {
      clientLogger.error('[MPPService] Failed to initialize KeeperHub MCP connection:', err);
    });
  }

  async payAndFetchData(request: PremiumDataRequest): Promise<PremiumDataResponse> {
    clientLogger.info(`[MPPService] Initiating KeeperHub managed payment fetch for: ${request.endpoint}`);

    // The KeeperHub wallet handles HTTP-402 challenges internally via fetch_with_payment
    const result = await this.mcpClient.executeTool("fetch_with_payment", { url: request.endpoint });
    const textContent = result.content?.find((c: any) => c.type === "text")?.text;

    if (!textContent) {
      throw new Error('[MPPService] KeeperHub fetch_with_payment returned no content.');
    }

    let parsed: PremiumDataResponse;
    try {
      parsed = JSON.parse(textContent);
    } catch {
      // If the response is plain text, treat it as the data payload
      parsed = { data: textContent, receipt: '' };
    }

    // A receipt must be present for MPP settlement to be confirmed
    if (!parsed.receipt) {
      throw new Error('[MPPService] KeeperHub did not return a payment receipt. Settlement cannot be verified.');
    }
    
    if (parsed.receipt === '0xKeeperHub_Native_Receipt' || parsed.receipt.includes('dummy')) {
      throw new Error('[MPPService] Simulated receipt detected. Failing in production mode.');
    }

    clientLogger.info(`[MPPService] Settlement confirmed. receipt=${parsed.receipt}`);
    
    // Save to database
    const receiptRecord: TransactionReceipt = {
      transactionHash: parsed.receipt,
      blockNumber: 0, // Block not immediately known for off-chain MPP
      gasUsed: '0',
      status: 'SUCCESS',
      timestamp: new Date().toISOString(),
      explorerUrl: '',
      executionId: 'mpp_fetch_' + Date.now(), // Synthetic ID for MPP
      chainId: 1,
      nonce: 0
    };
    
    await ReceiptService.saveReceipt(receiptRecord);

    return parsed;
  }
}
