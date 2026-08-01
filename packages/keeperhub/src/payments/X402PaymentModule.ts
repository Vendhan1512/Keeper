import { MCPClient } from "../mcp/MCPClient";
import { loadConfig } from "../config";
import { clientLogger } from "../utils/logger";

/**
 * X402PaymentModule — KeeperHub Agentic Wallet Integration
 *
 * Architecture (per KeeperHub Agentic Wallet documentation):
 *
 *   Backend
 *      ↓
 *   KeeperHub Wallet (this module)
 *      ↓
 *   MCP Tool: execute_payment / fetch_with_payment
 *      ↓
 *   KeeperHub → Turnkey → Signing → Blockchain
 *
 * There is NO local private key. There is NO generatePrivateKey().
 * The KeeperHub backend manages the Turnkey-backed wallet.
 * This module delegates all signing to KeeperHub via MCP.
 *
 * If you need x402 HTTP 402 challenges handled inline, use
 * the fetch_with_payment MCP tool which resolves them server-side.
 */

export interface PaymentRequest {
  serviceId:     string;
  executionCost: string;   // Amount in wei or smallest currency unit
  currency:      string;
  recipientUrl?: string;   // URL that issued the 402 challenge (if applicable)
}

export interface PaymentReceipt {
  transactionHash: string;
  settledAmount:   string;
  timestamp:       string;
  walletAddress:   string;
}

export class X402PaymentModule {
  private mcpClient: MCPClient;

  constructor() {
    const config = loadConfig();
    this.mcpClient = new MCPClient(config);
  }

  /**
   * Initializes the MCP connection to the KeeperHub Agentic Wallet.
   * Must be called before settlePayment().
   */
  async connect(): Promise<void> {
    await this.mcpClient.initialize();
    clientLogger.info('[X402] Connected to KeeperHub Agentic Wallet via MCP.');
  }

  /**
   * Settles an x402 payment using the KeeperHub-managed Turnkey wallet.
   *
   * The payment signing and submission happen entirely within KeeperHub.
   * No private key is held locally. No signing occurs in this process.
   *
   * @param request - Payment details including cost and currency.
   * @returns A receipt containing the real transaction hash from KeeperHub.
   * @throws If KeeperHub does not return a valid transaction hash.
   */
  async settlePayment(request: PaymentRequest): Promise<PaymentReceipt> {
    clientLogger.info(`[X402] Requesting KeeperHub wallet payment settlement: ${request.executionCost} ${request.currency}`);

    // Delegate to KeeperHub's execute_payment MCP tool.
    // KeeperHub routes this through Turnkey → signs → submits on-chain.
    const result = await this.mcpClient.executeTool('execute_payment', {
      serviceId:     request.serviceId,
      amount:        request.executionCost,
      currency:      request.currency,
      recipientUrl:  request.recipientUrl ?? '',
    });

    // Parse the real response from KeeperHub
    const textContent = result.content?.find((c: any) => c.type === 'text')?.text;
    if (!textContent) {
      throw new Error('[X402] KeeperHub execute_payment returned no content.');
    }

    let parsed: any;
    try {
      parsed = JSON.parse(textContent);
    } catch {
      throw new Error(`[X402] KeeperHub execute_payment returned non-JSON content: ${textContent}`);
    }

    if (!parsed.transactionHash) {
      throw new Error(
        '[X402] KeeperHub did not return a transaction hash. ' +
        'Payment cannot be confirmed. Raw response: ' + textContent
      );
    }

    const receipt: PaymentReceipt = {
      transactionHash: parsed.transactionHash,
      settledAmount:   request.executionCost,
      timestamp:       new Date().toISOString(),
      walletAddress:   parsed.walletAddress ?? 'managed-by-keeperhub',
    };

    clientLogger.info(`[X402] Payment confirmed. txHash=${receipt.transactionHash} wallet=${receipt.walletAddress}`);
    return receipt;
  }

  /**
   * Fetches a premium data endpoint with automatic 402 payment resolution.
   *
   * Uses the fetch_with_payment MCP tool, which handles the HTTP-402 challenge
   * internally through the KeeperHub Turnkey wallet.
   *
   * @param url - The URL of the paywall-protected resource.
   * @returns The resource data and the payment receipt from KeeperHub.
   */
  async fetchWithPayment(url: string): Promise<{ data: any; receipt: string }> {
    clientLogger.info(`[X402] Fetching paywall-protected resource: ${url}`);

    const result = await this.mcpClient.executeTool('fetch_with_payment', { url });

    const textContent = result.content?.find((c: any) => c.type === 'text')?.text;
    if (!textContent) {
      throw new Error('[X402] KeeperHub fetch_with_payment returned no content.');
    }

    let parsed: any;
    try {
      parsed = JSON.parse(textContent);
    } catch {
      throw new Error(`[X402] fetch_with_payment returned non-JSON: ${textContent}`);
    }

    if (!parsed.receipt) {
      throw new Error('[X402] KeeperHub fetch_with_payment did not return a payment receipt.');
    }

    clientLogger.info(`[X402] Paywall resource retrieved. receipt=${parsed.receipt}`);
    return { data: parsed.data ?? parsed, receipt: parsed.receipt };
  }
}
