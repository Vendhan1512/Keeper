import { WalletStateService } from './WalletStateService';
import { MCPClient } from '../../../keeperhub/src/mcp/MCPClient';
import { ApiKeyManager } from '../../../keeperhub/src/auth/ApiKeyManager';

export interface ApprovalResult {
  needsApproval: boolean;
  tokenAddress: string;
  spenderAddress: string;
  amountRequired: string;
  transactionData?: any; // The payload to execute if approval is needed
}

export class ApprovalManager {
  constructor(private walletStateService: WalletStateService) {}

  /**
   * Checks if an ERC-20 approval is needed before executing an action.
   * If needed, generates the approval transaction data to be executed.
   *
   * @param tokenAddress The ERC-20 token address
   * @param spenderAddress The address that will spend the tokens
   * @param amountRequired The amount of tokens required (in wei)
   * @returns ApprovalResult
   */
  async checkAndRequestApproval(
    tokenAddress: string,
    spenderAddress: string,
    amountRequired: string
  ): Promise<ApprovalResult> {
    const currentAllowance = this.walletStateService.getAllowance(tokenAddress, spenderAddress);

    // Simple string comparison for BigInt-like string values
    // In a real implementation, we would use BigInt or ethers.BigNumber
    const hasEnough = BigInt(currentAllowance) >= BigInt(amountRequired);

    if (hasEnough) {
      return {
        needsApproval: false,
        tokenAddress,
        spenderAddress,
        amountRequired
      };
    }
    return {
      needsApproval: true,
      tokenAddress,
      spenderAddress,
      amountRequired
    };
  }

  /**
   * Evaluates the approval request and executes it securely through the KeeperHub Agentic Wallet MCP
   */
  async executeApproval(result: ApprovalResult): Promise<string> {
    if (!result.needsApproval) {
      throw new Error("No approval needed.");
    }

    const apiKey = ApiKeyManager.getInstance().getRawKey();

    const mcpClient = new MCPClient({ apiKey });
    await mcpClient.initialize();

    const mcpResult = await mcpClient.executeTool("execute_contract_call", {
      contractAddress: result.tokenAddress,
      functionName: "approve",
      args: [result.spenderAddress, result.amountRequired]
    });

    const textContent = mcpResult.content?.find((c: any) => c.type === "text")?.text || "{}";
    const parsed = JSON.parse(textContent);
    const txHash = parsed.transactionHash || parsed.hash;
    
    if (!txHash) {
      throw new Error("KeeperHub approval tool execution did not return a valid transaction hash.");
    }
    
    // Optimistically update the local cache
    this.walletStateService.updateCachedAllowance(
      result.tokenAddress,
      result.spenderAddress,
      result.amountRequired
    );

    return txHash;
  }
}
