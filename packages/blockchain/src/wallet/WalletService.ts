import { MCPClient } from '../../../keeperhub/src/mcp/MCPClient';
import fs from 'fs';
import path from 'path';
import os from 'os';

export class WalletService {
  private mcpClient: MCPClient;

  constructor() {
    // KEEPERHUB_ORG_API_KEY is required — no dummy fallback permitted
    const apiKey = process.env.KEEPERHUB_ORG_API_KEY;
    if (!apiKey || apiKey.trim() === '') {
      throw new Error(
        'FATAL: KEEPERHUB_ORG_API_KEY is not set. ' +
        'WalletService cannot authenticate with the KeeperHub MCP server.'
      );
    }

    this.mcpClient = new MCPClient({ apiKey });
    // Initialize in background
    this.mcpClient.initialize().catch((err) => {
      console.error('[WalletService] Failed to initialize KeeperHub MCP connection:', err);
    });
  }

  async getWalletInfo(): Promise<any> {
    const result = await this.mcpClient.executeTool("get_wallet_info", {});
    return this.parseResult(result);
  }

  async getAddress(): Promise<string> {
    const result = await this.mcpClient.executeTool("get_address", {});
    const parsed = this.parseResult(result);
    return parsed.address || parsed;
  }

  async signPayment(paymentDetails: any): Promise<string> {
    const result = await this.mcpClient.executeTool("sign_payment", { paymentDetails });
    const parsed = this.parseResult(result);
    if (!parsed || !parsed.signature) {
      throw new Error("KeeperHub wallet failed to sign payment");
    }
    return parsed.signature;
  }

  async getBalance(): Promise<string> {
    const result = await this.mcpClient.executeTool("get_balance", {});
    const parsed = this.parseResult(result);
    return parsed.balance || parsed;
  }

  async getStatus(): Promise<string> {
    const result = await this.mcpClient.executeTool("get_status", {});
    const parsed = this.parseResult(result);
    return parsed.status || parsed;
  }

  private parseResult(mcpResult: any): any {
    if (mcpResult.content && mcpResult.content.length > 0) {
      const textContent = mcpResult.content.find((c: any) => c.type === "text")?.text;
      if (textContent) {
        try {
          return JSON.parse(textContent);
        } catch {
          return textContent;
        }
      }
    }
    return {};
  }
}
